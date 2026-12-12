/* 記事を検索する欄だけの補足。Pagefind の索引・順位・件数を変えない。 */
(function () {
  'use strict';
  var box = document.getElementById('sidebar-search');
  if (!box || !box.dataset.related) return;
  var items = JSON.parse(box.dataset.related);
  var panel = document.createElement('div');
  panel.setAttribute('data-pagefind-ignore', '');
  panel.className = 'sidebar-related';
  panel.hidden = true;
  var label = document.createElement('strong');
  label.textContent = '関連する記事';
  panel.appendChild(label);
  items.forEach(function (item) {
    var link = document.createElement('a');
    link.href = item.href;
    link.textContent = item.title;
    link.style.cssText = 'display:block;padding:0.4em 0;line-height:1.6';
    panel.appendChild(link);
    item.link = link;
  });

  function refresh() {
    var field = box.querySelector('input');
    var term = field && field.value.trim();
    if (!term || box.dataset.composing) { panel.hidden = true; return; }
    var today = new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10);
    var results = box.querySelectorAll('.pagefind-ui__result-link');
    var visible = 0;
    items.forEach(function (item) {
      var show = item.terms.indexOf(term) >= 0 && item.start <= today && today <= item.end &&
        !Array.prototype.some.call(results, function (a) {
          return a.pathname === item.link.pathname && a.getClientRects().length > 0;
        });
      item.link.style.display = show ? 'block' : 'none';
      if (show) visible++;
    });
    panel.hidden = !visible;
    if (visible && !box.contains(panel)) {
      var drawer = box.querySelector('.pagefind-ui__drawer');
      if (drawer) drawer.before(panel);
      else box.appendChild(panel);
    }
  }
  box.addEventListener('compositionstart', refresh);
  box.addEventListener('compositionend', refresh);
  box.addEventListener('input', refresh);
  box.addEventListener('click', function () { setTimeout(refresh, 0); });
  new MutationObserver(refresh).observe(box, { childList: true, subtree: true });
  window.addEventListener('pageshow', refresh);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) refresh(); });
  function nextDay() {
    refresh();
    setTimeout(nextDay, 86400000 - (Date.now() + 9 * 3600000) % 86400000 + 50);
  }
  nextDay();
})();

