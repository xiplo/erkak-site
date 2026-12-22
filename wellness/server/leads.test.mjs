// Проверка группы заявок: node --test server/leads.test.mjs
// Настоящий Telegram не нужен: сервис запускается с подставным API, который записывает все вызовы.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'erkak-leads-test-'));
const PORT = 18796, TG_PORT = 18797, TOKEN = 'test-token', HUB = 'hub-key';
const GROUP = -1001234567890, CLIENT = 777001, MANAGER = { id: 42, username: 'manager', first_name: 'Менеджер' };
const BASE = `http://127.0.0.1:${PORT}`;
const ENV = { ...process.env, PORT: String(PORT), DATA_DIR: TMP, TELEGRAM_BOT_TOKEN: TOKEN, TELEGRAM_API: `http://127.0.0.1:${TG_PORT}`, TG_HUB_KEY: HUB, LEADS_TG_CHAT: String(GROUP), TG_PAUSE_MS: '0', NODE_NO_WARNINGS: '1', STATIC_DIR: '' };

let server, mock, db;
const calls = [], updates = [];
let msgId = 1000, updateId = 1;
const push = u => updates.push({ update_id: updateId++, ...u });
const groupMsg = (text, extra = {}) => push({ message: { message_id: msgId++, chat: { id: GROUP, type: 'group' }, from: MANAGER, text, ...extra } });
const clientMsg = text => push({ message: { message_id: msgId++, chat: { id: CLIENT, type: 'private' }, from: { id: CLIENT, first_name: 'Иван', username: 'ivan', language_code: 'de' }, text } });
const saw = async (method, pred = () => true, ms = 3000) => {
  for (const end = Date.now() + ms; Date.now() < end;) { const c = calls.find(c => c.method === method && !c.seen && pred(c.body)); if (c) { c.seen = true; return c; } await new Promise(r => setTimeout(r, 20)); }
  assert.fail(`не дождались ${method}; были: ${calls.filter(c => !c.seen).map(c => c.method).join(', ') || 'ничего'}`);
};
const quiet = async (method, pred = () => true, ms = 300) => { await new Promise(r => setTimeout(r, ms)); assert.equal(calls.filter(c => c.method === method && !c.seen && pred(c.body)).length, 0, `лишний вызов ${method}`); };
const post = async (url, body) => { const r = await fetch(BASE + url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }); return { status: r.status, data: await r.json() }; };
const lead = over => post('/api/lead', { type: 'tour', tour: 'pro-gt', tourTitle: 'GT Pro', contact: '+66 80 000 00 00', name: 'Тест', lang: 'en', page: '/en/fishing/pro-gt/', ...over });
const cli = args => new Promise(ok => { const p = spawn(process.execPath, [path.join(HERE, 'leads.mjs'), ...args], { env: ENV }); let out = ''; p.stdout.on('data', d => out += d); p.on('close', code => ok({ code, out })); });

before(async () => {
  mock = http.createServer((req, res) => {
    let raw = ''; req.on('data', c => raw += c); req.on('end', async () => {
      const method = req.url.split('/').pop(), body = raw ? JSON.parse(raw) : {};
      const reply = result => { res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify(result)); };
      if (method === 'getUpdates') {
        for (let i = 0; i < 10 && !updates.some(u => u.update_id >= (body.offset || 0)); i++) await new Promise(r => setTimeout(r, 20));
        return reply({ ok: true, result: updates.filter(u => u.update_id >= (body.offset || 0)) });
      }
      calls.push({ method, body });
      if (method === 'copyMessage' && body.chat_id === 555) return reply({ ok: false, description: 'bot was blocked by the user' });
      reply({ ok: true, result: { message_id: msgId++ } });
    });
  });
  await new Promise(r => mock.listen(TG_PORT, '127.0.0.1', r));
  server = spawn(process.execPath, [path.join(HERE, 'leads.mjs')], { stdio: ['ignore', 'pipe', 'pipe'], env: ENV });
  server.stderr.on('data', d => { if (!/telegram copyMessage/.test(String(d))) process.stderr.write(d); });
  await new Promise(r => server.stdout.on('data', d => String(d).includes('erkak-leads') && r()));
  db = new DatabaseSync(path.join(TMP, 'leads.db'));
});
after(() => { server?.kill(); mock?.close(); db?.close(); fs.rmSync(TMP, { recursive: true, force: true }); });

test('заявка с сайта приходит в группу', async () => {
  const r = await lead({});
  assert.equal(r.status, 200);
  const m = await saw('sendMessage', b => b.text.includes(`Заявка #${r.data.id}`));
  assert.equal(m.body.chat_id, String(GROUP)); assert.match(m.body.text, /GT Pro/); assert.match(m.body.text, /\+66 80 000 00 00/);
  assert.equal(m.body.reply_markup, undefined, 'без кнопок');
  assert.ok(db.prepare('select tg_msg from leads where id = ?').get(r.data.id).tg_msg > 0);
  assert.equal((await (await fetch(BASE + '/api/health')).json()).telegram, true);
});

test('в карточке заявки — кому звонить по этому туру', async () => {
  fs.writeFileSync(path.join(TMP, 'partners.json'), JSON.stringify({ 'pro-gt': ['Лодка А · 21 000 ฿ · +66 1', 'Лодка <Б>'] }));
  const id = (await lead({})).data.id, m = await saw('sendMessage', b => b.text.includes(`Заявка #${id}`));
  assert.match(m.body.text, /Кому звонить<\/b>\n• Лодка А · 21 000 ฿ · \+66 1\n• Лодка &lt;Б&gt;$/);
  const other = (await lead({ tour: 'bigame-day' })).data.id;
  assert.doesNotMatch((await saw('sendMessage', b => b.text.includes(`Заявка #${other}`))).body.text, /Кому звонить/);
});

