import hashlib
import hmac
import http.client
import json
from pathlib import Path
import tempfile
import threading
import unittest
from http.server import ThreadingHTTPServer

from webhook import HOOK_PATH, Queue, handler


class WebhookTest(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.queue = Queue(Path(self.temp.name) / "jobs.sqlite3")
        self.secret = b"test-only-secret-at-least-32-bytes-long"
        self.server = ThreadingHTTPServer(("127.0.0.1", 0), handler(self.secret, self.queue))
        self.thread = threading.Thread(target=self.server.serve_forever)
        self.thread.start()

    def tearDown(self):
        self.server.shutdown()
        self.server.server_close()
        self.thread.join()
        self.temp.cleanup()

    def request(self, updates=None, signature=True, delivery="test-delivery", event_type="push"):
        event = {"repository": {"full_name": "Miaozeqiu/cheaptokens-sub"},
                 "ref": "refs/heads/main", "after": "a" * 40, "deleted": False}
        event.update(updates or {})
        body = json.dumps(event).encode()
        headers = {"Content-Type": "application/json", "X-GitHub-Event": event_type,
                   "X-GitHub-Delivery": delivery}
        if signature:
            headers["X-Hub-Signature-256"] = "sha256=" + hmac.new(self.secret, body, hashlib.sha256).hexdigest()
        conn = http.client.HTTPConnection("127.0.0.1", self.server.server_port)
        conn.request("POST", HOOK_PATH, body, headers)
        response = conn.getresponse()
        result = response.status, json.loads(response.read())["status"]
        conn.close()
        return result

    def test_unsigned_and_wrong_repository_cannot_queue(self):
        self.assertEqual(self.request(signature=False), (403, "invalid_signature"))
        self.assertEqual(self.request({"repository": {"full_name": "other/repo"}}), (403, "wrong_repository"))
        self.assertIsNone(self.queue.next())

    def test_branches_deletions_and_other_events_are_ignored(self):
        self.assertEqual(self.request({"ref": "refs/heads/dev"}), (200, "ignored"))
        self.assertEqual(self.request({"deleted": True}), (200, "ignored"))
        self.assertEqual(self.request(event_type="pull_request"), (200, "ignored"))
        self.assertIsNone(self.queue.next())

    def test_signed_push_is_durable_and_duplicate_is_ignored(self):
        self.assertEqual(self.request(), (202, "queued"))
        self.assertEqual(self.request(), (200, "duplicate"))
        recovered = Queue(self.queue.path)
        self.assertEqual(recovered.next(), ("test-delivery", "a" * 40))
        self.assertIsNone(recovered.next())
        recovered.finish("test-delivery", True)
        self.assertEqual(self.request(), (200, "duplicate"))

    def test_interrupted_jobs_resume_and_failed_jobs_do_not_loop(self):
        self.queue.add("interrupted", "b" * 40)
        self.assertEqual(self.queue.next(), ("interrupted", "b" * 40))
        recovered = Queue(self.queue.path)
        self.assertEqual(recovered.next(), ("interrupted", "b" * 40))
        recovered.finish("interrupted", False)
        self.assertIsNone(recovered.next())

    def test_invalid_sha_and_delivery_cannot_queue(self):
        self.assertEqual(self.request({"after": "$(touch /tmp/invalid)"}), (400, "invalid_push"))
        self.assertEqual(self.request(delivery="../invalid"), (400, "invalid_push"))
        self.assertIsNone(self.queue.next())


if __name__ == "__main__":
    unittest.main()
