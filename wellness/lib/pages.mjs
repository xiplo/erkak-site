// ERKAK · страницы. Каждая функция возвращает готовый HTML для одного языка (контекст C).
import { esc, inline } from './util.mjs';
import { ringArt, icon, placeShort } from './art.mjs';
import { mapSvg, viewBox, bbox, LAND } from './map.mjs';
import { page, btn, T, sh, price, crumbs, crumbsLd, faq, faqLd, monthsBar, ticks, card, dirTile, placeCard, row, gcard, leadForm, fishNav, photo } from './site.mjs';
import { hasPhoto } from './photo.mjs';

const ORG = C => ({ '@type':'Organization', '@id':C.SITE.origin + '/#org', name:'ERKAK', url:C.SITE.origin + '/' });
const opt = (name, val, label, sub, n) => `<div class="opt"><input type="radio" name="${name}" id="q-${name}-${val}" value="${val}"><label for="q-${name}-${val}"><i>${n != null ? String(n).padStart(2, '0') : ''}</i><span><strong>${esc(label)}</strong>${sub ? `<small>${esc(sub)}</small>` : ''}</span></label></div>`;
const stepsHtml = (C, arr, cls = '') => `<div class="steps ${cls}">${arr.map(([h, p], i) => `<div class="step rv" style="--d:${i}"><b>${i + 1}</b><h3>${T(C, h)}</h3><p>${T(C, p)}</p></div>`).join('')}</div>`;
const paysHtml = C => `<div class="pays">${C.L.site.pays.map(x => `<span>${esc(x)}</span>`).join('')}</div>`;
// Первое предложение (для карточек): «…» / «。» / «؟» — любой язык
// Прилёт: «HKT · ~40 мин до места» — аэропорт и ориентир трансфера (данные места в core.mjs)
const fly = (C, d) => d && d.air ? `<div><dt>${esc(C.I.t('prog.fly'))}</dt><dd>${esc(C.I.t('prog.flyVal', { a:d.air, t:d.tr < 90 ? C.I.t('time.min', { n:C.I.num(d.tr) }) : C.I.t('time.h', { n:C.I.num(Math.round(d.tr / 30) / 2) }) }))}</dd></div>` : '';
// Список на странице места: сезон по месяцам, дорога и документы («**Ноябрь–апрель** — …»)
const dlist = (C, arr) => arr && arr.length ? `<ul class="dlist">${arr.map(x => `<li>${T(C, x)}</li>`).join('')}</ul>` : '';
const firstSentence = s => { const m = /^[\s\S]*?[.!?。！？؟](?=\s|$)/.exec(String(s).trim()); return (m ? m[0] : String(s)).trim(); };
// «4 программы» / «12 programs» / «12 个项目»: число и существительное в нужной форме
// Перечисление по правилам языка: «Пхукет и Бангкок», «Phuket and Bangkok», «普吉岛和曼谷»
const listOf = (C, arr) => arr.join({ ar:'، ', zh:'、', ja:'、' }[C.code] || ', '); // без «и»: в названиях мест оно уже есть («Самуи и Ко Тао»)
const NP = (C, n) => C.I.count(n, C.L.nouns.program);
// Место для title: короткое («Пхукет»), и пустое, если оно уже есть в названии
const whereFor = p => { const w = p.type === 't' ? String(p.where || '').split('·')[0].trim() : placeShort(p.where); const title = p.title.replace(/\*/g, '').toLowerCase(); const named = w.toLowerCase().split(/ или | or | oder | أو |または| 또는 |หรือ|或| yoki /).every(x => x && title.includes(x.slice(0, Math.max(3, x.length - 2)))); return named ? '' : w; };
// Убрать «висящие» разделители, если подстановка оказалась пустой: «X — , от Y» → «X — от Y»
const tidy = s => s.replace(/([,，،、])(?:\s*[,，،、])+/g, '$1').replace(/\s*([—–:|｜·])\s*[,，،、]\s*/g, ' $1 ').replace(/\s*[,，،]\s*([—–|｜])/g, ' $1').replace(/([—–])\s*([—–])/g, '$1').replace(/\(\s*\)|（\s*）/g, '').replace(/\s{2,}/g, ' ').replace(/\s+([,.，。])/g, '$1').trim();
const idOf = s => s.toLowerCase().replace(/<[^>]+>|\*/g, '').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 60);

function tripLd(C, p, items, availability, image){
  return { '@context':'https://schema.org', '@type':'TouristTrip', '@id':C.SITE.origin + p.href + '#trip', name:p.title.replace(/\*/g, ''), description:p.short.replace(/\*/g, ''), inLanguage:C.L.meta.htmlLang, image:C.SITE.origin + `/assets/og/${image}.jpg`,
    touristType:C.dir[p.dir].name, provider:ORG(C),
    ...(items && items.length ? { itinerary:{ '@type':'ItemList', itemListElement:items.map((x, i) => ({ '@type':'ListItem', position:i + 1, name:String(x).replace(/\*/g, '') })) } } : {}),
    offers:{ '@type':'Offer', price:p.price, priceCurrency:p.cur, availability:'https://schema.org/' + availability, url:C.SITE.origin + p.href, seller:ORG(C) } };
}

