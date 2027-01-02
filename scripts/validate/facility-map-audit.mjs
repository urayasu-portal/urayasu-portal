// After Hugo: node scripts/validate/facility-map-audit.mjs [public]
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const read = path => readFileSync(join(process.argv[2] || 'public', path, 'index.html'), 'utf8');
const decode = s => s.replace(/&(#x[\da-f]+|#\d+|amp|quot|lt|gt|apos);/gi, (_, k) =>
  k.startsWith('#') ? String.fromCodePoint(k[1] === 'x' ? parseInt(k.slice(2), 16) : Number(k.slice(1)))
    : ({ amp: '&', quot: '"', lt: '<', gt: '>', apos: "'" })[k]);

for (const lang of ['ja', 'en', 'zh', 'zh-tw', 'ko']) {
  const path = (lang === 'ja' ? '' : '/' + lang) + '/travel-guide/urayasu-map';
  const page = read(path), list = read(path + '-directory');
  assert.ok(page.includes('href="' + path + '-directory/"'), path);
  assert.ok(list.includes('href="' + path + '/"'), path);
  assert.match(list, /<meta [^>]*name="?robots"?[^>]*noindex/);
  assert.match(list, /<body [^>]*data-pagefind-ignore="?all/);
  assert.doesNotMatch(list, /id="?fm-map-el/);
  assert.doesNotMatch(page, /<(script|link) [^>]*(src|href)="?https:[^>]+leaflet@/);
  const data = JSON.parse(page.match(/\bFAC\s*=\s*(\[.*?\]);/s)[1]);
  const rows = [...list.split('id="fm-directory"')[1].split('</ul>')[0].matchAll(/<li>(.*?)<\/li>/gs)];
  assert.ok(data.length > 0);
  assert.equal(rows.length, data.length);
  rows.forEach(([, html], i) => {
    const f = data[i], item = path + ' #' + i;
    const [name, address = ''] = html.split(/<br\s*\/?>/);
    assert.equal(decode(name.split('<a class="fm-directions"')[0].replace(/<[^>]*>/g,'').trim()), (lang === 'ja' ? f.n : f.ne).trim(), item);
    assert.equal(decode(address.trim()), f.a.trim(), item);
    assert.equal(decode(html.match(/class="fm-official" href="([^"]+)"/)?.[1] || ''), f.u, item);
    const url = new URL(decode(html.match(/class="fm-directions" [^>]*href="([^"]+)"/)[1]));
    assert.equal(url.searchParams.get('query'), f.lat + ',' + f.lng, item);
  });
  console.log(lang, rows.length, 'places,', data.filter(f => f.u).length, 'official links');
}
