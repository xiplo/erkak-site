// ERKAK · карта рыбалки: SVG на настоящих контурах. Точки — content/spots.mjs, тексты — content/<язык>/map.mjs.
// Без скриптов карта — обычные ссылки на карточки мест; src/js/map.js добавляет масштаб, фильтры и карточку поверх.
import { esc } from './util.mjs';
import { BOX, GEO, project } from './geo.mjs';

// Контуры лежат отдельным файлом (кэшируется один раз на все страницы), в разметке — только точки
export const geoFile = () => `<svg xmlns="http://www.w3.org/2000/svg">${Object.entries(GEO).map(([k, d]) => `<path id="${k}" vector-effect="non-scaling-stroke" d="${d}"/>`).join('')}</svg>`;
let geoUrl = '';
export const setGeo = u => { geoUrl = u; };

// Границы вида: [запад, юг, восток, север] → прямоугольник карты с нужными пропорциями (ширина / высота)
export function viewBox([w, s, e, n], ratio){
  const [x0, y0] = project(n, w), [x1, y1] = project(s, e);
  const bw = x1 - x0, bh = y1 - y0, W = Math.max(bw, bh * ratio), H = W / ratio;
  return [x0 + bw / 2 - W / 2, y0 + bh / 2 - H / 2, W, H].map(v => +v.toFixed(1));
}

// Те же границы без подгонки пропорций (для скрипта: он знает размер экрана) и край контуров, за который карту не увести
export const bbox = ([w, s, e, n]) => { const [x0, y0] = project(n, w), [x1, y1] = project(s, e); return [x0, y0, x1 - x0, y1 - y0].map(v => +v.toFixed(1)); };
export const LAND = [-60, -60, BOX.W + 120, BOX.H + 120].map(v => +v.toFixed(1));

export const COUNTRY = [97.2, 5.5, 105.8, 20.6];
const iso = (C, s) => C.I.dir === 'rtl' ? '⁧' + esc(s) + '⁩' : esc(s); // подписи на карте: сама карта всегда LTR

// Подписи карты без скриптов: справа, слева, сверху или снизу от точки. Сначала считаем для телефона (343 px),
// потом для полной ширины: что влезло только там, на телефоне прячем (ms), что не влезло нигде — прячем совсем (mute)
const SIDES = [['start', 12, 4.5, 0], ['end', -12, 4.5, -1], ['middle', 0, -13, -.5], ['middle', 0, 23, -.5]];
const textW = s => [...s].reduce((w, c) => w + (/\p{M}/u.test(c) ? 0 : /[\u3000-\u9fff\uac00-\ud7af]/.test(c) ? 13 : 7.6), 0);
function place(spots, vb, px){
  const out = {}, queue = [...spots].sort((a, b) => !!b.ok - !!a.ok);
  for (const [W, cls] of [[343, ''], [px, ' ms']]) {
    const k = vb[2] / W, H = vb[3] / k, at = s => { const [x, y] = project(s.lat, s.lon); return [(x - vb[0]) / k, (y - vb[1]) / k]; };
    const box = (s, d) => { const [x, y] = at(s), w = textW(s.name), l = x + d[1] + d[3] * w; return [l, y + d[2] - 12.5, l + w, y + d[2] + 3.5]; };
    const busy = [...spots.map(s => { const [x, y] = at(s); return [x - 8, y - 8, x + 8, y + 8]; }), ...queue.filter(s => out[s.id]).map(s => box(s, out[s.id].d))];
    for (const s of queue) if (!out[s.id]) {
      const d = SIDES.find(d => { const b = box(s, d); return b[0] > 3 && b[2] < W - 3 && b[1] > 3 && b[3] < H - 22 && !busy.some(q => b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1]); });
      if (d) { out[s.id] = { d, cls }; busy.push(box(s, d)); }
    }
  }
  return out;
}

// spots — точки с готовыми подписями (name); href(spot) — куда ведёт точка; regions — подписи районов для вида всей страны
export function mapSvg(C, { spots, bounds = COUNTRY, ratio = .8, px = 560, href, regions = [], aria, active = '' }){
  const vb = viewBox(bounds, ratio), k = +(vb[2] / px).toFixed(3), far = vb[2] > 620, lab = far ? {} : place(spots, vb, px);
  const pin = s => { const [x, y] = project(s.lat, s.lon), { d, cls } = lab[s.id] || { d:SIDES[0], cls:far ? '' : ' mute' };
    return `<a class="pin ${s.ok ? s.kind : 'no'}${s.id === active ? ' on' : ''}${cls}" href="${href(s)}" data-id="${s.id}" transform="translate(${x} ${y})" aria-label="${esc(s.name)}${s.ok ? '' : ' — ' + esc(C.L.map.kinds.no)}"><g class="pi"><circle class="hit" r="15"/><circle class="ring" r="10"/><circle class="dot" r="5.5"/><text x="${d[1]}" y="${d[2]}" text-anchor="${d[0]}">${iso(C, s.name)}</text></g></a>`; };
  return `<svg class="fm-svg${far ? ' far' : ''}" viewBox="${vb.join(' ')}" preserveAspectRatio="xMidYMid slice" style="--k0:${k}" role="group" aria-label="${esc(aria)}">
<g class="fm-geo">${['near', 'th', 'isl', 'lakes'].map(id => `<use class="g-${id}" href="${geoUrl}#${id}" transform="scale(.1)"/>`).join('')}</g>
<g class="fm-pins">${[...spots].sort((a, b) => a.lat < b.lat ? 1 : -1).map(pin).join('')}</g>
${regions.length ? `<g class="fm-regs">${regions.map(r => { const [x, y] = project(r.lat, r.lon); return `<a class="rg" href="#reg-${r.id}" data-reg="${r.id}" transform="translate(${x} ${y})"><g class="pi"><text text-anchor="${r.anchor || 'middle'}">${iso(C, r.name)}</text></g></a>`; }).join('')}</g>` : ''}
</svg>`;
}
