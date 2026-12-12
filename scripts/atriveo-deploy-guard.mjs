import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

export function checkRelease({ repository, event, ref, sha, environment, runs }) {
  const errors = [];
  if (repository !== 'atishay-kasliwal/atishaykasliwal.com') errors.push('Unexpected credential-host repository.');
  if (event !== 'workflow_dispatch' || ref !== 'refs/heads/master') errors.push('Use manual dispatch from master.');
  if (!/^[a-f0-9]{40}$/.test(sha ?? '')) errors.push('Select an immutable 40-character commit SHA.');
  const reviewers = environment?.protection_rules?.find((rule) => rule.type === 'required_reviewers')?.reviewers;
  if (!reviewers?.some((entry) => entry.type === 'User' && entry.reviewer?.id === 61780293) || environment?.can_admins_bypass !== false || environment?.deployment_branch_policy?.protected_branches !== true) errors.push('Required owner review, no admin bypass and protected branches are mandatory.');
  const latest = [...(runs ?? [])].filter((run) => run.head_sha === sha && run.head_branch === 'main' && run.event === 'push').sort((a, b) => b.id - a.id)[0];
  if (!latest || latest.status !== 'completed' || latest.conclusion !== 'success') errors.push('The latest website CI for this exact source on main must succeed.');
  return errors;
}

function main() {
  const sha = process.env.SOURCE_SHA;
  if (!/^[a-f0-9]{40}$/.test(sha ?? '')) throw new Error('Invalid source SHA.');
  if (process.env.GITHUB_REPOSITORY !== 'atishay-kasliwal/atishaykasliwal.com') throw new Error('Unexpected repository.');
  const api = (endpoint) => JSON.parse(execFileSync('gh', ['api', endpoint], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }));
  const environment = api('repos/atishay-kasliwal/atishaykasliwal.com/environments/atriveo-website-production');
  const result = api(`repos/atishay-kasliwal/Atriveo/actions/workflows/website-ci.yml/runs?head_sha=${sha}&event=push&per_page=100`);
  const errors = checkRelease({ repository: process.env.GITHUB_REPOSITORY, event: process.env.GITHUB_EVENT_NAME, ref: process.env.GITHUB_REF, sha, environment, runs: result.workflow_runs });
  if (errors.length) throw new Error(errors.join(' '));
  execFileSync('git', ['-C', 'atriveo', 'merge-base', '--is-ancestor', sha, 'origin/main'], { stdio: 'pipe' });
  console.log(`Release gate verified for Atriveo source ${sha}.`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) main();
