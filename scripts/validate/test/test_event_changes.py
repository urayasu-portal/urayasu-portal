"""python scripts/validate/test/test_event_changes.py"""
import sys
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from review_event_changes import compare, read


ROW = '<a class="ev-row" href="/posts/a/" data-spans="2027-02-01/2027-02-01"></a>'


class ReviewTest(unittest.TestCase):
    def page(self, content, day="2026-12-28"):
        with TemporaryDirectory() as tmp:
            path = Path(tmp) / "events"
            path.mkdir()
            bar = f'<div class="ev-filter" data-as-of="{day}"></div>' if day else ""
            (path / "index.html").write_text(bar + content, encoding="utf-8")
            return read(path.parent)

    def test_add_and_archive(self):
        empty = self.page('<p class="ev-empty"></p><a class="ev-row is-past"></a>', None)
        latest = self.page(ROW)
        self.assertEqual(compare(empty, latest)["new"], ["/posts/a"])
        self.assertEqual(compare(latest, empty)["noLongerListed"], ["/posts/a"])

    def test_changed_day(self):
        result = compare(self.page(ROW), self.page(ROW.replace("02-01", "02-02")))
        self.assertEqual(result["checkDates"]["/posts/a"]["after"]["dates"],
                         ["2027-02-02/2027-02-02"])

    def test_open_end(self):
        result = compare(self.page(ROW), self.page(ROW.replace("<a ", "<a data-open ")))
        self.assertTrue(result["checkDates"]["/posts/a"]["after"]["openEnd"])

    def test_url_and_body_change(self):
        changed = ROW.replace('href="/', 'href="https://example.org/').replace("></a>", ">訂正</a>")
        self.assertEqual(compare(self.page(ROW), self.page(changed))["checkDates"], {})

    def test_bad_input(self):
        for html in [ROW + ROW, ROW.replace("02-01", "02-30"), ROW.replace("data-spans", "x"), ""]:
            with self.subTest(html=html), self.assertRaises(ValueError):
                self.page(html)

    def test_same_day_required(self):
        with self.assertRaises(ValueError):
            compare(self.page(ROW), self.page(ROW, "2026-12-29"))


if __name__ == "__main__":
    unittest.main()
