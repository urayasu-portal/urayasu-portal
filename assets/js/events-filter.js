/* /events/ の開催日の絞り込み「すべて／今日／今週末／今月」（工程5B-1。layouts/_default/events.html から読み込む）
   - 今日は日本時間（Asia/Tokyo）の日付。閲覧者の端末のタイムゾーンに左右されない（UTC に9時間を足して日付を取る。日本に夏時間はない）
   - 各行の data-spans（event-dates の groups。「開始/終了」を空白区切り）と data-open（終了日未定）で判定する。
     判定する期間と1日でも重なる日程があれば表示する。終了日未定は開始日以降ずっと開催中とみなす
   - 今週末は土日（今日が土曜ならその土日、日曜なら今日だけ、平日なら次の土日）。祝日は含めない
   - 今月は今日から月末まで
   - ?when=today|weekend|month で状態を復元・共有できる。それ以外の値は「すべて」
   - JS が動かないときはボタンを出さず全件を表示したまま（ボタンは hidden で出力している）
   - GA4 の event_filter は利用者が条件を変更したときだけ送る（URL からの復元では送らない）。gtag が無い環境（本番以外）では送らない
   判定の関数は EvFilter として外に出している（scripts/validate/test/events-hugo.mjs がページなしで呼ぶ） */
