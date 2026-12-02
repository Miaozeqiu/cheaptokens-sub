#!/usr/bin/env python3
"""Authenticated GitHub pushes, persisted queue, and one build at a time."""
import hashlib
import hmac
import json
import logging
import os
from pathlib import Path
import re
import signal
import sqlite3
import subprocess
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

REPOSITORY = "Miaozeqiu/cheaptokens-sub"
HOOK_PATH = "/_hooks/cheaptokens-sub"
MAX_BODY = 2 * 1024 * 1024
LOG = logging.getLogger("sub-deploy")


class Queue:
    def __init__(self, path):
        self.path = str(path)
        with self.connect() as db:
            db.execute("CREATE TABLE IF NOT EXISTS jobs (delivery TEXT PRIMARY KEY, sha TEXT NOT NULL, state TEXT NOT NULL DEFAULT 'pending', created REAL NOT NULL, finished REAL)")
            # A killed build is safe to retry: activation happens only after build success.
            db.execute("UPDATE jobs SET state='pending' WHERE state='running'")

    def connect(self):
        return sqlite3.connect(self.path, timeout=10)

    def add(self, delivery, sha):
        with self.connect() as db:
            return db.execute("INSERT OR IGNORE INTO jobs(delivery,sha,created) VALUES(?,?,?)", (delivery, sha, time.time())).rowcount == 1

    def next(self):
        with self.connect() as db:
            db.execute("BEGIN IMMEDIATE")
            job = db.execute("SELECT delivery,sha FROM jobs WHERE state='pending' ORDER BY created LIMIT 1").fetchone()
            if job:
                db.execute("UPDATE jobs SET state='running' WHERE delivery=?", (job[0],))
            return job

    def finish(self, delivery, success):
        with self.connect() as db:
            db.execute("UPDATE jobs SET state=?,finished=? WHERE delivery=?", ("succeeded" if success else "failed", time.time(), delivery))
            db.execute("DELETE FROM jobs WHERE finished < ?", (time.time() - 30 * 86400,))


def handler(secret, queue):
    class Handler(BaseHTTPRequestHandler):
        def respond(self, code, result):
            body = json.dumps({"status": result}).encode()
            self.send_response(code)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(body)

        def do_GET(self):
            self.respond(200 if self.path == "/health" else 404, "ok" if self.path == "/health" else "not_found")

        def do_POST(self):
            if self.path != HOOK_PATH:
                return self.respond(404, "not_found")
            try:
                length = int(self.headers.get("Content-Length", "0"))
            except ValueError:
                return self.respond(400, "invalid_length")
            if not 0 < length <= MAX_BODY:
                return self.respond(413, "invalid_size")
            body = self.rfile.read(length)
            expected = "sha256=" + hmac.new(secret, body, hashlib.sha256).hexdigest()
            if not hmac.compare_digest(expected, self.headers.get("X-Hub-Signature-256", "")):
                return self.respond(403, "invalid_signature")
            try:
                event = json.loads(body)
                if not isinstance(event, dict):
                    raise ValueError()
            except (ValueError, UnicodeDecodeError):
                return self.respond(400, "invalid_json")
            event_type = self.headers.get("X-GitHub-Event")
            repo = event.get("repository")
            if not isinstance(repo, dict) or repo.get("full_name") != REPOSITORY:
                return self.respond(403, "wrong_repository")
            if event_type == "ping":
                return self.respond(200, "pong")
            if event_type != "push" or event.get("ref") != "refs/heads/main" or event.get("deleted"):
                return self.respond(200, "ignored")
            sha = event.get("after", "")
            delivery = self.headers.get("X-GitHub-Delivery", "")
            if not isinstance(sha, str) or not re.fullmatch(r"[0-9a-f]{40}", sha) or not re.fullmatch(r"[A-Za-z0-9-]{1,100}", delivery):
                return self.respond(400, "invalid_push")
            inserted = queue.add(delivery, sha)
            LOG.info("delivery=%s sha=%s queued=%s", delivery, sha, inserted)
            self.respond(202 if inserted else 200, "queued" if inserted else "duplicate")

        def log_message(self, fmt, *args):
            LOG.info("http " + fmt, *args)

    return Handler


def work(queue, script):
    while True:
        try:
            job = queue.next()
            if not job:
                time.sleep(2)
                continue
            delivery, sha = job
            LOG.info("build_started delivery=%s sha=%s", delivery, sha)
            try:
                # No shell interpolation of webhook data; fixed root-owned script.
                process = subprocess.Popen([script, sha], start_new_session=True)
                try:
                    success = process.wait(timeout=1200) == 0
                except subprocess.TimeoutExpired:
                    os.killpg(process.pid, signal.SIGTERM)
                    try:
                        process.wait(timeout=10)
                    except subprocess.TimeoutExpired:
                        os.killpg(process.pid, signal.SIGKILL)
                        process.wait()
                    LOG.error("build_timeout delivery=%s", delivery)
                    success = False
            except OSError:
                LOG.exception("build_failed delivery=%s", delivery)
                success = False
            queue.finish(delivery, success)
            LOG.info("build_finished delivery=%s success=%s", delivery, success)
        except Exception:
            LOG.exception("queue_error")
            time.sleep(5)


def main():
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
    secret = os.environ["WEBHOOK_SECRET"].encode()
    if len(secret) < 32:
        raise ValueError("WEBHOOK_SECRET must have at least 32 characters")
    queue = Queue(Path(os.environ.get("STATE_DIR", "/var/lib/cheaptokens-sub")) / "jobs.sqlite3")
    threading.Thread(target=work, args=(queue, "/usr/local/lib/cheaptokens-sub/deploy.sh"), daemon=True).start()
    server = ThreadingHTTPServer(("127.0.0.1", 9099), handler(secret, queue))
    server.daemon_threads = True
    server.serve_forever()


if __name__ == "__main__":
    main()