// ════ Главная ═════════════════════════════════════════════════════════
export function hub(C){
  const I = C.I, H = C.L.hub;
  const goals = C.L.goals;
  const byId = C.item;
  const regionOpts = Object.entries(C.L.regions).map(([id, n]) => `<option value="${id}">${esc(n)}</option>`).join('');
  const monthOpts = I.monthsLong.map((m, i) => `<option value="${i + 1}">${esc(m)}</option>`).join('');
  const budgetOpts = H.budgets.map(([v, n]) => `<option value="${v}">${esc(n)}</option>`).join('');
  const places = C.dests.filter(d => d.page);
  const body = `
<section class="hero">
  <div class="wrap">
    <div class="hero-media">
    ${photo('hero', { sizes:'(max-width:1240px) 100vw, 1200px', eager:true, alt:'ERKAK — ' + C.L.ui.brand.tag })}
    <div class="hero-copy">
      <h1 class="display">${C.code === 'zh' || C.code === 'ja' ? T(C, H.title).replace(/。(?!<\/em>)/g, '。<br>') : C.code === 'ko' ? T(C, H.title).replace(/\. (?!<\/em>)/g, '.<br>') : C.code === 'th' ? T(C, H.title).replace(/ (?![^<>]*>)/g, '<br>') : T(C, H.title)}</h1>
      <p class="lede">${T(C, I.t('hub.lede', { n:C.items.length, d:C.dirs.length }))}</p>
      <div class="btns">${btn(I.t('cta.pick'), '#pick', 'btn-light btn-lg')}${btn(H.ctaAll, '#top', 'btn-glass btn-lg')}</div>
    </div>
    <dl class="hero-stats">
      <div><dd>${C.items.length}</dd><dt>${esc(I.word(C.items.length, H.stat.programs))}</dt></div>
      <div><dd>${C.dirs.length}</dd><dt>${esc(I.word(C.dirs.length, H.stat.dirs))}</dt></div>
      <div><dd>${C.SITE.countries}</dd><dt>${esc(I.word(C.SITE.countries, H.stat.countries))}</dt></div>
    </dl>
    </div>
    <div class="goal-chips" role="group" aria-label="${esc(H.goals.kicker)}">${C.goals.map(g => `<button class="gchip" type="button" data-goal="${g}">${esc(goals[g][0])}</button>`).join('')}</div>
  </div>
</section>

<section class="sec-t">
  <div class="wrap bands">
    <a class="band rv" href="${C.path('fishprices')}"><span class="badge badge-glass">${esc(C.L.prices.home.badge)}</span><h2 class="h3">${T(C, C.boatText(C.L.prices.home.title))}</h2><p>${T(C, C.boatText(C.L.prices.home.lede))}</p><span class="btn btn-light">${esc(C.L.prices.home.cta)}${icon('arrow')}</span></a>
    <a class="band band-soft rv" style="--d:1" href="${C.path('private')}"><span class="badge">${esc(C.L.private.badge)}</span><h2 class="h3">${T(C, C.L.private.home.title)}</h2><p>${T(C, C.L.private.home.lede)}</p><span class="btn btn-primary">${esc(C.L.private.home.cta)}${icon('arrow')}</span></a>
  </div>
</section>

<section class="sec cv" id="dirs" aria-labelledby="h-dirs">
  <div class="wrap">
    ${sh(C, 3, H.dirs.kicker, T(C, I.t('hub.dirsTitle', { n:C.dirs.length })), H.dirs.lede)}
    <div class="dirs">${C.dirs.map((d, i) => dirTile(C, d, i)).join('')}</div>
  </div>
</section>

<section class="sec cv" id="top" aria-labelledby="h-top">
  <div class="wrap">
    ${sh(C, 4, H.top.kicker, T(C, H.top.title), I.t('hub.topLede', { date:C.L.site.pricesAsOf }))}
    <div class="tools rv" role="search">
      <div class="fld search"><label for="f-q">${esc(H.top.search)}</label><input id="f-q" type="search" placeholder="${esc(H.top.searchPh)}" autocomplete="off">${icon('search')}</div>
      <div class="fld"><label for="f-goal">${esc(H.top.goal)}</label><select id="f-goal"><option value="">${esc(H.top.any)}</option>${C.goals.map(g => `<option value="${g}">${esc(goals[g][0])}</option>`).join('')}</select>${icon('chevron')}</div>
      <div class="fld"><label for="f-reg">${esc(H.top.region)}</label><select id="f-reg"><option value="">${esc(H.top.world)}</option>${regionOpts}</select>${icon('chevron')}</div>
      <div class="fld"><label for="f-month">${esc(H.top.month)}</label><select id="f-month"><option value="">${esc(H.top.anyMonth)}</option>${monthOpts}</select>${icon('chevron')}</div>
      <div class="fld"><label for="f-budget">${esc(H.top.budget)}</label><select id="f-budget"><option value="">${esc(H.top.anyBudget)}</option>${budgetOpts}</select>${icon('chevron')}</div>
      <label class="hot-t"><input type="checkbox" id="f-hot">${esc(H.top.hot)}</label>
    </div>
    <p class="count" id="count" aria-live="polite">${esc(I.t('hub.count', { n:C.items.length, m:C.items.length }))}</p>
    <div class="grid" id="catalog">${C.items.map(p => card(C, p)).join('')}</div>
    <div class="more"><button class="btn btn-ghost" type="button" id="more">${esc(H.top.more)}</button></div>
    <div class="empty" id="empty" hidden><p class="h3">${esc(H.top.empty)}</p>${btn(I.t('cta.pick'), '#pick', 'btn-primary')}</div>
  </div>
</section>

<section class="sec" aria-labelledby="h-fish">
  <div class="wrap">
    <div class="feature rv">
      <div class="feature-ph">${photo('fishing-hero', { sizes:'(max-width:900px) 100vw, 600px', alt:C.dir.fishing.name })}</div>
      <div class="feature-copy">
        <h2 class="h2" id="h-fish">${T(C, H.fish.title)}</h2>
        <p class="lede">${T(C, H.fish.lede)}</p>
        <div class="btns">${btn(H.fish.cta, C.path('dir:fishing'), 'btn-primary')}${btn(I.t('cta.pickTour'), C.path('dir:fishing') + '#pick', 'btn-ghost')}</div>
        <div class="rows">${['pro-gt', 'bigame-day', 'family-half'].map(id => row(C, byId[id])).join('')}</div>
      </div>
    </div>
  </div>
</section>

<section class="sec stone" aria-labelledby="h-routes">
  <div class="wrap">
    ${sh(C, 5, H.routes.kicker, T(C, H.routes.title), H.routes.lede)}
    <div class="routes">${C.combos.map((r, i) => { const ps = r.items.map(id => byId[id]); const sum = ps.reduce((a, p) => a + p.usdEq, 0);
      return `<article class="route rv" style="--d:${i}"><p class="card-k">${esc(H.routes.kickerOne)} ${i + 1}</p><h3>${T(C, H.routes.items[r.id][0])}</h3><p>${T(C, H.routes.items[r.id][1])}</p><ol>${ps.map(p => `<li><a href="${p.href}">${T(C, p.title)}</a><span>${esc(p.durLabel)}</span></li>`).join('')}</ol><div class="route-f">${price(C, Math.round(sum / 100) * 100, 'USD', H.routes.approx, { from:false })}<button class="btn btn-primary btn-sm" type="button" data-plan-many="${r.items.join(',')}">${esc(H.routes.add)}</button></div></article>`; }).join('')}</div>
  </div>
</section>

<section class="sec soft" id="club" aria-labelledby="h-club">
  <div class="wrap">
    ${sh(C, 6, H.club.kicker, T(C, H.club.title), H.club.lede)}
    <div class="club">${H.club.tiers.map((t, i) => `<article class="tier rv${i === 1 ? ' feat' : ''}${i === 2 ? ' black' : ''}" style="--d:${i}"><p class="tier-name">${esc(t.name)}</p><div class="tier-p num">${esc(/\d/.test(t.price) ? I.money(+t.price.replace(/\D/g, ''), 'USD') : t.price)}<small>${esc(t.per)}</small></div><ul>${t.points.map(x => `<li>${T(C, x)}</li>`).join('')}</ul>${btn(t.cta, '#pick', i === 1 ? 'btn-primary btn-block' : 'btn-ghost btn-block', `data-club="${['free', 'club', 'black'][i]}"`)}</article>`).join('')}</div>
    <p class="small" style="margin-block-start:26px">${T(C, H.club.note)}</p>
  </div>
</section>

<section class="sec" id="ring" aria-labelledby="h-ring">
  <div class="wrap split ring-teaser">
    <a class="ring-tile rv" href="${C.path('ring')}" tabindex="-1" aria-hidden="true">${ringArt('')}</a>
    <div class="rv" style="--d:2"><span class="badge">${esc(C.L.ring.status)}</span><h2 class="h2" style="margin-block:14px 16px">${T(C, C.L.ring.home.title)}</h2><p class="lede">${T(C, C.L.ring.home.lede)}</p>
      <div class="btns" style="margin-block-start:26px">${btn(C.L.ring.home.cta, C.path('ring'), 'btn-primary')}</div></div>
  </div>
</section>

<section class="sec" aria-labelledby="h-how">
  <div class="wrap">
    ${sh(C, 7, H.how.kicker, T(C, H.how.title), H.how.lede)}
    ${stepsHtml(C, H.how.steps)}
    ${paysHtml(C)}
  </div>
</section>

<section class="sec stone" aria-labelledby="h-places">
  <div class="wrap">
    ${sh(C, 8, H.places.kicker, T(C, H.places.title), H.places.lede)}
    <div class="places">${places.slice(0, 8).map(d => placeCard(C, d)).join('')}</div>
    <div class="btns after">${btn(H.places.all, C.path('dests'), 'btn-ghost')}</div>
    <div style="margin-block-start:var(--sec)">
      ${sh(C, 9, H.guides.kicker, T(C, H.guides.title), '')}
      <div class="gcards strip">${C.guides.slice(0, 3).map(g => gcard(C, g)).join('')}</div>
      <div class="btns after">${btn(H.guides.all, C.path('guides'), 'btn-ghost')}</div>
    </div>
  </div>
</section>

<section class="sec soft" id="pick" aria-labelledby="h-pick">
  <div class="wrap">
    ${sh(C, 10, H.quiz.kicker, T(C, H.quiz.title), H.quiz.lede, 'center')}
    <form class="quiz" id="quiz" data-type="eco" novalidate>
      <div class="q-top"><span id="q-num">1 / 5</span><div class="q-track"><i id="q-bar"></i></div></div>
      <div class="q-step" data-step="goal"><h3>${esc(H.quiz.q1)}</h3><p class="hint">${esc(H.quiz.h1)}</p><div class="opts">${C.goals.map((g, i) => opt('goal', g, goals[g][0], goals[g][1], i + 1)).join('')}</div></div>
      <div class="q-step" data-step="reg" hidden><h3>${esc(H.quiz.q2)}</h3><p class="hint">${esc(H.quiz.h2)}</p><div class="opts">${Object.entries(C.L.regions).map(([id, n], i) => opt('reg', id, n, '', i + 1)).join('')}${opt('reg', 'any', H.quiz.anyWhere, H.quiz.anyWhereSub, Object.keys(C.L.regions).length + 1)}</div></div>
      <div class="q-step" data-step="dur" hidden><h3>${esc(H.quiz.q3)}</h3><p class="hint">${esc(H.quiz.h3)}</p><div class="opts">${H.quiz.durs.map(([v, n, s], i) => opt('dur', v, n, s, i + 1)).join('')}</div></div>
      <div class="q-step" data-step="budget" hidden><h3>${esc(H.quiz.q4)}</h3><p class="hint">${esc(H.quiz.h4)}</p><div class="opts">${H.budgets.map(([v, n], i) => opt('budget', v, n, '', i + 1)).join('')}</div></div>
      <div class="q-step" data-step="contact" hidden>
        <p class="kicker">${esc(H.quiz.result)}</p><div class="picks" id="q-picks"></div>
        <h3 class="q-last">${esc(H.quiz.q5)}</h3>
        <div class="fields">
          <div class="field"><label for="q-name">${esc(I.t('form.name'))}</label><input id="q-name" name="name" autocomplete="given-name" placeholder="${esc(I.t('form.namePh'))}"></div>
          <div class="field"><label for="q-contact">${esc(I.t('form.contact'))}</label><input id="q-contact" name="contact" autocomplete="tel" placeholder="${esc(I.t('form.contactPh'))}"></div>
          <div class="field" style="grid-column:1/-1"><label for="q-date">${esc(I.t('form.date'))}</label><input id="q-date" name="date" autocomplete="off" placeholder="${esc(I.t('form.datePh'))}"></div>
        </div>
        <input class="hp" name="company" tabindex="-1" autocomplete="off" aria-hidden="true">
        <p class="small" style="margin-block-start:22px">${inline(I.t('form.consent', { privacy:C.path('privacy') }))}</p>
      </div>
      <div class="q-done" id="q-done" hidden></div>
      <div class="q-nav"><button class="btn btn-ghost" type="button" id="q-back" disabled>${esc(I.t('quiz.back'))}</button><button class="btn btn-primary" type="button" id="q-next" disabled>${esc(I.t('quiz.next'))}</button></div>
    </form>
  </div>
</section>

<section class="sec" id="faq" aria-labelledby="h-faq">
  <div class="wrap">
    ${sh(C, 11, H.faqKicker, T(C, H.faqTitle), '')}
    ${faq(C, H.faq)}
  </div>
</section>`;
  const lds = [
    { '@context':'https://schema.org', '@type':'Organization', '@id':C.SITE.origin + '/#org', name:'ERKAK', url:C.SITE.origin + '/', logo:C.SITE.origin + '/icon-512.png', description:H.orgDesc, foundingDate:String(C.SITE.founded),
      ...(C.SITE.social.length ? { sameAs:C.SITE.social } : {}),
      ...(C.SITE.contacts.email ? { email:C.SITE.contacts.email } : {}), contactPoint:[{ '@type':'ContactPoint', contactType:'customer service', ...(C.SITE.contacts.whatsapp ? { telephone:'+' + C.SITE.contacts.whatsapp } : {}), availableLanguage:C.langs.map(l => l.hreflang), ...(C.SITE.contacts.email ? { email:C.SITE.contacts.email } : {}) }] },
    { '@context':'https://schema.org', '@type':'WebSite', '@id':C.SITE.origin + '/#site', name:'ERKAK', url:C.SITE.origin + C.path('hub'), inLanguage:C.L.meta.htmlLang, publisher:ORG(C) },
    { '@context':'https://schema.org', '@type':'ItemList', name:H.top.title.replace(/\*/g, ''), itemListElement:C.items.map(p => ({ '@type':'ListItem', position:p.rank, url:C.SITE.origin + p.href, name:p.title.replace(/\*/g, '') })) },
    faqLd(H.faq)
  ];
  return page(C, { key:'hub', title:H.metaTitle, desc:H.metaDesc, body, lds, scripts:['catalog', 'quiz'] });
}

// ════ Направление ═════════════════════════════════════════════════════
export function direction(C, d){
  const I = C.I, list = C.items.filter(p => p.dir === d.id);
  const minP = Math.min(...list.map(p => p.usdEq));
  const dests = [...new Set(list.map(p => p.dest))].map(id => C.dest[id]).filter(x => x && x.page);
  const guides = C.guides.filter(g => g.dir === d.id);
  const others = C.dirs.filter(x => x.id !== d.id);
  const body = `
<section class="phero">
  <div class="wrap${hasPhoto('dir/' + d.id) ? ' has-ph' : ''}">${hasPhoto('dir/' + d.id) ? `<figure class="phero-ph">${photo('dir/' + d.id, { sizes:'(max-width:900px) 100vw, 560px', eager:true, max:1200, alt:d.name })}</figure>` : ''}
    <div class="phero-copy">
      ${crumbs(C, [[I.t('nav.dirs'), C.path('hub') + '#dirs'], [d.name, C.path('dir:' + d.id)]])}
      <h1 class="h1">${T(C, d.name)}</h1>
      <p class="lede">${T(C, d.intro)}</p>
      <dl class="facts"><div><dt>${esc(I.t('dir.programs'))}</dt><dd>${I.num(list.length)}</dd></div><div><dt>${esc(I.t('dir.from'))}</dt><dd>${I.money(minP, 'USD')}</dd></div><div><dt>${esc(I.t('dir.where'))}</dt><dd>${esc(listOf(C, dests.slice(0, 2).map(x => x.name)) || C.L.regions[list[0].reg])}</dd></div><div><dt>${esc(I.t('dir.status'))}</dt><dd>${esc(I.t(d.status === 'live' ? 'tag.live' : 'tag.soon'))}</dd></div></dl>
      <div class="btns">${btn(I.t('dir.see', { n:list.length, np:NP(C, list.length) }), '#list', 'btn-primary')}${btn(I.t('cta.pick'), C.path('hub') + '#pick', 'btn-ghost')}</div>
    </div>
  </div>
</section>
<section class="sec" id="list">
  <div class="wrap">
    ${sh(C, 1, I.t('dir.listKicker'), T(C, I.t('dir.listTitle')), d.who)}
    <div class="grid">${list.map(p => card(C, p)).join('')}</div>
  </div>
</section>
<section class="sec stone">
  <div class="wrap split">
    <div class="rv"><h2 class="h2">${T(C, I.t('dir.inclTitle'))}</h2><p class="lede">${T(C, I.t('dir.inclLede'))}</p></div>
    <div class="rv" style="--d:2">${ticks(C, d.incl)}${d.note ? `<p class="note" style="margin-block-start:30px">${T(C, d.note)}</p>` : ''}</div>
  </div>
</section>
${dests.length ? `<section class="sec"><div class="wrap">${sh(C, 2, I.t('dir.placesKicker'), T(C, I.t('dir.placesTitle')), '')}<div class="places">${dests.map(x => placeCard(C, x, list.filter(p => p.dest === x.id).length)).join('')}</div></div></section>` : ''}
${guides.length ? `<section class="sec stone"><div class="wrap">${sh(C, 3, I.t('guides.kicker'), T(C, I.t('dir.guidesTitle')), '')}<div class="gcards${guides.length > 1 ? ' strip' : ''}">${guides.map(g => gcard(C, g)).join('')}</div></div></section>` : ''}
<section class="sec soft"><div class="wrap">${sh(C, 4, I.t('dir.othersKicker'), T(C, I.t('dir.othersTitle')), '')}<div class="dirs">${others.slice(0, 7).map((x, i) => dirTile(C, x, C.dirs.indexOf(x))).join('')}</div></div></section>`;
  const lds = [crumbsLd(C, [[I.t('nav.dirs'), C.path('hub') + '#dirs'], [d.name, C.path('dir:' + d.id)]]),
    { '@context':'https://schema.org', '@type':'ItemList', name:d.name, itemListElement:list.map((p, i) => ({ '@type':'ListItem', position:i + 1, url:C.SITE.origin + p.href, name:p.title.replace(/\*/g, '') })) }];
  return page(C, { key:'dir:' + d.id, title:I.t('meta.dirTitle', { name:d.name, n:list.length, np:NP(C, list.length) }), desc:I.t('meta.dirDesc', { short:d.short, n:list.length, np:NP(C, list.length) }), body, lds, og:`/assets/og/${d.id}.jpg` });
}