var EvFilter = (function () {
  'use strict';
  var WHENS = ['all', 'today', 'weekend', 'month'];
  var WDAYS = ['日', '月', '火', '水', '木', '金', '土'];

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function ymd(d) { return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()); }
  function toDate(s) { var a = s.split('-'); return new Date(Date.UTC(+a[0], +a[1] - 1, +a[2])); }
  function addDays(s, n) { var d = toDate(s); d.setUTCDate(d.getUTCDate() + n); return ymd(d); }

  /* 日本時間の日付（YYYY-MM-DD） */
  function jstToday(date) { return ymd(new Date(date.getTime() + 9 * 3600 * 1000)); }

  /* 判定する期間 [開始, 終了]（YYYY-MM-DD）。「すべて」は null */
  function range(when, today) {
    if (when === 'today') return [today, today];
    if (when === 'weekend') {
      var w = toDate(today).getUTCDay();
      if (w === 0) return [today, today];
      if (w === 6) return [today, addDays(today, 1)];
      return [addDays(today, 6 - w), addDays(today, 7 - w)];
    }
    if (when === 'month') {
      var d = toDate(today);
      return [today, ymd(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)))];
    }
    return null;
  }

  /* data-spans を読む。書式に合わない値は使わない */
  function parseSpans(attr) {
    var out = [];
    (attr || '').split(' ').forEach(function (p) {
      var m = /^(\d{4}-\d{2}-\d{2})\/(\d{4}-\d{2}-\d{2})$/.exec(p);
      if (m && m[1] <= m[2]) out.push({ start: m[1], end: m[2] });
    });
    return out;
  }

  function matches(spans, open, r) {
    if (!r) return true;
    return spans.some(function (s) { return s.start <= r[1] && (open || s.end >= r[0]); });
  }

  function label(s) {
    var d = toDate(s);
    return (d.getUTCMonth() + 1) + '/' + d.getUTCDate() + '(' + WDAYS[d.getUTCDay()] + ')';
  }

  /* 再配備前のHTMLを読んだ時だけ、Hugo の event-calendar-status と同じ基準で再分類。
     span は開始日順。会期が重なれば開催中のうち終了日が近い方を採る。 */
  function current(spans, open, today) {
    var rest = spans.filter(function (s) { return open || s.end >= today; });
    if (!rest.length) return null;
    var slot = rest[0];
    rest.forEach(function (s) {
      if (s.start <= today && s.end < slot.end) slot = s;
    });
    var now = slot.start <= today;
    return { slot: slot, rest: rest, now: now,
      key: now ? '0|' + (open ? '9999-12-31' : slot.end) + '|' + slot.start : '1|' + slot.start };
  }

  function node(tag, cls, text) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text) el.textContent = text;
    return el;
  }

  function updateDates(row, info, open, today) {
    var date = row.querySelector('.ev-date'), title = row.querySelector('.ev-title');
    var badge = title.querySelector('.ev-now'), slot = info.slot;
    if (badge && !info.now) badge.remove();
    if (!badge && info.now) title.prepend(node('span', 'ev-now', '開催中'));
    if (open) return;
    function day(s, year) {
      var d = toDate(s);
      date.append((s.slice(0, 4) !== year ? s.slice(0, 4) + '/' : '') +
        (d.getUTCMonth() + 1) + '/' + d.getUTCDate(), node('span', 'ev-wd', '(' + WDAYS[d.getUTCDay()] + ')'));
    }
    date.textContent = '';
    day(slot.start, slot.start.slice(0, 4));
    if (slot.start !== slot.end) {
      date.append(node('span', 'ev-tilde', '〜'));
      day(slot.end, slot.start.slice(0, 4));
    }
    var summary = row.querySelector('.ev-sched');
    if (!summary) return;
    summary.textContent = '今後の日程：';
    var year = today.slice(0, 4), rest = info.rest;
    function stamp(s, sameMonth) {
      var d = toDate(s), t = node('time');
      t.dateTime = s;
      t.textContent = (s.slice(0, 4) === year ? '' : s.slice(0, 4) + '年') +
        (sameMonth ? '' : (d.getUTCMonth() + 1) + '月') + d.getUTCDate() + '日(' + WDAYS[d.getUTCDay()] + ')';
      year = s.slice(0, 4);
      summary.append(t);
    }
    rest.slice(0, rest.length > 3 ? 1 : 3).forEach(function (s, i) {
      if (i) summary.append('・');
      stamp(s.start, false);
      if (s.end !== s.start) {
        summary.append('〜');
        stamp(s.end, s.start.slice(0, 7) === s.end.slice(0, 7));
      }
    });
    if (rest.length > 3) summary.append('ほか全' + rest.length + '日程');
  }

  function refresh(today) {
    var active = [], ended = [], previous = '', group, focused = document.activeElement;
    var past = document.querySelector('.ev-past-list');
    rows.forEach(function (row) {
      var spans = parseSpans(row.dataset.spans), open = row.hasAttribute('data-open');
      var info = current(spans, open, today);
      var title = row.querySelector('.ev-title').cloneNode(true);
      title.querySelectorAll('.ev-now, .ev-kind').forEach(function (el) { el.remove(); });
      var name = title.textContent.trim();
      if (info) {
        updateDates(row, info, open, today);
        active.push({ row: row, name: name, info: info });
      } else if (spans.length) {
        var d = toDate(spans[0].start), body = node('span', 'ev-body');
        body.append(title);
        row.replaceChildren(node('span', 'ev-date', d.getUTCFullYear() + '/' + (d.getUTCMonth() + 1) + '/' + d.getUTCDate()), body);
        row.classList.add('is-past');
        row.removeAttribute('data-spans');
        row.hidden = false;
        ended.push({ row: row, last: spans.map(function (s) { return s.end; }).sort().pop() });
      }
    });
    if (ended.length) {
      if (!past) {
        var details = node('details', 'ev-past');
        past = node('div', 'ev-past-list');
        details.append(node('summary', '', '終了したイベントを見る（直近30件）'), past);
        list.after(details);
      }
      ended.sort(function (a, b) { return a.last.localeCompare(b.last); });
      ended.forEach(function (x) { past.prepend(x.row); });
      while (past.childElementCount > 30) past.lastElementChild.remove();
    }
    active.sort(function (a, b) { return a.info.key.localeCompare(b.info.key); });
    list.textContent = '';
    active.forEach(function (x) {
      var s = x.info.slot.start, heading = x.info.now ? '開催中' : s.slice(0, 4) + '年' + Number(s.slice(5, 7)) + '月';
      if (heading !== previous) {
        group = node('div', 'ev-group');
        list.append(node('h2', 'ev-month', heading), group);
        previous = heading;
      }
      group.append(x.row);
    });
    rows = list.querySelectorAll('.ev-row');
    if (!rows.length) {
      list.append(node('p', 'ev-empty', '現在、開催予定として掲載中のイベントはありません。'));
      document.querySelector('.ev-filter').hidden = true;
    }
    if (list.contains(focused)) focused.focus({ preventScroll: true });
    var script = document.getElementById('ev-items');
    if (script) {
      var data = JSON.parse(script.textContent);
      data.itemListElement = active.slice(0, 30).map(function (x, i) {
        return { '@type': 'ListItem', position: i + 1, url: x.row.href, name: x.name };
      });
      if (active.length) script.textContent = JSON.stringify(data);
      else script.remove();
    }
  }

  var NAMES = { today: '今日', weekend: '今週末', month: '今月' };
  var rows, list, buttons, status, empty;

  // 1記事に複数の開催回がある場合、別の日の地域と種類を混ぜない。
  function fits(meta, area, kind, span, today) {
    if (!area && !kind) return true;
    if (!meta) return false;
    if (!meta.sessions.length) {
      return (!area || meta.areas.includes(area)) && (!kind || meta.topics.includes(kind));
    }
    return meta.sessions.some(function (session) {
      return (!area || session.area === area) &&
        (!kind || (session.topics || []).includes(kind)) &&
        (!session.dates || session.dates.some(function (d) {
          return span ? d >= span[0] && d <= span[1] : d >= today;
        }));
    });
  }

  var panel, controls = {}, choices = new WeakMap();
  function value(k) { return controls[k] ? controls[k].value : ''; }
  function apply(when, action) {
    var today = jstToday(new Date()), date = value('day'), area = value('area'), kind = value('kind');
    var r = date ? [date, date] : range(when, today);
    var filtered = !!(r || area || kind);
    if (panel) panel.hidden = !rows.length;
    var n = 0;
    Array.prototype.forEach.call(rows, function (row) {
      var ok = matches(parseSpans(row.getAttribute('data-spans')), row.hasAttribute('data-open'), r);
      ok = ok && (!date || date >= today) && fits(choices.get(row), area, kind, r, today);
      row.hidden = !ok;
      /* 日付指定時のみ、複数日程の行を選択日で表示。元の枠は日付切替・解除用に残す。 */
      var picked = row.querySelector('.ev-specific');
      var baseDate = row.querySelector('.ev-date');
      var badge = row.querySelector('.ev-now');
      if (badge) badge.style.display = date && date !== today ? 'none' : '';
      if (picked) picked.remove();
      if (baseDate) {
        var show = ok && date && row.dataset.spans.indexOf(' ') !== -1;
        baseDate.style.display = show ? 'none' : '';
        if (show) baseDate.after(node('span', 'ev-date ev-specific', label(date)));
      }
      if (ok) n++;
    });
    /* 表示する行が無い見出し（開催中・○年○月）は、その一覧ごと隠す */
    Array.prototype.forEach.call(list.querySelectorAll('.ev-group'), function (g) {
      var any = !!g.querySelector('.ev-row:not([hidden])');
      g.hidden = !any;
      var h = g.previousElementSibling;
      if (h && h.classList.contains('ev-month')) h.hidden = !any || !!date;
    });
    Array.prototype.forEach.call(buttons, function (b) {
      b.setAttribute('aria-pressed', !date && b.getAttribute('data-when') === when ? 'true' : 'false');
    });
    var period = date ? date.replace(/-/g, '/') : r ? NAMES[when] + '（' + label(r[0]) +
      (r[1] !== r[0] ? '〜' + label(r[1]) : '') + '）' : '';
    var context = [period, area, kind].filter(Boolean).join('・');
    status.textContent = (context || 'すべて') + '　' + n + '件';
    status.hidden = !rows.length;
    empty.hidden = !rows.length || !filtered || n !== 0;
    if (!action) return;
    var q = new URLSearchParams(location.search);
    if (when === 'all') q.delete('when'); else q.set('when', when);
    Object.keys(controls).forEach(function (key) {
      if (value(key)) q.set(key, value(key)); else q.delete(key);
    });
    var qs = q.toString();
    history.replaceState(null, '', location.pathname + (qs ? '?' + qs : '') + location.hash);
    if (typeof gtag === 'function') {
      gtag('event', 'event_filter', {
        filter_type: action, filter_value: action === 'when' ? when : (value(action) || 'all'), result_count: n
      });
    }
  }

  function init() {
    var box = document.querySelector('.ev-filter');
    list = document.querySelector('.ev-list');
    if (!box || !list) return;
    rows = list.querySelectorAll('.ev-row');
    buttons = box.querySelectorAll('.ev-filter-btn');
    status = document.querySelector('.ev-filter-status');
    empty = document.querySelector('.ev-filter-empty');
    var when;
    panel = document.querySelector('.ev-criteria');
    if (panel) {
      rows.forEach(function (row) {
        if (row.dataset.choices) choices.set(row, JSON.parse(row.dataset.choices));
      });
      ['day','area','kind'].forEach(function (k) {
        var field = controls[k] = document.getElementById('ev-' + k);
        field.addEventListener('change', function () {
          if (k === 'day') when = 'all';
          apply(when, k);
        });
      });
    }
    function restore() {
      var params = new URLSearchParams(location.search);
      when = params.get('when');
      Object.keys(controls).forEach(function (key) {
        var field = controls[key];
        field.value = params.get(key) || '';
        if (!field.value) field.value = '';
      });
      if (value('day') || WHENS.indexOf(when) < 0) when = 'all';
      apply(when, false);
    }
    box.hidden = false;
    var day = box.dataset.asOf, timer;
    function sync() {
      var now = new Date(), today = jstToday(now);
      if (day && today > day) {
        refresh(today);
        day = today;
        apply(when, false);
      }
      clearTimeout(timer);
      timer = setTimeout(sync, Date.parse(addDays(today, 1) + 'T00:00:00+09:00') - now.getTime() + 50);
    }
    restore();
    sync();
    window.addEventListener('pageshow', function () { sync(); restore(); });
    window.addEventListener('popstate', restore);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) sync(); });
    document.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('.ev-filter-btn, .ev-filter-reset') : null;
      if (b) {
        when = b.getAttribute('data-when');
        var clear = b.classList.contains('ev-filter-reset');
        if (panel) {
          controls.day.value = '';
          if (clear) { controls.area.value = ''; controls.kind.value = ''; }
        }
        apply(when, clear ? 'reset' : 'when');
        if (clear && !list.contains(document.activeElement)) buttons[0].focus();
      }
    });
  }

  return { WHENS: WHENS, jstToday: jstToday, range: range, parseSpans: parseSpans, matches: matches, current: current, init: init };
})();

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', EvFilter.init);
  else EvFilter.init();
}
