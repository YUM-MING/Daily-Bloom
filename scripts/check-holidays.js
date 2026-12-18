#!/usr/bin/env node
/**
 * Compare the HOLIDAYS table in main.js with a public holiday API and write a
 * markdown report (holiday-report.md) when they differ. Used by
 * .github/workflows/holiday-check.yml every two months.
 *
 * Sources:
 *   1. 공공데이터포털 한국천문연구원 특일정보 (official) - used when HOLIDAY_API_KEY is set
 *      https://www.data.go.kr/data/15012690/openapi.do
 *   2. Nager.Date (no key) - fallback. Note: it lists only the substitute day when a
 *      holiday falls on a weekend, so "app has / API lacks" diffs on weekends are ignored.
 *
 * Usage: node scripts/check-holidays.js [--years 2026,2027]
 */
const fs = require('fs');
const path = require('path');

const MAIN_JS = path.join(__dirname, '..', 'main.js');
const REPORT = path.join(process.cwd(), 'holiday-report.md');

function parseAppHolidays() {
  const src = fs.readFileSync(MAIN_JS, 'utf8');
  const m = src.match(/const HOLIDAYS = \{([\s\S]*?)\n\};/);
  if (!m) throw new Error('HOLIDAYS table not found in main.js');
  const table = {};
  for (const line of m[1].split('\n')) {
    const mm = line.match(/"(\d{4}-\d{2}-\d{2})"\s*:\s*"([^"]*)"/);
    if (mm) table[mm[1]] = mm[2];
  }
  return table;
}

async function fetchOfficial(year, key) {
  // data.go.kr issues two keys: "Encoding" (already URL-encoded, contains %2B/%3D) and "Decoding" (raw).
  // Accept either: only encode the raw one, so the Encoding key is not double-encoded.
  const serviceKey = /%[0-9A-Fa-f]{2}/.test(key) ? key : encodeURIComponent(key);
  const url = `https://apis.data.go.kr/B090041/openapi/service/SpcdeInfoService/getRestDeInfo?serviceKey=${serviceKey}&solYear=${year}&numOfRows=100&_type=json`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`data.go.kr ${year}: HTTP ${res.status}`);
  const json = await res.json();
  let items = json?.response?.body?.items?.item ?? [];
  if (!Array.isArray(items)) items = [items];
  const out = {};
  for (const it of items) {
    if (it.isHoliday !== 'Y') continue;
    const d = String(it.locdate);
    out[`${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}`] = it.dateName;
  }
  return out;
}

async function fetchNager(year) {
  const res = await fetch(`https://date.nager.at/api/v3/PublicHolidays/${year}/KR`);
  if (res.status === 404) return null; // year not published yet
  if (!res.ok) throw new Error(`Nager.Date ${year}: HTTP ${res.status}`);
  const out = {};
  for (const h of await res.json()) out[h.date] = h.localName || h.name;
  return out;
}

const isWeekend = (dateStr) => {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return dow === 0 || dow === 6;
};

async function main() {
  const argYears = (process.argv.find(a => a.startsWith('--years')) || '').split('=')[1];
  const thisYear = new Date().getFullYear();
  const years = argYears ? argYears.split(',').map(Number) : [thisYear, thisYear + 1, thisYear + 2];
  const key = process.env.HOLIDAY_API_KEY;
  const source = key ? '공공데이터포털(한국천문연구원 특일정보)' : 'Nager.Date';

  const app = parseAppHolidays();
  const sections = [];
  let diffCount = 0;

  for (const year of years) {
    let api;
    try {
      api = key ? await fetchOfficial(year, key) : await fetchNager(year);
    } catch (e) {
      sections.push(`### ${year}\n- ⚠️ API 조회 실패: ${e.message}`);
      continue;
    }
    if (!api || Object.keys(api).length === 0) {
      sections.push(`### ${year}\n- API에 아직 ${year}년 데이터가 없습니다.`);
      continue;
    }

    const appYear = Object.keys(app).filter(d => d.startsWith(`${year}-`));
    const missing = Object.keys(api).filter(d => !app[d]).sort();            // API has, app lacks -> add
    const extra = appYear.filter(d => !api[d] && (key || !isWeekend(d))).sort(); // app has, API lacks -> verify

    const lines = [`### ${year}`];
    if (missing.length === 0 && extra.length === 0) {
      lines.push(`- ✅ 차이 없음 (앱 ${appYear.length}일 / API ${Object.keys(api).length}일)`);
    } else {
      if (missing.length) {
        lines.push(`- ❌ **앱에 없는 공휴일 (공식 달력으로 확인 후 추가)**`);
        missing.forEach(d => lines.push(`  - \`"${d}": "${api[d]}",\``));
      }
      if (extra.length) {
        lines.push(`- ⚠️ 앱에는 있는데 API에 없는 날짜 (확인 필요)`);
        extra.forEach(d => lines.push(`  - ${d} ${app[d]}`));
      }
      diffCount += missing.length + extra.length;
    }
    sections.push(lines.join('\n'));
  }

  const body = [
    `공휴일 자동 확인 결과 (${new Date().toISOString().slice(0, 10)}, 출처: ${source})`,
    '',
    ...sections,
    '',
    diffCount > 0
      ? '`main.js`의 `HOLIDAYS` 표를 위 내용대로 수정한 뒤 `firebase deploy --only hosting`으로 배포하세요.'
      : '조치할 내용이 없습니다.',
  ].join('\n');

  console.log(body);
  if (diffCount > 0) {
    fs.writeFileSync(REPORT, body);
    console.log(`\n→ ${diffCount} difference(s); report written to ${REPORT}`);
  } else if (fs.existsSync(REPORT)) {
    fs.unlinkSync(REPORT);
  }
}

main().catch(e => { console.error(e); process.exit(1); });