// ════ Программа (предзапись) ══════════════════════════════════════════
export function program(C, p){
  const I = C.I, d = C.dir[p.dir], dest = C.dest[p.dest];
  const also = C.items.filter(x => x.dir !== p.dir && (x.dest === p.dest || x.reg === p.reg) && x.id !== p.id).sort((a, b) => (b.dest === p.dest) - (a.dest === p.dest) || b.hot - a.hot).slice(0, 3);
  const same = C.items.filter(x => x.dir === p.dir && x.id !== p.id).slice(0, 3);
  const cr = [[d.name, C.path('dir:' + d.id)], [p.title.replace(/\*/g, ''), p.href]];
  const body = `
<section class="phero">
  <div class="wrap${hasPhoto('dir/' + p.dir) ? ' has-ph' : ''}">${hasPhoto('dir/' + p.dir) ? `<figure class="phero-ph">${photo('dir/' + p.dir, { sizes:'(max-width:900px) 100vw, 560px', eager:true, max:1200, alt:C.dir[p.dir].name })}</figure>` : ''}
    <div class="phero-copy">
      ${crumbs(C, cr)}
      <h1 class="h1">${T(C, p.title)}</h1>
      <p class="lede">${T(C, p.short)}</p>
      <dl class="facts"><div><dt>${esc(I.t('prog.where'))}</dt><dd>${esc(p.where)}</dd></div><div><dt>${esc(I.t('prog.dur'))}</dt><dd>${esc(p.durLabel)}</dd></div><div><dt>${esc(I.t('prog.when'))}</dt><dd>${esc(I.monthsRange(p.months))}</dd></div><div><dt>${esc(I.t('prog.price'))}</dt><dd>${I.t('from')} ${I.money(p.price, p.cur)}</dd></div></dl>
    </div>
  </div>
</section>
<section class="sec sec-t">
  <div class="wrap detail">
    <div class="detail-main">
      <div class="block rv"><h2>${esc(I.t('prog.about'))}</h2><p>${T(C, p.about)}</p></div>
      ${p.plan && p.plan.length ? `<div class="block rv"><h2>${esc(I.t('prog.plan'))}</h2><ol class="timeline">${p.plan.map((x, i) => `<li><b>${esc(I.t('prog.stage', { n:i + 1 }))}</b><span>${T(C, x)}</span></li>`).join('')}</ol></div>` : ''}
      <div class="block rv"><h2>${esc(I.t('prog.incl'))}</h2>${ticks(C, d.incl)}<p class="small" style="margin-block-start:16px">${T(C, I.t('prog.inclNote'))}</p></div>
      <div class="block rv"><h2>${esc(I.t('prog.best'))}</h2>${monthsBar(C, p.months)}<p class="months-note">${T(C, p.tip || I.t('prog.bestNote'))}</p></div>
      <div class="block rv"><h2>${esc(I.t('prog.who'))}</h2><p>${T(C, d.who)}</p></div>
      <div class="block rv"><h2>${esc(I.t('prog.how'))}</h2>${stepsHtml(C, C.L.site.howShort)}</div>
      ${also.length ? `<div class="block rv"><h2>${esc(I.t('prog.combine'))}</h2><div class="rows light">${also.map(x => row(C, x)).join('')}</div></div>` : ''}
      <div class="block rv"><h2>${esc(I.t('prog.faq'))}</h2>${faq(C, C.L.hub.faq.slice(1, 5))}</div>
    </div>
    <aside class="book" id="book">
      <span class="stat">${esc(I.t('tag.soon'))}</span>
      ${price(C, p.price, p.cur, p.perLabel)}
      <dl><div><dt>${esc(I.t('prog.dur'))}</dt><dd>${esc(p.durLabel)}</dd></div><div><dt>${esc(I.t('prog.where'))}</dt><dd>${esc(p.where)}</dd></div><div><dt>${esc(I.t('prog.when'))}</dt><dd>${esc(I.monthsRange(p.months))}</dd></div>${fly(C, dest)}</dl>
      <p class="small">${T(C, I.t('prog.waitNote'))}</p>
      ${leadForm(C, { type:'waitlist', id:p.id, title:p.title.replace(/\*/g, ''), submit:I.t('prog.waitCta') })}
      <button class="btn btn-ghost btn-block" type="button" data-plan="${p.id}" aria-pressed="false">${icon('plus')}<span>${esc(I.t('plan.add'))}</span></button>
    </aside>
  </div>
</section>
${same.length ? `<section class="sec stone"><div class="wrap">${sh(C, 1, d.name, T(C, I.t('prog.more')), '')}<div class="grid rel">${same.map(x => card(C, x)).join('')}</div></div></section>` : ''}`;
  const lds = [crumbsLd(C, cr), tripLd(C, p, p.plan, 'PreOrder', p.dir)];
  return page(C, { key:'prog:' + p.id, title:tidy(I.t('meta.progTitle', { title:p.title.replace(/\*/g, ''), where:whereFor(p), price:I.money(p.price, p.cur) })), desc:I.t('meta.progDesc', { short:p.short.replace(/\*/g, ''), dur:p.durLabel, price:I.money(p.price, p.cur) }), body, lds, og:`/assets/og/${p.dir}.jpg`, mbar:[I.t('prog.waitCta'), '#book'] });
}

