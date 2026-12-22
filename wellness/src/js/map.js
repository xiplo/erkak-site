// ERKAK · карта рыбалки: масштаб, фильтры, карточка места. Без этого файла точки — обычные ссылки на карточки ниже.
(function(){
  'use strict';
  var root = document.getElementById('fm'); if (!root) return;
  var $ = function(s, r){ return (r || document).querySelector(s); }, $$ = function(s, r){ return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var svg = $('.fm-svg', root), card = $('.fm-card', root), pins = $$('.pin', svg), rows = $$('.spot-row[data-k]'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  var info = {}, html = {}; rows.forEach(function(r){ info[r.id.slice(2)] = r; html[r.id] = r.innerHTML; });
  // На телефоне карточки мест под картой свёрнуты: статус, название и цена; остальное — по нажатию
  if (innerWidth <= 760) rows.forEach(function(r){
    if (r.getAttribute('data-k') === 'no') return;
    var h = $('h3', r), b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-expanded', 'false'); b.textContent = h.textContent; h.textContent = ''; h.appendChild(b); r.classList.add('fold');
    b.addEventListener('click', function(){ b.setAttribute('aria-expanded', !r.classList.toggle('fold')); });
  });
  root.classList.add('js');

  // ── Вид: прямоугольник карты [x, y, ширина, высота] ──
  var MIN = 26, home = root.getAttribute('data-home').split(' ').map(Number), land = root.getAttribute('data-land').split(' ').map(Number), cur, raf;
  function ratio(){ return svg.clientWidth / Math.max(1, svg.clientHeight); }
  function fit(b){ var r = ratio(), w = Math.max(b[2], b[3] * r); return [b[0] + b[2] / 2 - w / 2, b[1] + b[3] / 2 - w / r / 2, w, w / r]; }
  function set(v){
    var max = Math.min(fit(home)[2], land[2], land[3] * ratio()), w = Math.min(Math.max(v[2], MIN), max), h = w / ratio(), cx = v[0] + v[2] / 2, cy = v[1] + v[3] / 2;
    cx = Math.min(Math.max(cx, home[0]), home[0] + home[2]); cy = Math.min(Math.max(cy, home[1]), home[1] + home[3]);
    // за край контуров не уводим: там пусто
    cx = Math.min(Math.max(cx, land[0] + w / 2), land[0] + land[2] - w / 2); cy = Math.min(Math.max(cy, land[1] + h / 2), land[1] + land[3] - h / 2);
    cur = [cx - w / 2, cy - h / 2, w, h];
    svg.setAttribute('viewBox', cur.map(function(n){ return n.toFixed(1); }).join(' '));
    svg.style.setProperty('--k', (w / svg.clientWidth).toFixed(4));
    svg.classList.toggle('far', w > 620);
    labels();
  }
  function go(v){
    v = fit(v); cancelAnimationFrame(raf);
    if (calm || !cur) return set(v);
    var a = cur.slice(), t0 = performance.now();
    (function step(t){ var p = Math.min(1, (t - t0) / 420), e = 1 - Math.pow(1 - p, 3); set(a.map(function(n, i){ return n + (v[i] - n) * e; })); if (p < 1) raf = requestAnimationFrame(step); })(t0);
  }
  function zoom(f, px, py){ // f < 1 — ближе; точка под курсором остаётся на месте
    var x = cur[0] + cur[2] * (px == null ? .5 : px), y = cur[1] + cur[3] * (py == null ? .5 : py);
    return [x - (x - cur[0]) * f, y - (y - cur[1]) * f, cur[2] * f, cur[3] * f];
  }

  // ── Подписи: ставим справа, слева, сверху или снизу; не помещается — прячем до приближения ──
  var size = {};
  function labels(){
    if (svg.classList.contains('far')) return;
    var k = cur[2] / svg.clientWidth, busy = [], vis = pins.filter(function(p){ return !p.classList.contains('off'); });
    var pos = vis.map(function(p){ var m = p.transform.baseVal[0].matrix; return { p:p, x:(m.e - cur[0]) / k, y:(m.f - cur[1]) / k }; }).filter(function(o){ return o.x > -20 && o.y > -20 && o.x < svg.clientWidth + 20 && o.y < svg.clientHeight + 20; });
    pos.forEach(function(o){ busy.push([o.x - 8, o.y - 8, o.x + 8, o.y + 8]); });
    pos.sort(function(a, b){ return b.p.classList.contains('on') - a.p.classList.contains('on') || a.p.classList.contains('no') - b.p.classList.contains('no'); });
    pos.forEach(function(o){
      var t = $('text', o.p), id = o.p.getAttribute('data-id'), w = size[id] || (size[id] = t.getComputedTextLength() || 60);
      var ok = [[12, 4.5, 'start', 12, -8], [-12, 4.5, 'end', -12 - w, -8], [0, -13, 'middle', -w / 2, -26], [0, 23, 'middle', -w / 2, 10]].some(function(c){
        var b = [o.x + c[3], o.y + c[4], o.x + c[3] + w, o.y + c[4] + 16];
        if (b[0] < 2 || b[2] > svg.clientWidth - 2 || busy.some(function(q){ return b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1]; })) return false;
        t.setAttribute('x', c[0]); t.setAttribute('y', c[1]); t.setAttribute('text-anchor', c[2]); busy.push(b); return true;
      });
      o.p.classList.toggle('mute', !ok);
    });
  }

  // ── Карточка места ──
  var open = '';
  function show(id, move){
    var r = info[id]; if (!r) return;
    open = id; card.innerHTML = html[r.id]; card.hidden = false;
    var x = document.createElement('button'); x.type = 'button'; x.className = 'fm-x'; x.setAttribute('aria-label', root.getAttribute('data-close')); x.innerHTML = '&times;'; x.addEventListener('click', hide); card.appendChild(x);
    pins.forEach(function(p){ var on = p.getAttribute('data-id') === id; p.classList.toggle('on', on); if (on) { p.parentNode.appendChild(p); focus(p, move); } });
    try { history.replaceState(null, '', '#s-' + id); } catch (e) {}
  }
  // Точка должна быть видна рядом с карточкой: на телефоне карточка закрывает низ карты
  function focus(p, move){
    var m = p.transform.baseVal[0].matrix, over = innerWidth <= 980 ? card.offsetHeight / svg.clientHeight : 0, y = (m.f - cur[1]) / cur[3], x = (m.e - cur[0]) / cur[2];
    if (!move && cur[2] <= 420 && x > .06 && x < .94 && y > .14 && y < .94 - over) return labels();
    mark(''); var w = Math.min(cur[2], 240), h = w / ratio(); go([m.e - w / 2, m.f - h * (1.1 - over) / 2, w, h]);
  }
  function hide(){ open = ''; card.hidden = true; card.innerHTML = ''; pins.forEach(function(p){ p.classList.remove('on'); }); labels(); try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {} }

  var moved = false; // после перетаскивания щелчок не считается нажатием на точку
  svg.addEventListener('click', function(e){
    var p = e.target.closest('.pin'), g = e.target.closest('.rg');
    if (moved) { e.preventDefault(); moved = false; return; }
    if (p) { e.preventDefault(); show(p.getAttribute('data-id')); }
    else if (g) { e.preventDefault(); region(g.getAttribute('data-reg')); }
  });

  // ── Районы ──
  var chips = $$('[data-view]', root);
  function mark(id){ chips.forEach(function(c){ c.setAttribute('aria-pressed', c.getAttribute('data-reg') === id); }); }
  function region(id){ var c = chips.filter(function(c){ return c.getAttribute('data-reg') === id; })[0]; if (!c) return; mark(id); go(c.getAttribute('data-view').split(' ').map(Number)); }
  chips.forEach(function(c){ c.addEventListener('click', function(){ region(c.getAttribute('data-reg')); }); });
  $$('[data-zoom]', root).forEach(function(b){ b.addEventListener('click', function(){ var v = zoom(b.getAttribute('data-zoom') === 'in' ? .55 : 1.8); mark(''); go(v); }); });

  // ── Фильтры: вид места, рыба, месяц ──
  var kind = 'all', fish = $('#fm-fish'), month = $('#fm-month'), count = $('#fm-count');
  function apply(){
    var f = fish.value, m = month.value, n = 0;
    rows.forEach(function(r){
      var k = r.getAttribute('data-k'), ok = kind === 'all' ? true : kind === k;
      if (ok && f) ok = (' ' + r.getAttribute('data-f') + ' ').indexOf(' ' + f + ' ') > -1;
      if (ok && m) ok = k !== 'no' && (' ' + r.getAttribute('data-m') + ' ').indexOf(' ' + m + ' ') > -1;
      r.hidden = !ok; if (ok) n++;
    });
    pins.forEach(function(p){ p.classList.toggle('off', info[p.getAttribute('data-id')].hidden); });
    $$('.fm-reg').forEach(function(s){ s.hidden = !$$('.spot-row', s).some(function(r){ return !r.hidden; }); });
    if (open && info[open].hidden) hide();
    count.textContent = root.getAttribute('data-count').replace('{n}', n);
    labels();
  }
  $$('[data-kind]', root).forEach(function(b){ b.addEventListener('click', function(){ kind = b.getAttribute('data-kind'); $$('[data-kind]', root).forEach(function(x){ x.setAttribute('aria-pressed', x === b); }); apply(); }); });
  fish.addEventListener('change', apply); month.addEventListener('change', apply);

  // ── Перетаскивание и щипок. Одним пальцем по вертикали страница листается как обычно (touch-action: pan-y) ──
  var pts = {}, base;
  var P = function(){ return Object.keys(pts).map(function(k){ return pts[k]; }); };
  svg.addEventListener('pointerdown', function(e){ pts[e.pointerId] = [e.clientX, e.clientY]; moved = false; base = { v:cur.slice(), p:P().map(function(a){ return a.slice(); }) }; cancelAnimationFrame(raf); });
  addEventListener('pointermove', function(e){
    if (!pts[e.pointerId] || !base) return;
    pts[e.pointerId] = [e.clientX, e.clientY];
    var a = P(), b = base.p, r = svg.getBoundingClientRect(), v = base.v, k = v[2] / r.width;
    if (a.length !== b.length) return;
    if (a.length === 1) {
      var dx = a[0][0] - b[0][0], dy = a[0][1] - b[0][1];
      if (!moved && Math.hypot(dx, dy) < 6) return;
      moved = true; set([v[0] - dx * k, v[1] - dy * k, v[2], v[3]]);
    } else {
      var d0 = Math.hypot(b[0][0] - b[1][0], b[0][1] - b[1][1]), d1 = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]), f = d0 / Math.max(1, d1);
      var cx = (b[0][0] + b[1][0]) / 2 - r.left, cy = (b[0][1] + b[1][1]) / 2 - r.top, nx = (a[0][0] + a[1][0]) / 2 - r.left, ny = (a[0][1] + a[1][1]) / 2 - r.top;
      moved = true; var X = v[0] + cx * k, Y = v[1] + cy * k, w = v[2] * f; set([X - nx * w / r.width, Y - ny * w / r.width, w, w / ratio()]);
    }
    mark('');
  });
  var up = function(e){ if (!pts[e.pointerId]) return; delete pts[e.pointerId]; base = P().length ? { v:cur.slice(), p:P().map(function(a){ return a.slice(); }) } : null; if (!base) setTimeout(function(){ moved = false; }, 0); };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  svg.addEventListener('wheel', function(e){ if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); var r = svg.getBoundingClientRect(); set(zoom(Math.exp(e.deltaY * .01), (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height)); }, { passive:false });
  svg.addEventListener('dblclick', function(e){ e.preventDefault(); var r = svg.getBoundingClientRect(); go(zoom(.5, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height)); });
  addEventListener('resize', function(){ if (cur) set(fit(cur)); });

  // Прямая ссылка на место (#s-…) или рыбу (?fish=…) открывает карту сразу на нужном
  set(fit(home));
  var qf = new URLSearchParams(location.search).get('fish'); if (qf && $('option[value="' + qf.replace(/[^\w-]/g, '') + '"]', fish)) { fish.value = qf; }
  apply();
  var h = /^#s-([\w-]+)$/.exec(location.hash), g = /^#reg-([\w-]+)$/.exec(location.hash);
  if (h && info[h[1]]) { show(h[1], true); root.scrollIntoView({ block:'start' }); } else if (g) region(g[1]);
  document.fonts && document.fonts.ready.then(function(){ size = {}; labels(); });
})();