test('tg-resend досылает заявки, которые не дошли, с датой получения', async () => {
  db.prepare("insert into leads (type, tour, contact, lang, created_at) values ('waitlist', 'sober-retreat', '@old', 'ru', strftime('%Y-%m-%dT%H:%M:%fZ','now','-30 days'))").run();
  const r = await cli(['tg-resend']);
  assert.match(r.out, /Отправлено в группу: 1/);
  const m = await saw('sendMessage', b => b.text.includes('@old'));
  assert.match(m.body.text, /sober-retreat/); assert.match(m.body.text, /Получена: \d{4}-\d\d-\d\d/);
  assert.match((await cli(['tg-resend'])).out, /Отправлено в группу: 0/, 'второй раз не дублирует');
});

test('клиент пишет боту → в группу; ответ на его сообщение → клиенту', async () => {
  clientMsg('/start ru_pro-gt');
  assert.match((await saw('sendMessage', b => b.chat_id === CLIENT)).body.text, /^Здравствуйте! Это ERKAK/);
  clientMsg('Сколько стоит на двоих?');
  assert.match((await saw('sendMessage', b => /Иван/.test(b.text))).body.text, /@ivan · RU пишет боту/);
  const copy = await saw('copyMessage', b => b.from_chat_id === CLIENT);
  assert.equal(copy.body.chat_id, String(GROUP));
  clientMsg('И ещё вопрос'); await saw('copyMessage', b => b.from_chat_id === CLIENT);
  await quiet('sendMessage', b => /Иван/.test(b.text));   // имя второй раз подряд не повторяется

  const copied = db.prepare('select msg_id from tg_map where chat_id = ? order by msg_id desc').get(CLIENT).msg_id;
  groupMsg('между собой, не клиенту');
  await quiet('copyMessage');
  const replyId = msgId; groupMsg('На двоих 24 000 бат', { reply_to_message: { message_id: copied } });
  const out = await saw('copyMessage', b => b.chat_id === CLIENT);
  assert.equal(out.body.from_chat_id, String(GROUP)); assert.equal(out.body.message_id, replyId);
  await saw('setMessageReaction', b => b.message_id === replyId);
});

test('ответ клиенту, который заблокировал бота, не теряется молча', async () => {
  db.prepare('insert into tg_clients (chat_id, name) values (555, ?)').run('Ушедший'); db.prepare('insert into tg_map (msg_id, chat_id) values (5550, 555)').run();
  groupMsg('ау', { reply_to_message: { message_id: 5550 } });
  assert.match((await saw('sendMessage', b => /Не доставлено клиенту/.test(b.text))).body.text, /blocked/);
});

test('магазин ходит через сервис: свой ключ, настоящая группа, свои нажатия и сообщения', async () => {
  const hub = (key, method, body) => post(`/tg/bot${key}/${method}`, body);
  assert.equal((await hub('wrong', 'sendMessage', { chat_id: 'hub', text: 'x' })).status, 404);
  assert.equal((await hub(HUB, 'sendMessage', { chat_id: 'hub', text: 'Заказ EK-1' })).data.ok, true);
  assert.equal((await saw('sendMessage', b => b.text === 'Заказ EK-1')).body.chat_id, String(GROUP));
  await hub(HUB, 'setMyCommands', { commands: [{ command: 'orders', description: 'Заказы' }] });
  assert.deepEqual((await saw('setMyCommands')).body.scope, { type: 'chat', chat_id: String(GROUP) });
  assert.equal((await hub(HUB, 'getChat', {})).data.ok, false);

  const first = updateId;
  push({ callback_query: { id: 's1', from: MANAGER, data: 'st:EK-1:paid', message: { message_id: 1, chat: { id: GROUP } } } });
  groupMsg('/orders');
  push({ callback_query: { id: 's2', from: { id: 9 }, data: 'st:EK-1:paid', message: { message_id: 1, chat: { id: -5 } } } });
  await saw('answerCallbackQuery', b => b.callback_query_id === 's2' && b.text === 'Нет доступа');
  const got = (await hub(HUB, 'getUpdates', { offset: first, timeout: 1 })).data.result;
  assert.deepEqual(got.map(u => u.update_id), [first, first + 1]);
  assert.equal(got[0].callback_query.message.chat.id, 'hub'); assert.equal(got[1].message.text, '/orders');
  assert.deepEqual((await hub(HUB, 'getUpdates', { offset: first + 2, timeout: 0 })).data.result, []);
});

test('группа стала супергруппой: новый номер запоминается', async () => {
  groupMsg('', { migrate_to_chat_id: -1009999 });
  for (let i = 0; i < 50 && !db.prepare("select value from meta where key = 'chat'").get(); i++) await new Promise(r => setTimeout(r, 20));
  assert.equal(db.prepare("select value from meta where key = 'chat'").get().value, '-1009999');
  const id = (await lead({ contact: 'after@example.com' })).data.id;
  assert.equal((await saw('sendMessage', b => b.text.includes(`Заявка #${id}`))).body.chat_id, '-1009999');
});
