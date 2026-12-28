#!/usr/bin/env python3
"""生成HTMLを読み、料金表・予約リンクの疑いを機械抽出する。通信は行わない。"""
import argparse
from collections import Counter
from itertools import groupby
import json
from pathlib import Path
import re
from urllib.parse import urlsplit
from lxml import etree, html

LOCALES = {"en", "zh", "zh-tw", "ko"}
UP = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
LOW = UP.lower()
PLACEHOLDER = re.compile(r"\[\s*res\d+\b", re.I)
PRICE = re.compile(r"料金|価格|金額|\d[\d,.]*\s*円|\bJPY\b|[¥￥]|\bprice[s]?\b|\bfee[s]?\b|票价|票價|費用|费用|요금|가격", re.I)
RESERVE = re.compile(r"予約(?:する|ページ|はこちら|先)|book now|make a reservation|reserve now|立即预订|立即預訂|예약하기", re.I)
SCOPE = "//*[contains(concat(' ',normalize-space(@class),' '),' post-content ')]"
BOOK = "contains(concat(' ',normalize-space(@class),' '),' lg-book-btn ') or @data-hotel"

def spaces(value):
    return ' '.join(value.split())

def stamp(table):
    """実効列幅。節ごとに rowspan=0 を扱い、結合を加味した占有を求める。"""
    rows = table.xpath("./tr|./thead/tr|./tbody/tr|./tfoot/tr")
    widths, headers = [], []
    for _, group in groupby(rows, key=lambda row: row.getparent()):
        group = list(group)
        used = {}
        for i, row in enumerate(group):
            column = 0
            cells = row.xpath("./th|./td")
            for cell in cells:
                while used.get(column, 0) > i:
                    column += 1
                try:
                    right = min(max(int(cell.get('colspan', '1')), 1), 1000)
                except ValueError:
                    right = 1
                try:
                    down = int(cell.get('rowspan', '1'))
                except ValueError:
                    down = 1
                down = len(group) - i if down == 0 else min(max(1, down), len(group) - i)
                for c in range(column, column + right):
                    if used.get(c, 0) > i:
                        return []
                    used[c] = i + down
                column += right
            active = [c for c, end in used.items() if end > i]
            if cells or active:
                widths.append(max(active, default=-1) + 1)
                headers.append(bool(row.xpath('./th')) and not row.xpath('./td'))
    if len(widths) < 2:
        return []
    expected = max((w for w, h in zip(widths, headers) if h), default=widths[0])
    return [(idx + 1, w, expected) for idx, w in enumerate(widths) if expected != w]

def audit(doc, fixture=False):
    findings = []
    scopes = doc.xpath(SCOPE) or (doc.xpath('//article') if fixture else doc.xpath('//main'))
    def add(kind, evidence):
        findings.append({"kind":kind,"evidence":spaces(evidence)[:240]})
    for scope in scopes:
        for t in scope.xpath(".//text()[not(ancestor::script or ancestor::style or ancestor::code or ancestor::pre or ancestor::template)]"):
            for m in PLACEHOLDER.finditer(t):
                add("placeholder", m.group())
        for a in scope.xpath(".//a"):
            label = spaces(a.text_content()) or a.get('aria-label','')
            url = (a.get('href') or '').strip()
            bad = url in ('', '#') or url.lower().startswith('javascript:')
            if bad and (a.get('href') is not None or a.xpath('self::a['+BOOK+']') or RESERVE.search(label)):
                if a.xpath('ancestor::pre|ancestor::code|ancestor::template'):
                    continue
                add("empty_booking_link" if RESERVE.search(label) or a.xpath('self::a['+BOOK+']') else "empty_link_review", label or "(無題)")
        for t in scope.xpath(".//table[not(ancestor::table or ancestor::template)]"):
            if not PRICE.search(t.text_content()):
                continue
            title = spaces(' '.join(t.xpath('./caption//text()|./tr[1]/th//text()|./thead/tr[1]/th//text()|./tbody/tr[1]/th//text()')))
            for idx, width, expected in stamp(t):
                add("price_columns_review", f"{title}｜行 {idx} 実効 {width} / {expected}")
        for tag in scope.xpath(".//p|.//td|.//li"):
            if tag.xpath(".//a|.//p|.//li|ancestor::pre|ancestor::code|ancestor::template"):continue
            label = spaces(tag.text_content())
            if re.match(r'^(?:一般料金で|One Harmony メンバー料金で|上位会員などの優待料金で)予約する', label):
                add("booking_link_missing", label)
    return findings

def report(root, fixture):
    counts, kinds, found, skipped = Counter(), Counter(), {}, Counter()
    for file in sorted(root.rglob("*.html")):
        with file.open("rb") as source:
            doc = html.parse(source, parser=html.HTMLParser(encoding="utf-8"))
        rel = file.relative_to(root).as_posix()
        route = '/' + (rel[:-10] if rel.endswith('index.html') else rel)
        if not fixture:
            canonical = doc.xpath("//link[@rel='canonical']/@href")
            if doc.xpath("//meta[translate(@http-equiv,$up,$lo)='refresh']",up=UP,lo=LOW):
                skipped["alias"] += 1
                continue
            if not canonical or urlsplit(canonical[0]).path != route:
                skipped["noncanonical"] += 1
                continue
        sub = route.split('/')[1]
        lang = sub if sub in LOCALES else 'ja'
        counts[lang] += 1
        rows = audit(doc, fixture=fixture)
        if rows:
            found[route] = rows
            kinds.update(x["kind"] for x in rows)
    return {"pages":dict(counts),"skipped":dict(skipped),"counts":dict(kinds),"findings":found}

def new_errors(cur, baseline):
    definite={"placeholder","empty_booking_link","booking_link_missing"}
    for page, entries in cur["findings"].items():
        expired = baseline.get("findings",{}).get(page,[])
        key = lambda x:(x["kind"],x["evidence"])
        difference = Counter(map(key,entries)) - Counter(map(key,expired))
        for (kind,evidence), count in difference.items():
            if kind in definite:yield page, kind, evidence, count

def main():
    p=argparse.ArgumentParser()
    p.add_argument("html",type=Path)
    p.add_argument("--fixtures",action="store_true")
    p.add_argument("--baseline",type=Path)
    p.add_argument("--output",type=Path,required=True)
    args=p.parse_args()
    if not args.html.is_dir(): p.error("生成HTMLのディレクトリがありません")
    result=report(args.html,args.fixtures)
    if not result["pages"]:p.error("検査可能なHTMLがありません")
    if args.baseline:
        result["new_errors"]=list(new_errors(result, json.loads(args.baseline.read_text(encoding="utf-8"))))
    args.output.write_text(json.dumps(result,ensure_ascii=False,indent=2,sort_keys=True)+'\n',encoding="utf-8")
    return int(bool(result.get("new_errors")))
if __name__ == "__main__":
    raise SystemExit(main())

