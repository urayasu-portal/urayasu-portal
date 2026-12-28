"""同じ基準日で生成した新旧のイベント一覧から、投稿時の確認対象を出力する。"""
import argparse
import json
import sys
from datetime import date
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit


def calendar_day(value):
    if not value or date.fromisoformat(value).isoformat() != value:
        raise ValueError(f"日付を確認してください: {value!r}")
    return value


class EventRows(HTMLParser):
    def __init__(self):
        super().__init__()
        self.rows = {}
        self.as_of = None
        self.empty = False

    def handle_starttag(self, tag, attrs):
        attr = dict(attrs)
        classes = (attr.get("class") or "").split()
        if "ev-filter" in classes:
            self.as_of = calendar_day(attr.get("data-as-of"))
        if "ev-empty" in classes and "ev-filter-empty" not in classes:
            self.empty = True
        if tag != "a" or "ev-row" not in classes or "is-past" in classes:
            return
        path = urlsplit(attr.get("href") or "").path.rstrip("/")
        if not path or path in self.rows:
            raise ValueError(f"記事URLが空または重複: {path!r}")
        spans = (attr.get("data-spans") or "").split()
        if not spans:
            raise ValueError(f"開催日の記載がありません: {path}")
        for span in spans:
            start, _, end = span.partition("/")
            if calendar_day(start) > calendar_day(end):
                raise ValueError(f"開催日が逆順です: {path} {span}")
        self.rows[path] = {"dates": sorted(spans), "openEnd": "data-open" in attr}


def read(public):
    page = EventRows()
    page.feed((public / "events/index.html").read_text(encoding="utf-8"))
    page.close()
    if not (page.as_of or page.empty) or (not page.rows and not page.empty):
        raise ValueError(f"{public}: イベント一覧の出力を確認してください")
    return page


def compare(before, after):
    if before.as_of and after.as_of and before.as_of != after.as_of:
        raise ValueError("基準日が異なります。Hugo の --clock を揃えてください")
    old, new = before.rows, after.rows
    return {
        "asOf": after.as_of or before.as_of,
        "new": sorted(new.keys() - old.keys()),
        "checkDates": {
            key: {"before": old[key], "after": new[key]}
            for key in sorted(old.keys() & new.keys()) if old[key] != new[key]
        },
        "noLongerListed": sorted(old.keys() - new.keys()),
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("before", type=Path, help="変更前の公開用フォルダー")
    parser.add_argument("after", type=Path, help="変更後の公開用フォルダー")
    args = parser.parse_args()
    try:
        result = compare(read(args.before), read(args.after))
    except (OSError, ValueError) as exc:
        print(f"イベント日程を照合できません。{exc}", file=sys.stderr)
        return 1
    print(json.dumps(result, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
