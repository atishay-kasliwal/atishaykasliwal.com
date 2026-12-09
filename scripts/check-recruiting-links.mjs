// After a deploy: fetches each role page and every evidence link its projects cite, and lists any
// that do not answer with a 2xx. Some hosts block scripted requests, so check a failure by hand
// before treating it as broken. Exits 1 if anything failed.
import { buildProfile } from "../src/profile/build.js";

const profile = buildProfile({ onWarning() {} });
const evidenceIds = new Set(profile.recruitingProfiles.flatMap(role => role.evidence));
const urls = [
  ...new Set([
    ...profile.recruitingProfiles.map(role => role.url),
    ...profile.evidence.filter(item => evidenceIds.has(item.id)).map(item => item.url),
  ]),
];

async function check(url) {
  try {
    const response = await fetch(url, { redirect: "follow", signal: AbortSignal.timeout(20000) });
    await response.body?.cancel();
    return { url, ok: response.ok, detail: String(response.status) };
  } catch (error) {
    return { url, ok: false, detail: error.message };
  }
}

const results = [];
for (let i = 0; i < urls.length; i += 5) results.push(...(await Promise.all(urls.slice(i, i + 5).map(check))));

const failed = results.filter(result => !result.ok);
for (const result of failed) console.log(`FAIL ${result.detail} ${result.url}`);
console.log(`${results.length - failed.length}/${results.length} URLs answered with 2xx`);
if (failed.length) process.exitCode = 1;
