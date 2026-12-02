#!/usr/bin/env bash
set -euo pipefail
umask 022
export PATH=/opt/cheaptokens-sub/node/bin:/usr/bin:/bin
export HOME=/var/lib/cheaptokens-sub
export NODE_OPTIONS=--max-old-space-size=384
export GIT_SSH_COMMAND='ssh -i /var/lib/cheaptokens-sub/.ssh/id_ed25519 -o IdentitiesOnly=yes -o BatchMode=yes -o StrictHostKeyChecking=yes -o UserKnownHostsFile=/var/lib/cheaptokens-sub/.ssh/known_hosts'
state=/var/lib/cheaptokens-sub
site=/var/www/cheaptokens-sub
repo=$state/repo
exec 9>"$state/deploy.lock"
flock -w 900 9
requested=${1:-manual}
if [[ ! -d "$repo/.git" ]]; then
  git clone --branch main --single-branch ssh://git@ssh.github.com:443/Miaozeqiu/cheaptokens-sub.git "$repo"
fi
git -C "$repo" fetch --prune origin main
revision=$(git -C "$repo" rev-parse origin/main)
if [[ -f "$site/current/deployment.json" ]] && python3 - "$site/current/deployment.json" "$revision" <<'PY'
import json, sys
sys.exit(0 if json.load(open(sys.argv[1]))['revision'] == sys.argv[2] else 1)
PY
then
  echo "already_deployed revision=$revision requested=$requested"
  exit 0
fi
git -C "$repo" checkout --detach --force "$revision"
# This checkout is deployment-only; no local changes or production secrets belong here.
git -C "$repo" clean -ffd -e node_modules
cd "$repo"
npm ci --no-audit --no-fund
npm run build -- --logLevel warn
test -s dist/index.html
test -d dist/assets
release=$site/releases/$(date -u +%Y%m%dT%H%M%SZ)-${revision:0:12}
mkdir -p "$release"
cp -a dist/. "$release/"
python3 - "$release" "$revision" "$requested" <<'PY'
import datetime, json, pathlib, sys
pathlib.Path(sys.argv[1], 'deployment.json').write_text(json.dumps({
    'revision': sys.argv[2], 'trigger_sha': sys.argv[3],
    'deployed_at': datetime.datetime.now(datetime.timezone.utc).isoformat()
}) + '\n')
PY
previous=$(readlink -f "$site/current" || true)
if [[ -n "$previous" && -d "$previous" ]]; then
  ln -s "$previous" "$site/.previous-next"
  mv -Tf "$site/.previous-next" "$site/previous"
fi
ln -s "$release" "$site/.current-next"
mv -Tf "$site/.current-next" "$site/current"
echo "deployed revision=$revision requested=$requested release=$release"
# Retain five releases, never deleting either active or rollback targets.
python3 - "$site" <<'PY'
import pathlib, shutil, sys
site = pathlib.Path(sys.argv[1])
protected = {(site / name).resolve() for name in ('current', 'previous')}
releases = sorted((site / 'releases').iterdir(), key=lambda p: p.name, reverse=True)
for release in releases[5:]:
    if release.is_dir() and release.resolve() not in protected:
        shutil.rmtree(release)
PY