// ════ Раздел рыбалки ══════════════════════════════════════════════════
export function fishing(C){
  const I = C.I, F = C.L.fishing, d = C.dir.fishing, tours = C.tours;
  const nowM = new Date().getMonth();
  const segTabs = F.segments.map((s, i) => `<button type="button" role="tab" id="tab-${s.id}" aria-controls="seg-${s.id}" aria-selected="${i === 0}" tabindex="${i ? -1 : 0}">${esc(s.label)}</button>`).join('');
  const segPanels = F.segments.map((s, i) => `<div class="seg" role="tabpanel" id="seg-${s.id}" aria-labelledby="tab-${s.id}"${i ? ' hidden' : ''}>
    <div><h3>${T(C, s.title)}</h3><blockquote>${T(C, s.quote)}</blockquote><ul>${s.points.map(x => `<li>${T(C, x)}</li>`).join('')}</ul></div>
    <div><div class="rows">${s.picks.map(id => row(C, C.item[id])).join('')}</div><div class="btns" style="margin-block-start:30px">${btn(I.t('fishing.segCta'), '#pick', 'btn-primary', `data-seg="${s.id}"`)}</div></div></div>`).join('');
  const cal = `<table><thead><tr><th></th>${I.months.map((m, i) => `<th scope="col" class="${i === nowM ? 'now' : ''}" title="${esc(I.monthsLong[i])}"><span class="ml">${esc(m)}</span><span class="ms" aria-hidden="true">${i + 1}</span></th>`).join('')}</tr></thead><tbody>
    ${C.SEASON.map(([k, v]) => `<tr><th scope="row">${esc(F.season[k][0])}<small>${esc(F.season[k][1])}</small></th>${v.map((x, i) => `<td class="l${x}${i === nowM ? ' now' : ''}" title="${esc(F.season[k][0])} · ${esc(I.monthsLong[i])}: ${esc(F.levels[x])}"><i></i></td>`).join('')}</tr>`).join('')}
    <tr><th scope="row">${esc(F.sea[0])}<small>${esc(F.sea[1])}</small></th>${C.SEA_STATE.map((x, i) => `<td class="l${x}${i === nowM ? ' now' : ''}" title="${esc(I.monthsLong[i])}: ${esc(F.levels[x])}"><i></i></td>`).join('')}</tr></tbody></table>`;
  const q = F.quiz;
  const optsOf = (name, arr) => arr.map(([v, n, s], i) => opt(name, v, n, s, i + 1)).join('');
  const okSpots = C.spots.filter(x => x.ok).length;
  const body = `
<section class="hero hero-fish">
  <div class="wrap">
    ${crumbs(C, [[d.name, C.path('dir:fishing')]])}
    <div class="hero-media">
    ${photo('fishing-hero', { sizes:'(max-width:1240px) 100vw, 1200px', eager:true, alt:C.dir.fishing.name })}
    <div class="hero-copy">
      <h1 class="display">${T(C, F.title)}</h1>
      <p class="lede">${T(C, F.lede)}</p>
      <div class="btns">${btn(I.t('cta.pickTour'), '#pick', 'btn-light btn-lg')}${C.messengers[0] ? btn(C.messengers[0].label, C.messengers[0].href, 'btn-glass btn-lg', 'target="_blank" rel="noopener"') : ''}</div>
      <p class="hero-note" id="live"><span>${esc(F.chip)}</span></p>
    </div>
    </div>
    <dl class="proof">${F.proof.map(([b, x]) => `<div><dd>${esc(b.replace('{spots}', I.num(okSpots)))}</dd><dt>${esc(x.replace('{spot}', I.plural(okSpots, C.L.nouns.spot)))}</dt></div>`).join('')}</dl>
  </div>
</section>
<nav class="subnav" aria-label="${esc(d.name)}"><div class="wrap">${F.subnav.map(([n, h]) => `<a href="#${h}">${esc(n)}</a>`).join('')}</div></nav>

<section class="sec" aria-labelledby="h-pain"><div class="wrap">
  ${sh(C, 1, F.pains.kicker, T(C, F.pains.title), '')}
  <div class="pains">${F.pains.items.slice(0, 4).map(([h, p, f], i) => `<article class="pain rv" style="--d:${i % 3}"><h3>${T(C, h)}</h3><p>${T(C, p)}</p><p class="fix">${T(C, f)}</p></article>`).join('')}</div>
</div></section>

<section class="sec soft" id="who" aria-labelledby="h-who"><div class="wrap">
  ${sh(C, 2, F.who.kicker, T(C, F.who.title), '')}
  <div class="seg-tabs" role="tablist" aria-label="${esc(F.who.kicker)}">${segTabs}</div>
  ${segPanels}
</div></section>

<section class="sec" id="tours" aria-labelledby="h-tours"><div class="wrap">
  ${sh(C, 3, F.toursBlock.kicker, T(C, F.toursBlock.title), F.toursBlock.lede)}
  <div class="tabs" role="group" aria-label="${esc(F.toursBlock.kicker)}">${F.toursBlock.filters.map(([v, n], i) => `<button type="button" aria-pressed="${i === 0}" data-f="${v}">${esc(n)}</button>`).join('')}</div>
  <div class="grid" id="tours-grid">${tours.map((t, i) => card(C, t, { ph:true, wide:i === tours.length - 1 && i % 6 === 0 })).join('')}</div>
</div></section>

<section class="sec" id="concierge" aria-labelledby="h-cg"><div class="wrap">
  ${sh(C, 5, F.concierge.kicker, T(C, F.concierge.title), F.concierge.lede)}
  <div class="cgrid">${F.concierge.items.slice(0, 4).map(([ic, h, p], i) => `<div class="citem rv" style="--d:${i % 4}">${icon(ic)}<strong>${T(C, h)}</strong><span>${T(C, p)}</span></div>`).join('')}</div>
  <div class="split sigweek">
    <div class="rv"><h3 class="h3">${T(C, F.concierge.sigTitle)}</h3>${ticks(C, F.concierge.sigPoints)}</div>
    <div class="rv" style="--d:2;display:grid;gap:22px;align-content:start">${price(C, C.item['signature-week'].price, 'THB', C.item['signature-week'].perLabel)}<p class="small">${T(C, F.concierge.fee)}</p><div class="btns">${btn(F.concierge.sigCta, C.item['signature-week'].href, 'btn-primary')}${btn(I.t('cta.ask'), '#pick', 'btn-ghost', 'data-seg="vip"')}</div></div>
  </div>
</div></section>

<section class="sec soft" id="map" aria-labelledby="h-map"><div class="wrap">
  ${sh(C, 6, F.map.kicker, T(C, F.map.title), F.map.lede)}
  <div class="map-wrap">
    <div class="fm-view fm-static rv">${mapSvg(C, { spots:C.spots.filter(x => ['phuket', 'khaolak', 'krabi'].includes(x.reg)), bounds:[97.4, 7.15, 99.0, 9.2], ratio:.8, href:x => C.path('fishmap') + '#s-' + x.id, aria:C.L.map.aria })}<span class="fm-credit">${esc(C.L.map.credit)}</span></div>
    <div class="fm-links"><p class="lede">${T(C, C.L.map.lead.replace('{n}', I.count(okSpots, C.L.nouns.spot)))}</p>
      <div class="reg-links">${Object.keys(C.AREAS).map(id => `<a href="${C.path('fishmap')}#reg-${id}"><strong>${esc(C.L.map.areas[id][0])}</strong><span>${esc(I.count(C.spots.filter(x => x.reg === id && x.ok).length, C.L.nouns.spot))}</span></a>`).join('')}</div>
      <div class="btns">${btn(C.L.map.open, C.path('fishmap'), 'btn-primary')}${btn(C.L.prices.crumb, C.path('fishprices'), 'btn-ghost')}</div></div>
  </div>
</div></section>

<section class="sec" id="season" aria-labelledby="h-season"><div class="wrap">
  ${sh(C, 7, F.cal.kicker, T(C, F.cal.title), F.cal.lede)}
  <div class="cal rv">${cal}</div>
  <div class="cal-key">${F.levels.map((n, i) => `<span><i style="background:${['var(--l0)', 'var(--l1)', 'var(--l2)', 'var(--l3)'][i]}"></i>${esc(n)}</span>`).join('')}</div>
  <div class="grid two cal-notes">${F.cal.notes.map(([h, p]) => `<div class="rv"><h3 class="h3" style="margin-block-end:10px">${T(C, h)}</h3><p style="color:var(--ink-2)">${T(C, p)}</p></div>`).join('')}</div>
</div></section>

<section class="sec soft"><div class="wrap">
  <div>${sh(C, 9, F.guar.kicker, T(C, F.guar.title), '')}
  <div class="steps">${F.guar.items.map(([b, h, p], i) => `<div class="step rv" style="--d:${i}"><b class="big">${esc(b)}</b><h3>${T(C, h)}</h3><p>${T(C, p)}</p></div>`).join('')}</div>
  ${paysHtml(C)}</div>
</div></section>

<section class="sec" id="pick" aria-labelledby="h-pick"><div class="wrap">
  ${sh(C, 10, q.kicker, T(C, q.title), q.lede, 'center')}
  <form class="quiz" id="quiz" data-type="quiz" novalidate>
    <div class="q-top"><span id="q-num">1 / 6</span><div class="q-track"><i id="q-bar"></i></div></div>
    <div class="q-step" data-step="who"><h3>${esc(q.q1)}</h3><p class="hint">${esc(q.h1)}</p><div class="opts">${optsOf('who', q.who)}</div></div>
    <div class="q-step" data-step="exp" hidden><h3>${esc(q.q2)}</h3><p class="hint">${esc(q.h2)}</p><div class="opts">${optsOf('exp', q.exp)}</div></div>
    <div class="q-step" data-step="goal" hidden><h3>${esc(q.q3)}</h3><p class="hint">${esc(q.h3)}</p><div class="opts">${optsOf('goal', q.goal)}</div></div>
    <div class="q-step" data-step="where" hidden><h3>${esc(q.q4)}</h3><p class="hint">${esc(q.h4)}</p><div class="opts">${optsOf('where', q.where)}</div></div>
    <div class="q-step" data-step="budget" hidden><h3>${esc(q.q5)}</h3><p class="hint">${esc(q.h5)}</p><div class="opts">${optsOf('budget', q.budget)}</div></div>
    <div class="q-step" data-step="contact" hidden>
      <p class="kicker">${esc(q.result)}</p><div class="picks" id="q-picks"></div>
      <h3 class="q-last">${esc(q.q6)}</h3>
      <div class="fields">
        <div class="field"><label for="q-name">${esc(I.t('form.name'))}</label><input id="q-name" name="name" autocomplete="given-name" placeholder="${esc(I.t('form.namePh'))}"></div>
        <div class="field"><label for="q-contact">${esc(I.t('form.contact'))}</label><input id="q-contact" name="contact" autocomplete="tel" placeholder="${esc(I.t('form.contactPh'))}"></div>
        <div class="field" style="grid-column:1/-1"><label for="q-date">${esc(I.t('form.date'))}</label><input id="q-date" name="date" autocomplete="off" placeholder="${esc(I.t('form.datePh'))}"></div>
      </div>
      <input class="hp" name="company" tabindex="-1" autocomplete="off" aria-hidden="true">
      <p class="small" style="margin-block-start:22px">${inline(I.t('form.consent', { privacy:C.path('privacy') }))}</p>
    </div>
    <div class="q-done" id="q-done" hidden></div>
    <div class="q-nav"><button class="btn btn-ghost" type="button" id="q-back" disabled>${esc(I.t('quiz.back'))}</button><button class="btn btn-primary" type="button" id="q-next" disabled>${esc(I.t('quiz.next'))}</button></div>
  </form>
</div></section>

<section class="sec" id="faq" aria-labelledby="h-faq"><div class="wrap">
  ${sh(C, 11, I.t('faq.kicker'), T(C, F.faqTitle), '')}
  ${faq(C, F.faq)}
</div></section>`;
  const lds = [crumbsLd(C, [[d.name, C.path('dir:fishing')]]),
    { '@context':'https://schema.org', '@type':'ItemList', name:d.name, itemListElement:tours.map((t, i) => ({ '@type':'ListItem', position:i + 1, url:C.SITE.origin + t.href, name:t.title })) }, faqLd(F.faq)];
  return page(C, { key:'dir:fishing', title:F.metaTitle, desc:C.boatText(F.metaDesc), body, lds, og:'/assets/og/fishing.jpg', nav:'fish', scripts:['fishing', 'quiz'] });
}

// ════ Тур рыбалки ═════════════════════════════════════════════════════
// Ссылки на карту, цены и правила: эти страницы лучше всего находят в поиске, и на них нужно вести с каждого тура
const moreFish = (C, spot) => `<div class="reg-links three" style="margin-block-start:22px">${[[C.L.map.nav.map, C.path('fishmap') + (spot ? '#s-' + spot.id : '')], ...fishNav(C).slice(1, 3)].map(([n, h]) => `<a href="${h}"><strong>${esc(n)}</strong></a>`).join('')}</div>`;

