// ERKAK · места на карте рыбалки (/fishing/map/). Здесь только факты; названия и заметки — content/<язык>/map.mjs → places.
// kind: sea — море с лодки, park — платный пруд или курорт, fresh — озеро или река, shore — берег и пирсы
// ok:   1 — можно, 2 — можно с условиями (граница парка, разрешение), 0 — рыбалка запрещена
// m:    месяцы, пусто — круглый год;  fish, how — слова из словарей fishes и hows
// price:[от, до|null, единица] — цена места или местных лодок, THB;  exact — координаты точные, показываем ссылку на Google Maps
// Вид страны и районы: b — границы [запад, юг, восток, север], at — где подпись района, tour — тур района, page — страница района,
// rates — цены рынка на странице района [название, от, до|null, единица]
// Источники и даты каждой цены — вне репозитория (~/erkak/growth/research). Точки «можно» проверены на попадание в нацпарки по OpenStreetMap.
export const MAP_UPDATED = '2026-12-22'; // дата последней сверки мест и цен
export const COUNTRY = [95.15, 5.5, 106.05, 20.6]; // запад с запасом: слева от точек стоят подписи Пхукета и Као Лака
const DRY = [11,12,1,2,3,4];                 // Андаманское море и восток залива: сухой сезон
const GULF = [1,2,3,4,5,6,7,8,9];            // Самуи, Панган, Тао: осенью северо-восточный муссон
const WEST = [2,3,4,5,6,7,8,9,10];           // Хуа Хин, Ча Ам
export const AREAS = {
  phuket: { b:[97.75,7.3,98.72,8.3],   at:[7.6,97.7],    an:'end', tour:'first-strike' },
  khaolak:{ b:[97.5,8.3,99.05,9.6],    at:[8.8,97.35],   an:'end',  tour:'khaolak-longtail', page:'khao-lak',
    rates:[['longtail',5500,8500,'boat'],['speedGt',26500,33000,'boat'],['jungle',2500,4500,'boat']] },
  krabi:  { b:[98.55,7.0,99.45,8.35],  at:[7.98,99.68],  an:'start', page:'krabi',
    rates:[['inshore',12800,22000,'boat'],['offshore',25000,35000,'boat'],['lake',1290,1990,'halfday']] },
  samui:  { b:[99.5,9.25,100.3,10.25], at:[9.7,100.35],  an:'start',  tour:'gulf-private', page:'koh-samui',
    rates:[['shared',1450,1800,'person'],['boatDay',10500,15000,'boat'],['yacht',29900,48000,'boat'],['phangan',5000,10000,'boat'],['tao',18500,null,'boat'],['lake',3800,7000,'halfday']] },
  huahin: { b:[99.05,10.2,100.35,13.05], at:[11.1,100.25], an:'start', page:'hua-hin',
    rates:[['shared',2500,2600,'person'],['boatHalf',6000,9800,'boat'],['boatDay',7500,null,'boat'],['squidBoat',5000,15000,'boat'],['chumphon',1350,null,'person'],['lake',2200,7700,'halfday']] },
  pattaya:{ b:[100.45,12.35,101.6,13.15], at:[12.9,101.75], an:'start', tour:'gulf-private', page:'pattaya',
    rates:[['shared',2500,null,'person'],['boatDay',8000,22000,'boat'],['yacht',25000,40000,'boat'],['squid',1800,null,'person'],['overnight',26000,38000,'boat'],['samaesan',6000,8000,'boat'],['lake',1400,3900,'halfday']] },
  chang:  { b:[101.95,11.6,102.75,12.35], at:[11.85,102.68], an:'start' },
  bangkok:{ b:[99.55,13.25,101.4,14.5], at:[14.62,100.7], an:'middle', tour:'bangkok-monsters' },
  north:  { b:[98.5,18.4,99.5,19.1],   at:[19.1,99.05],  an:'middle' }
};
const BIG = ['mekong-catfish','siamese-carp','arapaima'];
export const SPOTS = [
  // Пхукет
  { id:'shelf',        reg:'phuket', kind:'sea',  lat:7.40,   lon:97.95,   ok:1, m:DRY, fish:['sailfish','marlin','wahoo','mahi','yellowfin'], how:['trolling','jigging'], tour:'bigame-day' },
  { id:'racha-noi',    reg:'phuket', kind:'sea',  lat:7.49,   lon:98.32,   ok:2, m:DRY, fish:['gt','yellowfin','wahoo','amberjack'], how:['trolling','jigging','popping'], tour:'pro-gt' },
  { id:'racha-yai',    reg:'phuket', kind:'sea',  lat:7.60,   lon:98.37,   ok:2, m:DRY, fish:['mackerel','barracuda','wahoo','trevally'], how:['trolling','jigging'], tour:'first-strike' },
  { id:'coral',        reg:'phuket', kind:'sea',  lat:7.741,  lon:98.372,  ok:2, m:DRY, fish:['snapper','grouper','trevally'], how:['bottom'], tour:'family-half' },
  { id:'phangnga',     reg:'phuket', kind:'sea',  lat:8.00,   lon:98.50,   ok:2, fish:['barracuda','trevally','grouper'], how:['trolling','jigging'] },
  { id:'arapaima-park',reg:'phuket', kind:'park', lat:7.839,  lon:98.357,  ok:1, fish:['arapaima','mekong-catfish','redtail','gar','pacu'], price:[2500,4000,'halfday'], exact:1, tour:'phuket-lake' },
  { id:'chalong-park', reg:'phuket', kind:'park', lat:7.819,  lon:98.332,  ok:1, fish:['siamese-carp','mekong-catfish','arapaima','redtail'], price:[2500,3100,'halfday'], exact:1, tour:'phuket-lake' },
  { id:'monster-park', reg:'phuket', kind:'park', lat:7.784,  lon:98.325,  ok:1, fish:[...BIG,'redtail','gar'], price:[2500,4500,'halfday'], exact:1, tour:'phuket-lake' },
  { id:'ac-park',      reg:'phuket', kind:'park', lat:8.043,  lon:98.31,   ok:1, fish:[...BIG,'redtail','gar','pacu'], exact:1 },
  { id:'sirinat',      reg:'phuket', kind:'sea',  lat:8.115,  lon:98.278,  ok:0 },
  { id:'phang-nga-np', reg:'phuket', kind:'sea',  lat:8.239,  lon:98.506,  ok:0 },
  // Као Лак и Кхао Сок
  { id:'khaolak-fad',  reg:'khaolak', kind:'sea',  lat:8.62,  lon:98.08,   ok:2, m:DRY, fish:['mahi','gt','yellowfin','wahoo','mackerel'], how:['trolling','popping','jigging'], price:[5500,33000,'boat'], tour:'khaolak-longtail' },
  { id:'khaosok',      reg:'khaolak', kind:'fresh',lat:8.972, lon:98.806,  ok:2, m:[12,1,2,3,4,5], fish:['snakehead','hampala','mahseer','wallago'], how:['lure','fly'], price:[2500,4500,'boat'], tour:'khaosok-jungle' },
  { id:'exotic',       reg:'khaolak', kind:'park', lat:8.484, lon:98.559,  ok:1, fish:[...BIG,'gar'], exact:1 },
  { id:'similan',      reg:'khaolak', kind:'sea',  lat:8.653, lon:97.641,  ok:0 },
  { id:'surin',        reg:'khaolak', kind:'sea',  lat:9.417, lon:97.867,  ok:0 },
  { id:'khao-lampi',   reg:'khaolak', kind:'sea',  lat:8.423, lon:98.241,  ok:0 },
  { id:'laem-son',     reg:'khaolak', kind:'sea',  lat:9.480, lon:98.379,  ok:0 },
  // Краби и Ланта
  { id:'krabi-sea',    reg:'krabi', kind:'sea',  lat:8.063,  lon:98.919,   ok:2, m:DRY, fish:['barracuda','mackerel','cobia','trevally','mahi','sailfish'], how:['trolling','jigging'], price:[12800,35000,'boat'] },
  { id:'krabi-park',   reg:'krabi', kind:'park', lat:8.066,  lon:98.789,   ok:1, fish:[...BIG,'pacu','redtail'], price:[1290,1990,'halfday'], exact:1 },
  { id:'gillhams',     reg:'krabi', kind:'park', lat:8.178,  lon:98.78,    ok:1, fish:[...BIG,'redtail'], exact:1 },
  { id:'phi-phi',      reg:'krabi', kind:'sea',  lat:7.733,  lon:98.767,   ok:0 },
  { id:'hong',         reg:'krabi', kind:'sea',  lat:8.112,  lon:98.677,   ok:0 },
  { id:'lanta-np',     reg:'krabi', kind:'sea',  lat:7.484,  lon:99.099,   ok:0 },
  { id:'chao-mai',     reg:'krabi', kind:'sea',  lat:7.412,  lon:99.335,   ok:0 },
  { id:'phetra',       reg:'krabi', kind:'sea',  lat:6.850,  lon:99.533,   ok:0 },
  { id:'tarutao',      reg:'krabi', kind:'sea',  lat:6.642,  lon:99.532,   ok:0 },
  // Самуи, Панган, Тао
  { id:'samui-sea',    reg:'samui', kind:'sea',  lat:9.5604, lon:100.0576, ok:1, m:GULF, fish:['barracuda','mackerel','cobia','trevally','grouper','squid'], how:['trolling','jigging','bottom'], price:[10500,48000,'boat'], exact:1, tour:'gulf-private' },
  { id:'phangan',      reg:'samui', kind:'sea',  lat:9.709,  lon:99.9842,  ok:1, m:GULF, fish:['barracuda','snapper','trevally','squid'], how:['trolling','bottom'], price:[5000,10000,'boat'], exact:1 },
  { id:'tao',          reg:'samui', kind:'sea',  lat:10.0842,lon:99.8236,  ok:1, m:GULF, fish:['mackerel','cobia','trevally','barracuda','sailfish'], how:['trolling','jigging'], price:[18500,null,'boat'], exact:1 },
  { id:'topcats',      reg:'samui', kind:'park', lat:9.472,  lon:99.95,    ok:1, fish:[...BIG,'redtail'], price:[3800,7000,'halfday'], exact:1 },
  { id:'samui-club',   reg:'samui', kind:'park', lat:9.439,  lon:100.01,   ok:1, fish:['arapaima','siamese-carp'], price:[4000,7500,'two'], exact:1 },
  { id:'ang-thong',    reg:'samui', kind:'sea',  lat:9.623,  lon:99.675,   ok:0 },
  // Хуа Хин, Ча Ам, Чумпхон
  { id:'takiab',       reg:'huahin', kind:'sea',  lat:12.5134,lon:99.9807, ok:1, m:WEST, fish:['mackerel','barracuda','snapper','squid'], how:['trolling','bottom'], price:[6000,9800,'boat'], exact:1 },
  { id:'cha-am',       reg:'huahin', kind:'sea',  lat:12.815, lon:99.9988, ok:1, m:WEST, fish:['mackerel','snapper','squid'], how:['bottom'], price:[7500,16000,'boat'], exact:1 },
  { id:'chumphon',     reg:'huahin', kind:'sea',  lat:10.4405,lon:99.2475, ok:2, m:[3,4,5,6,7,8,9], fish:['squid','snapper'], how:['bottom'], price:[1350,null,'person'] },
  { id:'jurassic',     reg:'huahin', kind:'park', lat:12.854, lon:99.959,  ok:1, fish:['arapaima','siamese-carp','redtail','gar'], price:[7700,null,'day'], exact:1 },
  { id:'greenfield',   reg:'huahin', kind:'park', lat:12.474, lon:99.934,  ok:1, fish:[...BIG,'redtail','gar','pacu'], how:['bait'], price:[2200,5300,'halfday'], exact:1 },
  { id:'sam-roi-yot',  reg:'huahin', kind:'sea',  lat:12.201, lon:99.942,  ok:0 },
  { id:'wanakon',      reg:'huahin', kind:'sea',  lat:11.651, lon:99.711,  ok:0 },
  { id:'chumphon-np',  reg:'huahin', kind:'sea',  lat:10.446, lon:99.294,  ok:0 },
  // Паттайя, Самэсан, Районг
  { id:'bali-hai',     reg:'pattaya', kind:'sea',  lat:12.9277,lon:100.8679,ok:1, fish:['barracuda','cobia','mackerel','queenfish','squid'], how:['trolling','jigging','bottom'], price:[15000,40000,'boat'], exact:1, tour:'gulf-private' },
  { id:'bang-saray',   reg:'pattaya', kind:'sea',  lat:12.762, lon:100.888, ok:1, fish:['squid','cobia','mackerel','snapper'], how:['jigging','bottom'], price:[8000,15000,'boat'] },
  { id:'samaesan',     reg:'pattaya', kind:'sea',  lat:12.6008,lon:100.9504,ok:2, fish:['snapper','grouper','cobia'], how:['bottom','jigging'], price:[6000,8000,'boat'] },
  { id:'rayong',       reg:'pattaya', kind:'sea',  lat:12.659, lon:101.28,  ok:1, m:DRY, fish:['squid','snapper','mackerel'], how:['bottom'], price:[2500,4000,'boat'] },
  { id:'castaway',     reg:'pattaya', kind:'park', lat:12.869, lon:100.922, ok:1, fish:[...BIG,'gar','pacu','redtail'], price:[3500,null,'day'], exact:1 },
  { id:'freddies',     reg:'pattaya', kind:'park', lat:12.853, lon:100.943, ok:1, fish:['mekong-catfish','siamese-carp','redtail','gar','snakehead','barramundi'], price:[1400,null,'day'], exact:1 },
  { id:'tight-lines',  reg:'pattaya', kind:'park', lat:12.806, lon:100.939, ok:1, fish:[...BIG,'gar','pacu','redtail'], price:[2500,3900,'halfday'], exact:1 },
  { id:'samet',        reg:'pattaya', kind:'sea',  lat:12.560, lon:101.450, ok:0 },
  // Ко Чанг
  { id:'bang-bao',     reg:'chang', kind:'sea',  lat:11.9682,lon:102.3159,  ok:2, m:DRY, fish:['barracuda','mackerel','grouper','squid'], how:['trolling','bottom'], price:[3000,11000,'boat'], exact:1 },
  { id:'chang-np',     reg:'chang', kind:'sea',  lat:12.055, lon:102.345,   ok:0 },
  // Бангкок и окрестности
  { id:'bungsamran',   reg:'bangkok', kind:'park', lat:13.819, lon:100.94,  ok:1, fish:[...BIG,'redtail','gar','barramundi'], price:[6000,null,'day'], exact:1, tour:'bangkok-monsters' },
  { id:'maruay',       reg:'bangkok', kind:'park', lat:13.697, lon:100.699, ok:1, fish:['mekong-catfish'], exact:1 },
  { id:'pilot',        reg:'bangkok', kind:'park', lat:13.548, lon:100.949, ok:1, fish:['snakehead','barramundi','pacu'], how:['lure','fly'], exact:1 },
  { id:'boon-mar',     reg:'bangkok', kind:'park', lat:13.517, lon:100.917, ok:1, fish:['barramundi'], how:['lure','fly'], exact:1 },
  { id:'amazon',       reg:'bangkok', kind:'park', lat:13.971, lon:99.952,  ok:1, fish:['arapaima','redtail','gar','snakehead','pacu'], how:['lure','bait'], exact:1 },
  { id:'bang-len',     reg:'bangkok', kind:'park', lat:14.047, lon:100.059, ok:1, fish:['mekong-catfish','siamese-carp','redtail','gar','pacu'], exact:1 },
  { id:'palm-tree',    reg:'bangkok', kind:'park', lat:13.525, lon:99.777,  ok:1, fish:[...BIG,'wallago'], how:['bait'], price:[4500,5500,'day'], exact:1 },
  { id:'pla-buk',      reg:'bangkok', kind:'park', lat:14.305, lon:100.39,  ok:1, fish:['mekong-catfish','siamese-carp','pacu','redtail'], exact:1 },
  { id:'bang-pakong',  reg:'bangkok', kind:'fresh',lat:13.69,  lon:101.07,  ok:1, fish:['barramundi','snapper','snakehead'], how:['lure','bait'] },
  { id:'maeklong',     reg:'bangkok', kind:'fresh',lat:13.409, lon:100.0,   ok:0 },
  // Чиангмай
  { id:'dreamlake',    reg:'north', kind:'park', lat:18.744, lon:99.041,   ok:1, fish:['siamese-carp','mekong-catfish','redtail','gar','snakehead'], price:[3800,null,'night'], exact:1 },
  { id:'bo-sang',      reg:'north', kind:'park', lat:18.78,  lon:99.09,    ok:1, fish:['mekong-catfish'], exact:1 },
  { id:'gob',          reg:'north', kind:'park', lat:18.72,  lon:98.934,   ok:1, fish:['siamese-carp'], exact:1 }
];
