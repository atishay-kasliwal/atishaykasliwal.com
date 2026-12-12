import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkRelease } from '../scripts/atriveo-deploy-guard.mjs';

const sha = 'a'.repeat(40);
function valid() { return { repository: 'atishay-kasliwal/atishaykasliwal.com', event: 'workflow_dispatch', ref: 'refs/heads/master', sha, environment: { can_admins_bypass: false, deployment_branch_policy: { protected_branches: true }, protection_rules: [{ type: 'required_reviewers', reviewers: [{ type: 'User', reviewer: { id: 61780293 } }] }] }, runs: [{ id: 1, head_sha: sha, head_branch: 'main', event: 'push', status: 'completed', conclusion: 'success' }] }; }
test('exact source, successful main CI and protected manual job pass', () => assert.deepEqual(checkRelease(valid()), []));
test('another repository cannot use this entry point', () => assert.ok(checkRelease({ ...valid(), repository: 'example/other' }).length));
test('pull requests and feature-branch dispatches cannot deploy', () => { for (const patch of [{ event: 'pull_request' }, { ref: 'refs/heads/feature' }]) assert.ok(checkRelease({ ...valid(), ...patch }).length); });
test('branch names and malformed SHA inputs fail', () => { for (const sha of ['main', 'a'.repeat(39), '../main', 'a'.repeat(40) + ';']) assert.ok(checkRelease({ ...valid(), sha }).length); });
test('missing reviewer or admin bypass fails closed', () => { const a = valid(); a.environment.protection_rules = []; assert.ok(checkRelease(a).length); const b = valid(); b.environment.can_admins_bypass = true; assert.ok(checkRelease(b).length); });
test('another SHA or PR result cannot substitute for main CI', () => { for (const patch of [{ head_sha: 'b'.repeat(40) }, { event: 'pull_request' }, { head_branch: 'feature' }]) { const a = valid(); Object.assign(a.runs[0], patch); assert.ok(checkRelease(a).length); } });
test('a newer failing or pending run overrides an older success', () => { for (const patch of [{ conclusion: 'failure' }, { status: 'in_progress', conclusion: null }]) { const a = valid(); a.runs.push({ ...a.runs[0], id: 2, ...patch }); assert.ok(checkRelease(a).length); } });