export function tour(C, t){
  const I = C.I, F = C.L.fishing, d = C.dir.fishing, spot = t.spot ? C.spot[t.spot] : null;
  const related = C.tours.filter(x => x.id !== t.id && (x.cat === t.cat || Math.abs(x.tier - t.tier) <= 1)).slice(0, 3);
  const cr = [[d.name, C.path('dir:fishing')], [t.title, t.href]], own = hasPhoto('tour/' + t.id), ph = t.photo;
  const body = `
<section class="phero">
  <div class="wrap${hasPhoto(ph) ? ' has-ph' : ''}">${hasPhoto(ph) ? `<figure class="phero-ph">${photo(ph, { sizes:'(max-width:900px) 100vw, 560px', eager:true, max:1200, alt:`${t.title}, ${t.where}` })}</figure>` : ''}
    <div class="phero-copy">
      ${crumbs(C, cr)}
      <h1 class="h1">${T(C, t.title)}</h1>
      <p class="lede">${T(C, t.short)}</p>
      <dl class="facts five"><div><dt>${esc(I.t('prog.price'))}</dt><dd>${I.t('from')} ${I.money(t.price, 'THB')} <small>${esc(t.perLabel)}</small></dd></div><div><dt>${esc(I.t('prog.where'))}</dt><dd>${esc(t.where)}</dd></div><div><dt>${esc(I.t('prog.dur'))}</dt><dd>${esc(t.durLabel)}</dd></div><div><dt>${esc(I.t('tour.group'))}</dt><dd>${esc(t.groupLabel)}</dd></div><div><dt>${esc(I.t('tour.format'))}</dt><dd>${esc(t.kind)}</dd></div></dl>
    </div>
  </div>
</section>
<section class="sec sec-t">
  <div class="wrap detail">
    <div class="detail-main">
      <div class="block rv"><h2>${esc(I.t('tour.why'))}</h2><p>${T(C, t.pitch)}</p></div>
      <div class="block rv"><h2>${esc(I.t('tour.species'))}</h2>${ticks(C, t.species, 'chips')}<h3 class="sub">${esc(I.t('prog.best'))}</h3>${monthsBar(C, t.months)}</div>
      <div class="block rv"><h2>${esc(I.t('tour.day'))}</h2><ol class="timeline">${t.day.map(([h, x]) => `<li><b>${esc(h)}</b><span>${T(C, x)}</span></li>`).join('')}</ol></div>
      <div class="block rv"><h2>${esc(I.t('tour.incl'))}</h2>${ticks(C, t.incl)}<h3 class="sub">${esc(I.t('tour.excl'))}</h3>${ticks(C, t.excl, 'muted')}</div>
      ${spot ? `<div class="block rv"><h2>${esc(I.t('tour.where'))}</h2><p><strong>${esc(spot.name)}</strong> · ${esc(spot.run)}</p><p style="margin-block-start:8px">${T(C, spot.note)}</p>${t.ask ? '' : `<p class="note" style="margin-block-start:22px">${T(C, F.legalNote)}</p>`}${moreFish(C, spot)}</div>` : ''}
      <div class="block rv"><h2>${esc(I.t('tour.upsell'))}</h2><div class="upsell">${t.upsell.map(([a, b]) => `<div><strong>${T(C, a)}</strong><span>${T(C, b)}</span></div>`).join('')}</div></div>
      <div class="block rv"><h2>${esc(I.t('prog.faq'))}</h2>${faq(C, t.faq ? [...t.faq, ...F.faq.slice(1, 3)] : F.faq.slice(0, 4))}</div>
    </div>
    <aside class="book" id="book">
      <span class="stat">${esc(t.ask ? C.L.map.status.cond : I.t('tag.live'))}</span>
      ${price(C, t.price, 'THB', t.perLabel)}
      <dl><div><dt>${esc(I.t('prog.dur'))}</dt><dd>${esc(t.durLabel)}</dd></div><div><dt>${esc(I.t('tour.group'))}</dt><dd>${esc(t.groupLabel)}</dd></div><div><dt>${esc(I.t('tour.deposit'))}</dt><dd>${Math.round(C.SITE.payments.deposit * 100)}%</dd></div><div><dt>${esc(I.t('tour.cancel'))}</dt><dd>${esc(I.t('tour.cancelVal'))}</dd></div></dl>
      ${leadForm(C, { type:'tour', id:t.id, title:t.title, submit:I.t('tour.cta'), pay:C.SITE.payments.stripe && t.per !== 'group' && !t.ask })}
      <button class="btn btn-ghost btn-block" type="button" data-plan="${t.id}" aria-pressed="false">${icon('plus')}<span>${esc(I.t('plan.add'))}</span></button>
    </aside>
  </div>
</section>
<section class="sec stone"><div class="wrap">${sh(C, 1, I.t('tour.relKicker'), T(C, I.t('tour.relTitle')), '')}<div class="grid rel">${related.map(x => card(C, x, { ph:true })).join('')}</div></div></section>`;
  const lds = [crumbsLd(C, cr), tripLd(C, t, t.day.map(x => x[1]), t.ask ? 'LimitedAvailability' : 'InStock', own ? 'tour-' + t.id : 'fishing'), ...(t.faq ? [faqLd(t.faq)] : [])];
  return page(C, { key:'tour:' + t.id, title:tidy(I.t('meta.tourTitle', { title:t.title, where:whereFor(t), price:I.money(t.price, 'THB') })), desc:I.t('meta.tourDesc', { short:t.short, dur:t.durLabel, group:t.groupLabel, price:I.money(t.price, 'THB') }), body, lds, og:`/assets/og/${own ? 'tour-' + t.id : 'fishing'}.jpg`, nav:'fish', mbar:[`${I.t('tour.cta')} · ${I.t('from')} ${I.money(t.price, 'THB')}`, '#book'] });
}

// ════ Места ═══════════════════════════════════════════════════════════
export function dests(C){
  const I = C.I, P = C.L.places;
  const list = C.dests.filter(d => d.page);
  const body = `
<section class="phero"><div class="wrap single"><div class="phero-copy">
  ${crumbs(C, [[I.t('nav.places'), C.path('dests')]])}<h1 class="h1">${T(C, P.title)}</h1><p class="lede">${T(C, P.lede)}</p>
</div></div></section>
<section class="sec"><div class="wrap">
  <div class="gcards">${list.map((d, i) => `<a class="gcard rv${hasPhoto('dest/' + d.id) ? ' has-ph' : ''}" href="${C.path('dest:' + d.id)}">${hasPhoto('dest/' + d.id) ? `<span class="gcard-ph">${photo('dest/' + d.id, { sizes:'(max-width:640px) 100vw, (max-width:1000px) 50vw, 380px', max:1200 })}</span>` : ''}<div class="card-top"><span class="card-k">${esc(I.count(d.count, C.L.nouns.program))}</span></div><h2 class="gcard-h">${T(C, d.title)}</h2><p class="card-s">${T(C, firstSentence(d.intro))}</p></a>`).join('')}</div>
</div></section>`;
  return page(C, { key:'dests', title:P.metaTitle, desc:P.metaDesc, body, lds:[crumbsLd(C, [[I.t('nav.places'), C.path('dests')]])] });
}

export function dest(C, d){
  const I = C.I, list = C.items.filter(p => p.dest === d.id);
  const dirs = [...new Set(list.map(p => p.dir))].map(id => C.dir[id]);
  const guides = C.guides.filter(g => g.related.some(id => list.find(p => p.id === id)));
  const cr = [[I.t('nav.places'), C.path('dests')], [d.name, C.path('dest:' + d.id)]];
  const body = `
<section class="phero"><div class="wrap${hasPhoto('dest/' + d.id) ? ' has-ph' : ''}">${hasPhoto('dest/' + d.id) ? `<figure class="phero-ph">${photo('dest/' + d.id, { sizes:'(max-width:900px) 100vw, 560px', eager:true, max:1200, alt:d.name })}</figure>` : ''}
  <div class="phero-copy">${crumbs(C, cr)}<h1 class="h1">${T(C, d.title)}</h1><p class="lede">${T(C, d.intro)}</p>
    <dl class="facts"><div><dt>${esc(I.t('dest.programs'))}</dt><dd>${I.num(list.length)}</dd></div><div><dt>${esc(I.t('dest.dirs'))}</dt><dd>${I.num(dirs.length)}</dd></div><div><dt>${esc(I.t('dest.from'))}</dt><dd>${I.money(Math.min(...list.map(p => p.usdEq)), 'USD')}</dd></div><div><dt>${esc(I.t('dest.live'))}</dt><dd>${I.num(list.filter(p => p.live).length)}</dd></div></dl></div>
</div></section>
<section class="sec stone"><div class="wrap split">
  <div class="rv"><h2 class="h3">${esc(I.t('dest.season'))}</h2><p style="color:var(--ink-2)">${T(C, d.season)}</p>${dlist(C, d.months)}</div>
  <div class="rv" style="--d:2"><h2 class="h3">${esc(I.t('dest.access'))}</h2><p style="color:var(--ink-2)">${T(C, d.access)}</p>${dlist(C, d.route)}</div>
</div></section>
<section class="sec"><div class="wrap">
  ${sh(C, 1, I.t('dest.listKicker'), T(C, I.t('dest.listTitle', { name:d.name })), '')}
  <div class="tabs" role="group" aria-label="${esc(I.t('nav.dirs'))}"><button type="button" aria-pressed="true" data-d="">${esc(C.L.hub.top.all)}</button>${dirs.map(x => `<button type="button" aria-pressed="false" data-d="${x.id}">${esc(x.name)}</button>`).join('')}</div>
  <div class="grid" id="catalog">${list.map(p => card(C, p)).join('')}</div>
  <div class="more"><button class="btn btn-ghost" type="button" id="more">${esc(C.L.hub.top.more)}</button></div>
</div></section>
${guides.length ? `<section class="sec stone"><div class="wrap">${sh(C, 2, I.t('guides.kicker'), T(C, I.t('dir.guidesTitle')), '')}<div class="gcards${guides.length > 1 ? ' strip' : ''}">${guides.slice(0, 3).map(g => gcard(C, g)).join('')}</div></div></section>` : ''}
${d.why ? `<section class="sec"><div class="wrap split">
  <div class="rv"><h2 class="h3">${esc(I.t('dest.why', { name:d.name }))}</h2><p style="color:var(--ink-2)">${T(C, d.why)}</p></div>
  <div class="rv" style="--d:2"><h2 class="h3">${esc(I.t('dest.days'))}</h2><p style="color:var(--ink-2)">${T(C, d.days)}</p></div>
</div></section>` : ''}
${d.faq && d.faq.length ? `<section class="sec stone" id="faq"><div class="wrap">${sh(C, 3, '', esc(I.t('dest.faqTitle', { name:d.name })), '')}${faq(C, d.faq)}</div></section>` : ''}`;
  const lds = [crumbsLd(C, cr), { '@context':'https://schema.org', '@type':'TouristDestination', name:d.name, description:d.intro.replace(/\*/g, ''), url:C.SITE.origin + C.path('dest:' + d.id), includesAttraction:list.slice(0, 20).map(p => ({ '@type':'TouristTrip', name:p.title.replace(/\*/g, ''), url:C.SITE.origin + p.href })) }];
  if (d.faq && d.faq.length) lds.push(faqLd(d.faq));
  return page(C, { key:'dest:' + d.id, title:I.t('meta.destTitle', { title:d.title.replace(/\*/g, ''), n:list.length, np:NP(C, list.length) }), desc:d.metaDesc || I.t('meta.destDesc', { name:d.name, n:list.length, np:NP(C, list.length) }), body, lds, scripts:['catalog'] });
}

// ════ Гайды ═══════════════════════════════════════════════════════════
export function guides(C){
  const I = C.I, G = C.L.guidesPage;
  const body = `
<section class="phero"><div class="wrap single"><div class="phero-copy">
  ${crumbs(C, [[I.t('nav.guides'), C.path('guides')]])}<h1 class="h1">${T(C, G.title)}</h1><p class="lede">${T(C, G.lede)}</p>
</div></div></section>
<section class="sec"><div class="wrap"><div class="gcards list">${C.guides.map(g => gcard(C, g, { h:'h2', list:true })).join('')}</div></div></section>`;
  return page(C, { key:'guides', title:G.metaTitle, desc:G.metaDesc, body, lds:[crumbsLd(C, [[I.t('nav.guides'), C.path('guides')]])] });
}

