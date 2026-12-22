// ERKAK · раздел рыбалки: «сейчас в сезоне», вкладки аудиторий, фильтр туров.
(function(){
  'use strict';
  var E = window.ERK || {}, U = E.ui || {};
  var $ = function(s, r){ return (r || document).querySelector(s); }, $$ = function(s, r){ return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var fill = function(s, v){ return String(s || '').replace(/\{(\w+)\}/g, function(m, k){ return v[k] != null ? v[k] : m; }); };

  // Сейчас в сезоне
  var live = $('#live span');
  var m = new Date().getMonth(), th = $$('th[scope=col][title]')[m]; // название месяца уже есть в календаре ниже
  if (live && E.season && th) {
    var cjk = /^(zh|ja)$/.test(E.lang), sep = cjk ? '、' : E.lang === 'ar' ? '، ' : ', ';
    // Название рыбы внутри фразы — со строчной буквы (кроме немецкого и аббревиатур вроде GT)
    var low = function(s){ return E.lang === 'de' || (s.length > 1 && s.charAt(1) !== s.charAt(1).toLocaleLowerCase(E.locale)) ? s : s.charAt(0).toLocaleLowerCase(E.locale) + s.slice(1); };
    var top = function(l){ return E.season.filter(function(r){ return r[1][m] >= l; }).map(function(r){ return low(r[0]); }); };
    var hot = top(3), good = top(2);
    var what = hot.length ? fill(U.livePeak, { list:hot.slice(0, 2).join(sep) }) : good.length ? fill(U.liveGood, { list:good.slice(0, 2).join(sep) }) : U.liveFresh;
    live.textContent = th.title + (cjk ? '：' : ': ') + what + '\u00A0· ' + (E.sea[m] >= 3 ? U.liveCalm : U.liveMonsoon);
  }

  // Вкладки аудиторий
  var tabs = $$('[role=tab]');
  function sel(t){ tabs.forEach(function(x){ var on = x === t; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; document.getElementById(x.getAttribute('aria-controls')).hidden = !on; }); }
  tabs.forEach(function(t, i){
    t.addEventListener('click', function(){ sel(t); });
    t.addEventListener('keydown', function(e){ var rtl = document.dir === 'rtl', d = e.key === 'ArrowRight' ? (rtl ? -1 : 1) : e.key === 'ArrowLeft' ? (rtl ? 1 : -1) : 0; if (!d) return; e.preventDefault(); var n = tabs[(i + d + tabs.length) % tabs.length]; sel(n); n.focus(); });
  });

  // Фильтр туров
  var grid = $('#tours-grid');
  $$('[data-f]').forEach(function(b){ b.addEventListener('click', function(){
    $$('[data-f]').forEach(function(x){ x.setAttribute('aria-pressed', x === b); });
    var f = b.getAttribute('data-f');
    $$('.card', grid).forEach(function(c){ c.hidden = f !== 'all' && c.getAttribute('data-cat') !== f; if (!c.hidden) c.classList.add('in'); });
  }); });
})();
