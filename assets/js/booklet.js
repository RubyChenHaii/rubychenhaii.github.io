(function () {
  var stage = document.getElementById('flip-stage');
  if (!stage) return;
  var N = 36, base = '/assets/images/yigouxue/booklet/';
  var prev = document.getElementById('flip-prev'), next = document.getElementById('flip-next'), count = document.getElementById('flip-count');
  var mq = window.matchMedia('(min-width: 760px)');
  var page = 1; // current (left) page number
  function src(n) { return base + (n < 10 ? '0' : '') + n + '.webp' + ((window.__V && window.__V[base]) ? '?v=' + window.__V[base] : ''); }
  // 寬螢幕：封面單頁，之後 2-3、4-5…，最後一頁單頁
  function pagesFor(p) {
    if (!mq.matches) return [p];
    if (p === 1) return [1];
    var l = p % 2 === 0 ? p : p - 1;
    return l + 1 <= N ? [l, l + 1] : [l];
  }
  function preload(n) { if (n >= 1 && n <= N) { var i = new Image(); i.src = src(n); } }
  function render() {
    var ps = pagesFor(page); page = ps[0];
    stage.innerHTML = '';
    ps.forEach(function (n) {
      var im = document.createElement('img');
      im.src = src(n); im.alt = '衣構學讀本第 ' + n + ' 頁'; im.decoding = 'async';
      stage.appendChild(im);
    });
    var last = ps[ps.length - 1];
    prev.disabled = page <= 1; next.disabled = last >= N;
    count.textContent = (ps.length > 1 ? ps[0] + '–' + last : ps[0]) + ' / ' + N;
    preload(last + 1); preload(last + 2); preload(page - 1);
  }
  function go(d) {
    var ps = pagesFor(page);
    if (d > 0) { if (ps[ps.length - 1] < N) page = ps[ps.length - 1] + 1; }
    else if (page > 1) page = page - 1;
    render();
  }
  prev.addEventListener('click', function () { go(-1); });
  next.addEventListener('click', function () { go(1); });
  stage.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') go(-1); else if (e.key === 'ArrowRight') go(1);
  });
  var x0 = null;
  stage.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
  stage.addEventListener('touchend', function (e) {
    if (x0 === null) return;
    var dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
  });
  (mq.addEventListener ? mq.addEventListener('change', render) : mq.addListener(render));
  render();
})();