function block(C, b){
  const [type, v] = b;
  if (type === 'h2') return `<h2 id="${idOf(v)}">${T(C, v)}</h2>`;
  if (type === 'h3') return `<h3>${T(C, v)}</h3>`;
  if (type === 'p') return `<p>${T(C, v)}</p>`;
  if (type === 'ul') return `<ul>${v.map(x => `<li><span>${T(C, x)}</span></li>`).join('')}</ul>`;
  if (type === 'quote') return `<blockquote>${T(C, v)}</blockquote>`;
  if (type === 'callout') return `<div class="callout">${T(C, v)}</div>`;
  if (type === 'table') return `<div class="tbl${v.head.length < 4 ? ' t3' : ''}"><table><thead><tr>${v.head.map(h => `<th scope="col">${T(C, h)}</th>`).join('')}</tr></thead><tbody>${v.rows.map(r => `<tr>${r.map(c => `<td>${T(C, c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  return '';
}

export function guide(C, g){
  const I = C.I, G = C.L.guides[g.id], ph = g.ph || (g.dir ? 'dir/' + g.dir : '');
  const cr = [[I.t('nav.guides'), C.path('guides')], [G.title.replace(/\*/g, ''), C.path('guide:' + g.id)]];
  const h2s = G.blocks.filter(b => b[0] === 'h2').map(b => b[1]);
  const rel = g.related.map(id => C.item[id]).filter(Boolean);
  const upd = new Intl.DateTimeFormat(C.I.locale, { day:'numeric', month:'long', year:'numeric' }).format(new Date(g.updated));
  const body = `
<section class="phero"><div class="wrap${hasPhoto(ph) ? ' has-ph' : ''}">${hasPhoto(ph) ? `<figure class="phero-ph">${photo(ph, { sizes:'(max-width:900px) 100vw, 560px', eager:true, max:1200, alt:g.dir ? C.dir[g.dir].name : '' })}</figure>` : ''}
  <div class="phero-copy">${crumbs(C, cr)}<h1 class="h1">${T(C, G.title)}</h1><p class="lede">${T(C, G.desc)}</p>
    <p class="byline"><span>${esc(I.t('guides.by'))}</span><span>${esc(I.t('guides.updated'))} ${esc(upd)}</span><span>${esc(G.read)}</span></p></div>
</div></section>
<section class="sec sec-t"><div class="wrap article">
  <nav class="toc" aria-label="${esc(I.t('guides.toc'))}"><p>${esc(I.t('guides.toc'))}</p>${h2s.map(h => `<a href="#${idOf(h)}">${T(C, h)}</a>`).join('')}</nav>
  <article class="prose">${G.blocks.map(b => block(C, b)).join('')}
    ${G.faq && G.faq.length ? `<h2 id="faq">${esc(I.t('prog.faq'))}</h2>${faq(C, G.faq)}` : ''}
    ${g.sources && g.sources.length ? `<h2 id="sources">${esc(I.t('guides.sources'))}</h2><ul>${g.sources.map(([n, u]) => `<li><span><a href="${esc(u)}" target="_blank" rel="noopener" lang="en">${esc(n)}</a></span></li>`).join('')}</ul>` : ''}
    ${g.dir === 'fishing' ? moreFish(C) : ''}
    <p class="small" style="margin-block-start:40px">${T(C, I.t('guides.disclaimer'))}</p>
  </article>
</div></section>
${rel.length ? `<section class="sec stone"><div class="wrap">${sh(C, 1, I.t('guides.relKicker'), T(C, I.t('guides.relTitle')), '')}<div class="grid rel">${rel.map(p => card(C, p, { ph:g.dir === 'fishing' })).join('')}</div></div></section>` : ''}`;
  const lds = [crumbsLd(C, cr), { '@context':'https://schema.org', '@type':'Article', headline:G.title.replace(/\*/g, ''), description:G.desc.replace(/\*/g, ''), inLanguage:C.L.meta.htmlLang, datePublished:g.updated, dateModified:g.updated, author:{ '@type':'Organization', name:'ERKAK', url:C.SITE.origin + '/' }, publisher:ORG(C), mainEntityOfPage:C.SITE.origin + C.path('guide:' + g.id), image:C.SITE.origin + `/assets/og/${g.dir || 'erkak'}.jpg`, ...(g.sources && g.sources.length ? { citation:g.sources.map(([name, url]) => ({ '@type':'WebPage', name, url })) } : {}) }];
  if (G.faq && G.faq.length) lds.push(faqLd(G.faq));
  return page(C, { key:'guide:' + g.id, title:G.metaTitle || `${G.title.replace(/\*/g, '')} | ERKAK`, desc:G.desc.replace(/\*/g, ''), body, lds, og:`/assets/og/${g.dir || 'erkak'}.jpg`, ...(g.dir === 'fishing' && { nav:'fish' }) });
}

// ════ О нас (и визы) ══════════════════════════════════════════════════
export function about(C){
  const I = C.I, A = C.L.about;
  const cr = [[I.t('nav.about'), C.path('about')]];
  const body = `
<section class="phero"><div class="wrap has-ph"><figure class="phero-ph">${photo('dir/adventure', { sizes:'(max-width:900px) 100vw, 560px', eager:true, max:1200, alt:C.dir.adventure.name })}</figure><div class="phero-copy">
  ${crumbs(C, cr)}<h1 class="h1">${T(C, A.title)}</h1><p class="lede">${T(C, A.lede)}</p>
</div></div></section>
<section class="sec"><div class="wrap manifest"><div class="rv"><blockquote>${T(C, A.story.quote)}</blockquote></div><aside class="rv" style="--d:2">${A.story.text.map(p => `<p>${T(C, p)}</p>`).join('')}</aside></div></section>
<section class="sec stone"><div class="wrap">${sh(C, 2, A.principles.kicker, T(C, A.principles.title), '')}${stepsHtml(C, A.principles.items)}</div></section>
<section class="sec soft" id="visa"><div class="wrap split">
  <div class="rv"><h2 class="h2">${T(C, A.visa.title)}</h2><p class="lede">${T(C, A.visa.lede)}</p><div class="btns">${btn(A.visa.cta, C.path('guide:thailand-visa'), 'btn-primary')}</div></div>
  <div class="rv" style="--d:2"><div class="rows">${A.visa.points.map(([h, p]) => `<div class="row" style="grid-template-columns:1fr"><div><strong>${T(C, h)}</strong><span>${T(C, p)}</span></div></div>`).join('')}</div><p class="small" style="margin-block-start:18px">${T(C, A.visa.note)}</p></div>
</div></section>
<section class="sec"><div class="wrap">${sh(C, 3, A.contact.kicker, T(C, A.contact.title), A.contact.lede)}
  <div class="rows light two">${C.messengers.map(m => `<a class="row" href="${m.href}" target="_blank" rel="noopener"><span class="itile sm">${icon(m.icon)}</span><div><strong>${esc(m.label)}</strong><span>${esc(m.sub)}</span></div><span>${icon('arrow-up')}</span></a>`).join('')}${C.SITE.contacts.email ? `<a class="row" href="mailto:${C.SITE.contacts.email}"><span class="itile sm">${icon('mail')}</span><div><strong>${esc(C.SITE.contacts.email)}</strong><span>${esc(A.contact.emailSub)}</span></div><span>${icon('arrow-up')}</span></a>` : ''}</div>
</div></section>`;
  return page(C, { key:'about', title:A.metaTitle, desc:A.metaDesc, body, lds:[crumbsLd(C, cr), { '@context':'https://schema.org', '@type':'AboutPage', name:A.metaTitle, about:ORG(C), inLanguage:C.L.meta.htmlLang }] });
}

export function legal(C, which){
  const I = C.I, X = C.L.legal[which];
  const cr = [[X.title, C.path(which)]];
  const body = `
<section class="phero"><div class="wrap single"><div class="phero-copy">${crumbs(C, cr)}<h1 class="h1">${T(C, X.title)}</h1><p class="lede">${T(C, X.lede)}</p></div></div></section>
<section class="sec sec-t"><div class="legal-t wrap">${X.draft ? `<p class="note">${T(C, X.draft)}</p>` : ''}${X.sections.map(([h, ...ps]) => `<h2>${T(C, h)}</h2>${ps.map(p => `<p>${T(C, p)}</p>`).join('')}`).join('')}<p class="small">${esc(I.t('legal.updated'))} ${esc(new Intl.DateTimeFormat(I.locale, { day:'numeric', month:'long', year:'numeric' }).format(new Date('2026-09-28')))}</p></div></section>`;
  return page(C, { key:which, title:`${X.title} | ERKAK`, desc:X.lede, body, lds:[crumbsLd(C, cr)] });
}

// ════ Оплата прошла (из Stripe Checkout) — служебная, не индексируется ══
export function payDone(C){
  const I = C.I, m = C.messengers[0];
  const body = `
<section class="phero"><div class="wrap single"><div class="phero-copy">
  <h1 class="h1">${esc(I.t('pay.doneTitle'))}</h1><p class="lede">${esc(I.t('pay.doneText'))}</p>
  <div class="btns">${m ? btn(m.label, m.href, 'btn-primary', 'target="_blank" rel="noopener"') : ''}${btn(I.t('pay.doneBack'), C.path('dir:fishing'), 'btn-ghost')}</div>
</div></div></section>`;
  return page(C, { key:'paydone', title:I.t('pay.doneTitle') + ' | ERKAK', desc:I.t('pay.doneText'), body, noindex:true, nav:'fish' });
}

// ════ Где можно рыбачить в Таиланде: карта, фильтры и карточки мест ═══
const KINDS = ['sea', 'park', 'fresh', 'shore', 'no'];
// Карточка места. Она же показывается поверх карты по нажатию на точку (src/js/map.js берёт её содержимое)
export function spotRow(C, s){
  const I = C.I, X = C.L.map, t = s.tour && C.item[s.tour];
  const facts = s.ok ? [[X.fish, s.fishText], [X.season, I.monthsRange(s.m)], [X.run, s.run], [X.how, s.how], [X.price, s.priceText]].filter(f => f[1]) : [];
  const links = [t && `<a class="link" href="${t.href}">${esc(t.title.replace(/\*/g, ''))} ${C.I.dir === 'rtl' ? '←' : '→'}</a>`, s.exact && `<a class="link" href="https://www.google.com/maps/search/?api=1&amp;query=${s.lat},${s.lon}" target="_blank" rel="noopener nofollow">Google Maps</a>`].filter(Boolean);
  return `<article class="spot-row" id="s-${s.id}" data-k="${s.ok ? s.kind : 'no'}" data-f="${(s.fish || []).join(' ')}" data-m="${(s.m && s.m.length ? s.m : [1,2,3,4,5,6,7,8,9,10,11,12]).join(' ')}"><span class="status ${s.ok === 1 ? 'ok' : s.ok ? 'cond' : 'no'}">${esc(X.status[s.ok === 1 ? 'ok' : s.ok ? 'cond' : 'no'])}${s.ok ? ' · ' + esc(X.one[s.kind]) : ''}</span><h3>${esc(s.name)}</h3>${facts.length ? `<dl>${facts.map(([k, v]) => `<div${k === X.price ? ' class="f-price"' : ''}><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''}<p${!s.ok && s.note === X.noNote ? ' class="same"' : ''}>${T(C, s.note)}</p>${links.length ? `<p class="spot-a">${links.join('')}</p>` : ''}</article>`;
}
// Места района: сначала карточки, где ловить можно, затем одной строкой — где запрещено
const spotRows = (C, spots) => { const no = spots.filter(s => !s.ok), X = C.L.map; return `<div class="spot-rows">${spots.filter(s => s.ok).map(s => spotRow(C, s)).join('')}${no.length ? `<div class="bans"><div class="bans-t"><span class="status no">${esc(X.status.no)}</span>${no.some(s => s.note === X.noNote) ? `<p>${esc(X.noNote)}</p>` : ''}</div>${no.map(s => spotRow(C, s)).join('')}</div>` : ''}</div>`; };
export const placesLd = (C, name, spots) => ({ '@context':'https://schema.org', '@type':'ItemList', name, itemListElement:spots.map((s, i) => ({ '@type':'ListItem', position:i + 1, item:{ '@type':'Place', name:s.name, description:String(s.note).replace(/\*/g, ''), geo:{ '@type':'GeoCoordinates', latitude:s.lat, longitude:s.lon } } })) });
export function fishMap(C){
  const I = C.I, F = C.L.fishing, M = F.mapPage, X = C.L.map, ids = Object.keys(C.AREAS);
  const cr = [[C.dir.fishing.name, C.path('dir:fishing')], [M.crumb, C.path('fishmap')]];
  const inArea = id => C.spots.filter(s => s.reg === id), okN = C.spots.filter(s => s.ok).length;
  const kinds = KINDS.map(k => [k, C.spots.filter(s => (s.ok ? s.kind : 'no') === k).length]).filter(k => k[1]);
  const fish = [...new Set(C.spots.filter(s => s.ok).flatMap(s => s.fish || []))].sort((a, b) => X.fishes[a].localeCompare(X.fishes[b], I.locale));
  const vb = b => viewBox(b, .8).join(' ');
  const map = `<div class="fm" id="fm" data-home="${bbox(C.COUNTRY).join(' ')}" data-land="${LAND.join(' ')}" data-close="${esc(I.t('a11y.close'))}" data-count="${esc(X.count)}">
  <div class="fm-side">
    <div class="fm-f">
      <div class="fm-kinds" role="group" aria-label="${esc(X.where)}"><button type="button" data-kind="all" aria-pressed="true">${esc(X.kinds.all)}</button>${kinds.map(([k, n]) => `<button type="button" data-kind="${k}" aria-pressed="false"><i class="k-${k}"></i>${esc(X.kinds[k])}<small>${I.num(n)}</small></button>`).join('')}</div>
      <div class="fm-sel"><label><span>${esc(X.what)}</span><select id="fm-fish"><option value="">${esc(X.anyFish)}</option>${fish.map(f => `<option value="${f}">${esc(X.fishes[f])}</option>`).join('')}</select></label>
      <label><span>${esc(X.when)}</span><select id="fm-month"><option value="">${esc(X.anyMonth)}</option>${I.monthsLong.map((m, i) => `<option value="${i + 1}">${esc(m)}</option>`).join('')}</select></label></div>
      <p class="small" id="fm-count" aria-live="polite">${esc(X.count.replace('{n}', I.num(C.spots.length)))}</p>
    </div>
    <div class="fm-card" hidden aria-live="polite"></div>
    <p class="fm-hint">${esc(X.hint)}</p>
  </div>
  <div class="fm-view">
    ${mapSvg(C, { spots:C.spots, bounds:C.COUNTRY, ratio:.8, href:s => '#s-' + s.id, aria:X.aria, regions:ids.map(id => ({ id, name:X.areas[id][2] || X.areas[id][0], lat:C.AREAS[id].at[0], lon:C.AREAS[id].at[1], anchor:C.AREAS[id].an })) })}
    <div class="fm-regbar"><button type="button" data-view="${bbox(C.COUNTRY).join(' ')}" data-reg="all" aria-pressed="true">${esc(X.whole)}</button>${ids.map(id => `<button type="button" data-view="${vb(C.AREAS[id].b)}" data-reg="${id}" aria-pressed="false">${esc(X.areas[id][2] || X.areas[id][0])}</button>`).join('')}</div>
    <div class="fm-zoom"><button type="button" data-zoom="in" aria-label="${esc(X.zoomIn)}">+</button><button type="button" data-zoom="out" aria-label="${esc(X.zoomOut)}">−</button></div>
    <span class="fm-credit">${esc(X.credit)}</span>
  </div>
</div>`;
  const regions = ids.map(id => { const A = C.AREAS[id], t = A.tour && C.item[A.tour], sp = inArea(id); if (!sp.length) return '';
    return `<section class="sec fm-reg" id="reg-${id}"><div class="wrap">
  <header class="sh rv"><h2 class="h2">${esc(X.areas[id][0])}</h2><p class="lede">${T(C, X.areas[id][1])}</p></header>
  ${spotRows(C, sp)}
  <div class="btns" style="margin-block-start:24px">${A.page ? btn(X.areaCta.replace('{area}', X.areas[id][0]), C.path('area:' + A.page), 'btn-primary') : ''}${t ? btn(M.tourCta.replace('{tour}', t.title.replace(/\*/g, '')), t.href, 'btn-ghost') : ''}</div>
</div></section>`; }).join('\n');
  const body = `
<section class="phero phero-fm"><div class="wrap">
  ${crumbs(C, cr)}<h1 class="h1">${T(C, M.title)}</h1><p class="lede">${T(C, X.lede.replace('{n}', I.count(okN, C.L.nouns.spot)))}</p>
  ${map}
</div></section>
<section class="sec soft" id="rules"><div class="wrap split">
  <div class="rv"><h2 class="h2">${T(C, M.rulesTitle)}</h2></div>
  <div class="rv">${ticks(C, M.rules)}<div class="btns" style="margin-block-start:24px">${btn(I.t('cta.pickTour'), C.path('dir:fishing') + '#pick', 'btn-primary')}${btn(M.allTours, C.path('dir:fishing') + '#tours', 'btn-ghost')}</div></div>
</div></section>
${regions}
<section class="sec soft" id="faq"><div class="wrap">${sh(C, 1, '', esc(I.t('prog.faq')), '')}${faq(C, X.faq)}<p class="small" style="margin-block-start:24px">${T(C, X.priceNote)}</p></div></section>`;
  const lds = [crumbsLd(C, cr), placesLd(C, M.title.replace(/\*/g, ''), C.spots.filter(s => s.ok)), faqLd(X.faq)];
  return page(C, { key:'fishmap', title:M.metaTitle, desc:X.metaDesc.replace('{n}', I.count(okN, C.L.nouns.spot)), body, lds, nav:'fish', scripts:['map'], og:'/assets/og/fishing.jpg' });
}

// ════ Рыбалка в районе: места, цены рынка, сезон, дорога, вопросы ═════
export function area(C, a){
  const I = C.I, X = C.L.map, P = C.L.areas[a.page], t = a.tour && C.item[a.tour], spots = C.spots.filter(s => s.reg === a.id), ok = spots.filter(s => s.ok), name = X.areas[a.id][0];
  const cr = [[C.dir.fishing.name, C.path('dir:fishing')], [P.crumb, C.path('area:' + a.page)]];
  const thb = n => I.money(n, 'THB'), n = I.count(ok.length, C.L.nouns.spot);
  const rates = (a.rates || []).map(([k, from, to, unit]) => `<tr><th scope="row">${esc(X.rates[k])}</th><td>${to ? thb(from) + '–' + thb(to) : I.t('from') + ' ' + thb(from)}<small>${esc(X.units[unit])}</small></td></tr>`).join('');
  const others = Object.values(C.AREAS).filter(x => x.page && x.page !== a.page);
  const body = `
<section class="phero"><div class="wrap area-top">
  <div>${crumbs(C, cr)}<h1 class="h1">${T(C, P.title)}</h1><p class="lede">${T(C, P.lede)}</p>
    <div class="btns" style="margin-block-start:24px">${btn(X.ask, '#ask', 'btn-primary')}${btn(X.open, C.path('fishmap') + '#reg-' + a.id, 'btn-ghost')}</div>
    ${rates ? `<h2 class="h3" style="margin-block:36px 10px">${esc(X.ratesTitle)}</h2><table class="ptable"><tbody>${rates}</tbody></table><p class="small" style="margin-block-start:10px">${esc(X.ratesNote)}</p>` : ''}</div>
  <div class="fm-view fm-static">${mapSvg(C, { spots, bounds:a.b, ratio:.8, px:480, href:s => '#s-' + s.id, aria:P.title.replace(/\*/g, '') })}<span class="fm-credit">${esc(X.credit)}</span></div>
</div></section>
<section class="sec soft" id="spots"><div class="wrap">
  <header class="sh rv"><h2 class="h2">${esc(X.spotsTitle)}</h2><p class="lede">${esc(X.spotsSub.replace('{n}', n))}</p></header>
  ${spotRows(C, spots)}
</div></section>
<section class="sec"><div class="wrap article">
  <nav class="toc" aria-label="${esc(I.t('guides.toc'))}"><p>${esc(I.t('guides.toc'))}</p>${P.blocks.filter(b => b[0] === 'h2').map(b => `<a href="#${idOf(b[1])}">${T(C, b[1])}</a>`).join('')}<a href="#faq">${esc(I.t('prog.faq'))}</a></nav>
  <article class="prose">${P.blocks.map(b => block(C, b)).join('')}
    <h2 id="faq">${esc(I.t('prog.faq'))}</h2>${faq(C, P.faq)}</article>
</div></section>
<section class="sec soft" id="ask"><div class="wrap split">
  <div class="rv"><h2 class="h2">${T(C, X.askTitle)}</h2><p class="lede">${T(C, X.askLede)}</p>${t ? `<div class="grid" style="margin-block-start:24px;grid-template-columns:minmax(0,380px)">${card(C, t, { ph:true })}</div>` : ''}</div>
  <div class="rv area-form">${leadForm(C, { type:'tour', id:'area-' + a.page, title:P.crumb, submit:X.askSend })}</div>
</div></section>
<section class="sec"><div class="wrap"><header class="sh"><h2 class="h2">${esc(X.otherTitle)}</h2></header>
  <div class="reg-links reg-wide">${others.map(x => `<a href="${C.path('area:' + x.page)}"><strong>${esc(X.areas[x.id][0])}</strong><span>${esc(I.count(C.spots.filter(s => s.reg === x.id && s.ok).length, C.L.nouns.spot))}</span></a>`).join('')}</div></div></section>`;
  const lds = [crumbsLd(C, cr), placesLd(C, P.title.replace(/\*/g, ''), ok), faqLd(P.faq)];
  return page(C, { key:'area:' + a.page, title:P.metaTitle, desc:a.desc, body, lds, nav:'fish', og:'/assets/og/fishing.jpg', mbar:[X.ask, '#ask'] });
}

// ════ Рыбалка на Пхукете: цены лодок (прайс оператора, сезон 2026–27) ════
export function fishPrices(C){
  const I = C.I, P = C.L.prices, B = C.BOATS, thb = n => C.I.money(n, 'THB');
  const cr = [[C.dir.fishing.name, C.path('dir:fishing')], [P.crumb, C.path('fishprices')]];
  const min = Math.min(...B.boats.flatMap(b => b.trips.map(t => t[3])));
  const write = C.messengers.map(m => btn(m.label + ' · ' + m.sub, m.href, 'btn-primary', 'target="_blank" rel="noopener"')).join('');
  const meter = new Intl.NumberFormat(I.locale, { style:'unit', unit:'meter' });
  const size = s => { const [l, w] = (s.match(/[\d.]+/g) || []).map(Number); return w ? `${I.num(l)} × ${meter.format(w)}`.replace(/ /g, '\u00A0') : ''; };
  const boat = b => `<article class="boat rv" id="boat-${b.id}"><header><h3>${esc(b.name)}</h3><span class="mono-cap">${esc(P.upTo.replace('{n}', I.num(b.guests)))}</span></header>
    <p class="small">${esc([P.kinds[b.kind], size(b.size)].filter(Boolean).join('\u00A0· '))}</p>
    <table class="ptable"><tbody>${b.trips.map(([r, d, time, pr]) => `<tr><th scope="row">${esc(P.routes[r])} · ${esc(P[d])}<small>${esc(time)}</small></th><td>${thb(pr)}</td></tr>`).join('')}</tbody></table></article>`;
  const S = B.shared;
  const body = `
<section class="phero"><div class="wrap">
  ${crumbs(C, cr)}<h1 class="h1">${T(C, P.title)}</h1><p class="lede">${T(C, C.boatText(P.lede))}</p>
  <div class="btns">${write}</div>
</div></section>
<section class="sec soft" id="terms"><div class="wrap split">
  <div class="rv"><h2 class="h2">${T(C, P.termsTitle)}</h2></div>
  <div class="rv">${ticks(C, P.terms)}</div>
</div></section>
<section class="sec" id="boats"><div class="wrap">
  <header class="sh rv"><h2 class="h2">${T(C, P.boatsTitle)}</h2><p class="lede">${T(C, P.perBoat.replace('{extra}', thb(B.extraGuest)))}</p></header>
  <div class="boats">${B.boats.map(boat).join('')}
  <article class="boat boat-shared rv" id="shared"><header><h3>${esc(P.sharedTitle)}</h3><span class="mono-cap">${esc(P.perPerson)}</span></header>
    <p class="small">${esc(P.sharedSub.replace('{n}', I.num(S.guests)))}</p>
    <table class="ptable"><tbody><tr><th scope="row">${esc(P.angler)}<small>${esc(P.routes[S.route])} · ${esc(S.time)}</small></th><td>${thb(S.angler)}</td></tr><tr><th scope="row">${esc(P.guest)}</th><td>${thb(S.guest)}</td></tr></tbody></table></article>
  </div>
</div></section>
<section class="sec soft" id="includes"><div class="wrap split">
  <div class="rv"><h2 class="h2">${T(C, P.incTitle)}</h2></div>
  <div class="rv">${ticks(C, P.inc)}<p class="small" style="margin-block-start:16px">${T(C, P.note)}</p></div>
</div></section>
<section class="sec" id="extras"><div class="wrap split">
  <div class="rv"><h2 class="h2">${T(C, P.extrasTitle)}</h2></div>
  <div class="rv"><table class="ptable"><tbody>${B.extras.map(([k, v]) => `<tr><th scope="row">${esc(P.extras[k])}</th><td>${Array.isArray(v) ? thb(v[0]) + '–' + thb(v[1]) : thb(v)}</td></tr>`).join('')}</tbody></table>
  <p class="small" style="margin-block-start:16px">${T(C, P.notInc)}</p>
  <div class="btns" style="margin-block-start:24px">${write}</div></div>
</div></section>`;
  const offers = B.boats.flatMap(b => b.trips.map(([r, d, , pr]) => ({ '@type':'Offer', name:`${b.name} · ${P.routes[r]} · ${P[d]}`, price:pr, priceCurrency:'THB' })));
  const lds = [crumbsLd(C, cr), { '@context':'https://schema.org', '@type':'Service', name:P.title.replace(/\*/g, ''), serviceType:'Fishing charter', provider:ORG(C),
    areaServed:{ '@type':'Place', name:'Phuket, Thailand' }, offers:{ '@type':'AggregateOffer', priceCurrency:'THB', lowPrice:Math.min(S.guest, min), highPrice:Math.max(...offers.map(o => o.price)), offerCount:offers.length + 2, offers } }];
  return page(C, { key:'fishprices', title:C.boatText(P.metaTitle), desc:C.boatText(P.metaDesc), body, lds, nav:'fish', og:'/assets/og/fishing.jpg' });
}


// ════ ERKAK Ring: умное кольцо, предзапись ════════════════════════════
// Балл «Форма»: кольцо-шкала, неделя столбиками на шкале l0–l3, три метрики. Цифры — образец экрана.
function formScore(C, S){
  const r = 56, len = 2 * Math.PI * r, val = 86, week = [[1, 55], [2, 72], [0, 44], [1, 61], [2, 78], [3, 88], [3, 86]];
  return `<figure class="fs-wrap"><section class="fs" aria-label="${esc(S.label)}: ${val} ${esc(S.of)}">
  <div class="fs-dial"><svg viewBox="0 0 132 132" aria-hidden="true"><circle class="fs-track" cx="66" cy="66" r="${r}"/><circle class="fs-val" cx="66" cy="66" r="${r}" stroke-dasharray="${(len * val / 100).toFixed(1)} ${len.toFixed(1)}"/></svg><div class="fs-num"><b class="num">${C.I.num(val)}</b><span>${esc(S.of)}</span></div></div>
  <div class="fs-copy"><span class="fs-state">${esc(S.state)}</span><p>${esc(S.tip)}</p></div>
  <div class="fs-week" role="img" aria-label="${esc(S.week)}">${week.map(([l, h]) => `<i class="l${l}" style="block-size:${h}%"></i>`).join('')}</div>
  <div class="fs-days" aria-hidden="true">${S.days.map(d => `<span>${esc(d)}</span>`).join('')}</div>
  <dl class="fs-metrics"><div><dt>${esc(S.sleep)}</dt><dd>${esc(S.sleepVal)}</dd></div><div><dt>${esc(S.rhr)}</dt><dd class="num">${C.I.num(58)}</dd></div><div><dt>${esc(S.hrv)}</dt><dd>${esc(S.hrvVal)}</dd></div></dl>
</section><figcaption class="small">${esc(S.sample)}</figcaption></figure>`;
}

export function ring(C){
  const I = C.I, R = C.L.ring, S = R.score;
  const cr = [['ERKAK Ring', C.path('ring')]];
  const body = `
<section class="phero"><div class="wrap has-ph"><figure class="phero-ph ring-ph">${ringArt(esc(R.art))}<div class="ring-chip" aria-hidden="true"><b class="num">${C.I.num(86)}</b><span>${esc(S.label)} · ${esc(S.state)}</span></div></figure><div class="phero-copy">
  ${crumbs(C, cr)}<span class="badge">${esc(R.status)}</span><h1 class="h1">${T(C, R.title)}</h1><p class="lede">${T(C, R.lede)}</p>
  <div class="btns">${btn(R.cta, '#ring-form', 'btn-primary btn-lg')}${btn(R.ctaHow, '#how', 'btn-ghost btn-lg')}</div>
  <p class="small">${esc(R.note)}</p>
</div></div></section>
<section class="sec soft" id="how"><div class="wrap">${sh(C, 1, '', T(C, R.how.title), R.how.lede)}${stepsHtml(C, R.how.steps)}</div></section>
<section class="sec"><div class="wrap split">
  <div class="rv"><h2 class="h2">${T(C, R.metrics.title)}</h2><p class="lede" style="margin-block:16px 28px">${T(C, R.metrics.lede)}</p>
    <dl class="ring-metrics">${R.metrics.items.map(([h, p]) => `<div><dt>${esc(h)}</dt><dd>${T(C, p)}</dd></div>`).join('')}</dl></div>
  <div class="rv" style="--d:2">${formScore(C, S)}</div>
</div></section>
<section class="sec soft"><div class="wrap split"><div class="rv"><h2 class="h2">${T(C, R.data.title)}</h2></div><div class="rv">${ticks(C, R.data.points)}</div></div></section>
<section class="sec" id="ring-form"><div class="wrap split">
  <div class="rv"><h2 class="h2">${T(C, R.form.title)}</h2><p class="lede" style="margin-block-start:16px">${T(C, R.form.lede)}</p></div>
  <div class="rv">${leadForm(C, { type:'waitlist', id:'ring', title:'ERKAK Ring', fields:['name', 'contact'], submit:R.form.submit })}</div>
</div></section>
<section class="sec soft"><div class="wrap">${sh(C, 2, '', esc(I.t('prog.faq')), '')}${faq(C, R.faq)}</div></section>`;
  return page(C, { key:'ring', title:R.metaTitle, desc:R.metaDesc, body, lds:[crumbsLd(C, cr), faqLd(R.faq)] });
}

// ════ ERKAK Private: личный консьерж на Пхукете ═══════════════════════
const PRIVATE_ICONS = ['car', 'home', 'boat', 'trophy', 'medic', 'chef', 'star', 'users', 'shield'];
export function privateConcierge(C){
  const I = C.I, R = C.L.private, P = C.PRIVATE;
  const cr = [['ERKAK Private', C.path('private')]];
  const wa = C.SITE.contacts.whatsapp ? `https://wa.me/${C.SITE.contacts.whatsapp}?text=${encodeURIComponent(R.waText)}` : '';
  const body = `
<section class="hero hero-private">
  <div class="wrap">
    <div class="hero-media">
    ${photo('dest/phuket', { sizes:'(max-width:1240px) 100vw, 1200px', eager:true, alt:C.dest.phuket.name })}
    <div class="hero-copy">
      <span class="badge badge-glass">${esc(R.badge)}</span>
      <h1 class="display">${T(C, R.title)}</h1>
      <p class="lede">${T(C, R.lede)}</p>
      <div class="btns">${btn(R.cta, '#private-form', 'btn-light btn-lg')}${wa ? btn(R.ctaWa, wa, 'btn-glass btn-lg', 'target="_blank" rel="noopener" data-track="wa_private"') : ''}</div>
    </div>
    </div>
    <dl class="facts private-facts">${R.facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
  </div>
</section>
<section class="sec" id="services"><div class="wrap">${sh(C, 1, '', T(C, R.services.title), R.services.lede)}
  <div class="grid private-services">${R.services.items.map(([h, p], i) => `<article class="gcard rv" style="--d:${i % 3}"><span class="itile">${icon(PRIVATE_ICONS[i] || 'star')}</span><h3>${T(C, h)}</h3><p class="card-s">${T(C, p)}</p></article>`).join('')}</div>
</div></section>
<section class="sec soft" id="plans"><div class="wrap">${sh(C, 2, '', T(C, R.plans.title), R.plans.lede)}
  <div class="club">${P.tiers.map((t, i) => { const [name, dur, points] = R.plans.items[i];
    return `<article class="tier rv${t.feat ? ' feat' : ''}${i === P.tiers.length - 1 ? ' black' : ''}" style="--d:${i}"><p class="tier-name">${esc(name)} · ${esc(dur)}</p>${price(C, t.price, P.cur, R.plans.per, { cls:'tier-price' })}<ul>${points.map(x => `<li>${T(C, x)}</li>`).join('')}</ul>${btn(R.cta, '#private-form', t.feat ? 'btn-primary btn-block' : 'btn-ghost btn-block', `data-tier="${t.id}"`)}</article>`; }).join('')}</div>
  <p class="small" style="margin-block-start:22px">${T(C, R.plans.note)}</p>
</div></section>
<section class="sec"><div class="wrap">${sh(C, 3, '', T(C, R.how.title), '')}${stepsHtml(C, R.how.steps)}</div></section>
<section class="sec soft" id="private-form"><div class="wrap split">
  <div class="rv"><h2 class="h2">${T(C, R.form.title)}</h2><p class="lede" style="margin-block:16px 26px">${T(C, R.form.lede)}</p>
    <div class="btns">${C.messengers.map(m => btn(m.label, m.icon === 'wa' && wa ? wa : m.href, 'btn-ghost', 'target="_blank" rel="noopener"')).join('')}</div></div>
  <div class="rv">${leadForm(C, { type:'private', id:'private', title:R.form.title2, fields:['date', 'guests', 'contact'], submit:R.form.submit })}</div>
</div></section>
<section class="sec"><div class="wrap">${sh(C, 4, '', esc(I.t('prog.faq')), '')}${faq(C, R.faq)}</div></section>`;
  const service = { '@context':'https://schema.org', '@type':'Service', name:'ERKAK Private', serviceType:'Personal concierge', description:R.metaDesc, provider:ORG(C),
    areaServed:{ '@type':'Place', name:'Phuket, Thailand' }, inLanguage:C.L.meta.htmlLang,
    offers:P.tiers.map((t, i) => ({ '@type':'Offer', name:`ERKAK Private · ${R.plans.items[i][0]}`, price:t.price, priceCurrency:P.cur, url:C.SITE.origin + C.path('private') + '#plans' })) };
  return page(C, { key:'private', title:R.metaTitle, desc:R.metaDesc, body, lds:[crumbsLd(C, cr), service, faqLd(R.faq)], cta:[R.cta, '#private-form'] });
}
