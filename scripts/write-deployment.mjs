import { execFileSync } from 'node:child_process'
import { writeFile } from 'node:fs/promises'

function gitValue(...args) {
  try {
    return execFileSync('git', args, {
      cwd: new URL('../', import.meta.url),
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim()
  } catch {
    return ''
  }
}

const revision = process.env.CF_PAGES_COMMIT_SHA || process.env.GITHUB_SHA || gitValue('rev-parse', 'HEAD')
if (!/^[a-f0-9]{40}$/i.test(revision)) {
  throw new Error('A full Git revision is required for deployment.json')
}
const deployment = {
  revision,
  run_id: process.env.GITHUB_RUN_ID || null,
  branch: process.env.CF_PAGES_BRANCH || process.env.GITHUB_HEAD_REF || process.env.GITHUB_REF_NAME || gitValue('rev-parse', '--abbrev-ref', 'HEAD'),
  built_at: new Date().toISOString(),
  build_source: process.env.CF_PAGES === '1' ? 'cloudflare-pages' : process.env.GITHUB_ACTIONS === 'true' ? 'github-actions' : 'local',
}
if (process.env.CF_PAGES_URL) deployment.deployment_url = process.env.CF_PAGES_URL

await writeFile(new URL('../dist/deployment.json', import.meta.url), `${JSON.stringify(deployment)}\n`)
console.log(`deployment.json: ${deployment.revision} (${deployment.build_source})`)
