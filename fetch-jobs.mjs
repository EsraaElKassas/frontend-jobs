// يسحب وظائف الـ Frontend من APIs رسمية ويحفظها في jobs.json
import { readFile, writeFile } from 'node:fs/promises';

const { JSEARCH_KEY, JOOBLE_KEY_EG, JOOBLE_KEY_SA } = process.env;
const KEEP_DAYS = 30;
const TITLE = /front[\s-]?end|angular|react|vue|ui developer|web developer|فرونت|واجهات/i;
// الصبح "frontend developer" وبالليل "angular developer" (عشان حد الباقة المجانية)
const KEYWORD = new Date().getUTCHours() < 12 ? 'frontend developer' : 'angular developer';

async function getJson(url, options) {
  const res = await fetch(url, { ...options, signal: AbortSignal.timeout(30000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

async function jsearch(region, query, extra) {
  const params = new URLSearchParams({ query, date_posted: '3days', num_pages: '1', ...extra });
  const json = await getJson(`https://api.openwebninja.com/jsearch/search-v2?${params}`,
    { headers: { 'x-api-key': JSEARCH_KEY } });
  const list = json.data?.jobs ?? (Array.isArray(json.data) ? json.data : null);
  if (!list) throw new Error('unexpected response shape');
  return list.map(j => ({
    title: j.job_title, company: j.employer_name, region,
    location: j.job_location || [j.job_city, j.job_country].filter(Boolean).join(', '),
    source: j.job_publisher || 'Google Jobs', url: j.job_apply_link,
    posted: j.job_posted_at_datetime_utc,
  }));
}

async function jooble(region, host, key) {
  const json = await getJson(`https://${host}/api/${key}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ keywords: KEYWORD, location: region === 'Egypt' ? 'Egypt' : 'Saudi Arabia' }),
  });
  return (json.jobs ?? []).map(j => ({
    title: j.title, company: j.company, region, location: j.location,
    source: j.source || 'Jooble', url: j.link, posted: j.updated,
  }));
}

async function remotive() {
  const json = await getJson('https://remotive.com/api/remote-jobs?category=software-dev');
  return (json.jobs ?? []).map(j => ({
    title: j.title, company: j.company_name, region: 'Remote',
    location: j.candidate_required_location, source: 'Remotive', url: j.url,
    posted: j.publication_date,
  }));
}

const tasks = { Remotive: remotive() };
if (JSEARCH_KEY) {
  tasks['JSearch Egypt'] = jsearch('Egypt', `${KEYWORD} in Egypt`, { country: 'eg' });
  tasks['JSearch Saudi'] = jsearch('Saudi', `${KEYWORD} in Saudi Arabia`, { country: 'sa' });
  tasks['JSearch Remote'] = jsearch('Remote', `${KEYWORD} remote`, { work_from_home: 'true' });
}
if (JOOBLE_KEY_EG) tasks['Jooble Egypt'] = jooble('Egypt', 'eg.jooble.org', JOOBLE_KEY_EG);
if (JOOBLE_KEY_SA) tasks['Jooble Saudi'] = jooble('Saudi', 'sa.jooble.org', JOOBLE_KEY_SA);

const names = Object.keys(tasks);
const results = await Promise.allSettled(Object.values(tasks));
const fresh = [], status = {};
results.forEach((r, i) => {
  status[names[i]] = r.status === 'fulfilled' ? r.value.length : `error: ${r.reason.message}`;
  if (r.status === 'fulfilled') fresh.push(...r.value);
});
console.log(status);

let old = [];
try { old = JSON.parse(await readFile('jobs.json', 'utf8')).jobs; } catch {}

const now = new Date().toISOString();
const keyOf = j => `${j.title}|${j.company}|${j.region}`.toLowerCase().replace(/\s+/g, ' ');
const map = new Map(old.map(j => [keyOf(j), j]));
for (const j of fresh) {
  if (!j.title || !/^https?:\/\//.test(j.url ?? '') || !TITLE.test(j.title)) continue;
  const k = keyOf(j);
  if (!map.has(k)) map.set(k, { ...j, firstSeen: now });
}
const limit = Date.now() - KEEP_DAYS * 864e5;
const jobs = [...map.values()]
  .filter(j => Date.parse(j.firstSeen) > limit)
  .sort((a, b) => b.firstSeen.localeCompare(a.firstSeen) || String(b.posted).localeCompare(String(a.posted)));

await writeFile('jobs.json', JSON.stringify({ updated: now, status, jobs }, null, 1));
console.log(`saved ${jobs.length} jobs`);
if (results.every(r => r.status === 'rejected')) process.exit(1);
