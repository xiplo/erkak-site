// Проверка единой группы заявок: node --test server/leads.test.mjs
// Настоящий Telegram не нужен: сервис запускается с подставным API, который записывает все вызовы.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import crypto from 'node:crypto';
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
const CODE = String(parseInt(crypto.createHmac('sha256', TOKEN).update('erkak-setup').digest('hex').slice(0, 8), 16) % 1_000_000).padStart(6, '0');

let server, mock, db;
const calls = [], updates = [];
let msgId = 1000, updateId = 1, failTopics = false;
const push = u => updates.push({ update_id: updateId++, ...u });
const groupMsg = (text, extra = {}) => push({ message: { message_id: msgId++, chat: { id: GROUP, type: 'supergroup', is_forum: true }, from: MANAGER, text, ...extra } });
const clientMsg = (text, extra = {}) => push({ message: { message_id: msgId++, chat: { id: CLIENT, type: 'private' }, from: { id: CLIENT, first_name: 'Иван', username: 'ivan', language_code: 'de' }, text, ...extra } });
const saw = async (method, pred = () => true, ms = 3000) => {
  for (const end = Date.now() + ms; Date.now() < end;) { const c = calls.find(c => c.method === method && !c.seen && pred(c.body)); if (c) { c.seen = true; return c; } await new Promise(r => setTimeout(r, 20)); }
  assert.fail(`не дождались ${method}; были: ${calls.filter(c => !c.seen).map(c => c.method).join(', ') || 'ничего'}`);
};
const quiet = async (method, pred = () => true, ms = 300) => { await new Promise(r => setTimeout(r, ms)); assert.equal(calls.filter(c => c.method === method && !c.seen && pred(c.body)).length, 0, `лишний вызов ${method}`); };
const post = async (url, body) => { const r = await fetch(BASE + url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }); return { status: r.status, data: await r.json() }; };
const lead = over => post('/api/lead', { type: 'tour', tour: 'pro-gt', tourTitle: 'GT Pro', contact: '+66 80 000 00 00', name: 'Тест', lang: 'en', page: '/en/fishing/pro-gt/', ...over });
const thread = key => +db.prepare('select value from meta where key = ?').get(key).value;

before(async () => {
  mock = http.createServer((req, res) => {
    let raw = ''; req.on('data', c => raw += c); req.on('end', async () => {
      const method = req.url.split('/').pop(), body = raw ? JSON.parse(raw) : {};
      assert.ok(req.url.startsWith(`/bot${TOKEN}/`), 'сервис ходит в Telegram со своим токеном');
      const reply = result => { res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify(result)); };
      if (method === 'getUpdates') {
        for (let i = 0; i < 10 && !updates.some(u => u.update_id >= (body.offset || 0)); i++) await new Promise(r => setTimeout(r, 20));
        return reply({ ok: true, result: updates.filter(u => u.update_id >= (body.offset || 0)) });
      }
      calls.push({ method, body });
      if (method === 'getMe') return reply({ ok: true, result: { username: 'erkak_test_bot' } });
      if (method === 'createForumTopic') return reply(failTopics ? { ok: false, description: 'not enough rights' } : { ok: true, result: { message_thread_id: 100 + calls.filter(c => c.method === method).length } });
      if (method === 'copyMessage' && body.chat_id === 555) return reply({ ok: false, description: 'bot was blocked by the user' });
      reply({ ok: true, result: { message_id: msgId++ } });
    });
  });
  await new Promise(r => mock.listen(TG_PORT, '127.0.0.1', r));
  server = spawn(process.execPath, [path.join(HERE, 'leads.mjs')], { stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, PORT: String(PORT), DATA_DIR: TMP, TELEGRAM_BOT_TOKEN: TOKEN, TELEGRAM_API: `http://127.0.0.1:${TG_PORT}`, TG_HUB_KEY: HUB, TICK_MS: '150', REMIND_MIN: '15', DIGEST_HOUR: '25', TG_PAUSE_MS: '0', NODE_NO_WARNINGS: '1', LEADS_TG_CHAT: '', STATIC_DIR: '' } });
  server.stderr.on('data', d => { const t = String(d); if (!/telegram (createForumTopic|copyMessage)|группа заявок не привязана/.test(t)) process.stderr.write(t); });
  await new Promise(r => server.stdout.on('data', d => String(d).includes('erkak-leads') && r()));
  db = new DatabaseSync(path.join(TMP, 'leads.db'));
});
after(() => { server?.kill(); mock?.close(); db?.close(); fs.rmSync(TMP, { recursive: true, force: true }); });

test('заявка до привязки группы сохраняется и ждёт', async () => {
  const r = await lead({ contact: 'early@example.com', tourTitle: 'Ранняя' });
  assert.equal(r.status, 200);
  await quiet('sendMessage');
  assert.equal(db.prepare('select tg_msg from leads where id = ?').get(r.data.id).tg_msg, null);
  db.prepare("update leads set created_at = strftime('%Y-%m-%dT%H:%M:%fZ','now','-3 days') where id = ?").run(r.data.id);
  db.prepare("insert into leads (type, tour, contact, lang, created_at) values ('waitlist', 'sober-retreat', '@old', 'ru', strftime('%Y-%m-%dT%H:%M:%fZ','now','-30 days'))").run();   // заявка из времён до единой группы: текста карточки нет
  assert.equal((await (await fetch(BASE + '/api/health')).json()).telegram, false);
});

test('привязка: неверный код отклоняется, верный создаёт темы и досылает пропущенные заявки', async () => {
  groupMsg('/setup 000000');
  await saw('sendMessage', b => b.chat_id === GROUP && /Код не подошёл/.test(b.text));
  failTopics = true; groupMsg(`/setup ${CODE}`);
  await saw('sendMessage', b => /создать не удалось/.test(b.text) && /Управление темами/.test(b.text));
  failTopics = false; calls.length = 0; groupMsg(`/setup ${CODE}`);
  await saw('sendMessage', b => /Группа привязана/.test(b.text) && /Заявки сайта/.test(b.text));
  assert.deepEqual(calls.filter(c => c.method === 'createForumTopic').map(c => c.body.name), ['Заявки сайта', 'Сообщения боту', 'Заказы магазина']);
  const card = await saw('sendMessage', b => /Заявка #1/.test(b.text));
  assert.equal(card.body.message_thread_id, thread('thread_leads')); assert.match(card.body.text, /early@example\.com/); assert.match(card.body.text, /Получена: \d{4}-\d\d-\d\d/);
  assert.equal(card.body.reply_markup.inline_keyboard.flat().length, 5);
  const old = await saw('sendMessage', b => /Заявка #2/.test(b.text));
  assert.match(old.body.text, /sober-retreat/); assert.match(old.body.text, /@old/); assert.match(old.body.text, /Получена: /);
  assert.match((await saw('sendMessage', b => /не дошли раньше/.test(b.text))).body.text, /Выше 2 заявки/);
  assert.ok(db.prepare('select tg_msg from leads where id = 1').get().tg_msg > 0);
  assert.equal((await (await fetch(BASE + '/api/health')).json()).telegram, true);
});

test('заявка с сайта: карточка в теме, кнопка статуса правит карточку и базу, чужой чат не пускается', async () => {
  const r = await lead({}), id = r.data.id;
  const card = await saw('sendMessage', b => b.text.includes(`Заявка #${id}`));
  assert.equal(card.body.chat_id, String(GROUP)); assert.equal(card.body.message_thread_id, thread('thread_leads'));
  assert.match(card.body.text, /GT Pro/); assert.match(card.body.text, /Ответить в течение 15 минут/);
  const tgMsg = db.prepare('select tg_msg from leads where id = ?').get(id).tg_msg;
  push({ callback_query: { id: 'c1', from: MANAGER, data: `L:${id}:contacted`, message: { message_id: tgMsg, chat: { id: GROUP } } } });
  const edit = await saw('editMessageText', b => b.message_id === tgMsg);
  assert.match(edit.body.text, /Статус:<\/b> в работе · @manager/); assert.doesNotMatch(edit.body.text, /в течение 15 минут/);
  assert.ok(!edit.body.reply_markup.inline_keyboard.flat().some(b => b.callback_data.endsWith(':contacted')));
  await saw('answerCallbackQuery', b => /в работе/.test(b.text));
  assert.deepEqual({ ...db.prepare('select status, owner from leads where id = ?').get(id) }, { status: 'contacted', owner: '@manager' });
  push({ callback_query: { id: 'c2', from: { id: 9 }, data: `L:${id}:lost`, message: { message_id: 1, chat: { id: -5 } } } });
  await saw('answerCallbackQuery', b => b.text === 'Нет доступа');
  assert.equal(db.prepare('select status from leads where id = ?').get(id).status, 'contacted');
  push({ callback_query: { id: 'c3', from: MANAGER, data: `L:${id}:done`, message: { message_id: tgMsg, chat: { id: GROUP } } } });
  assert.deepEqual((await saw('editMessageText')).body.reply_markup.inline_keyboard.flat().map(b => b.callback_data), [`L:${id}:contacted`]);
});

test('личка с ботом: приветствие на языке ссылки, сообщение уходит в тему, ответ сотрудника — клиенту', async () => {
  clientMsg('/start ru_pro-gt');
  assert.match((await saw('sendMessage', b => b.chat_id === CLIENT)).body.text, /^Здравствуйте! Это ERKAK/);
  await quiet('copyMessage');
  clientMsg('Сколько стоит на двоих?');
  const head = await saw('sendMessage', b => /Иван/.test(b.text));
  assert.equal(head.body.message_thread_id, thread('thread_inbox')); assert.match(head.body.text, /@ivan · RU · со страницы: pro-gt · заявка #\d+/);
  const copy = await saw('copyMessage', b => b.from_chat_id === CLIENT);
  assert.equal(copy.body.chat_id, String(GROUP)); assert.equal(copy.body.message_thread_id, thread('thread_inbox'));
  const row = db.prepare("select * from leads where type = 'chat'").get();
  assert.equal(row.contact, '@ivan'); assert.equal(row.channel, 'telegram'); assert.equal(row.status, 'new'); assert.equal(row.summary, 'Сколько стоит на двоих?');
  clientMsg('И ещё вопрос'); await saw('copyMessage', b => b.from_chat_id === CLIENT);
  await quiet('sendMessage', b => /Иван/.test(b.text));   // вторая шапка подряд не нужна
  assert.equal(db.prepare("select count(*) n from leads where type = 'chat'").get().n, 1, 'одна переписка — одна заявка');

  const copied = db.prepare('select msg_id from tg_map where chat_id = ? order by msg_id desc').get(CLIENT).msg_id, inbox = thread('thread_inbox');
  groupMsg('между собой, не клиенту', { message_thread_id: inbox, reply_to_message: { message_id: inbox } });
  await quiet('copyMessage');
  const replyId = msgId; groupMsg('На двоих 24 000 бат', { message_thread_id: inbox, reply_to_message: { message_id: copied } });
  const out = await saw('copyMessage', b => b.chat_id === CLIENT);
  assert.equal(out.body.from_chat_id, String(GROUP)); assert.equal(out.body.message_id, replyId);
  await saw('setMessageReaction', b => b.message_id === replyId);
  assert.deepEqual({ ...db.prepare("select status, owner from leads where type = 'chat'").get() }, { status: 'contacted', owner: '@manager' });
});

test('ответ клиенту, который заблокировал бота, не теряется молча', async () => {
  db.prepare('insert into tg_clients (chat_id, name) values (555, ?)').run('Ушедший'); db.prepare('insert into tg_map (msg_id, chat_id) values (5550, 555)').run();
  groupMsg('ау', { message_thread_id: thread('thread_inbox'), reply_to_message: { message_id: 5550 } });
  assert.match((await saw('sendMessage', b => /Не доставлено клиенту/.test(b.text))).body.text, /blocked/);
});

test('магазин ходит через сервис: свой ключ, настоящая группа и тема, свои нажатия и сообщения', async () => {
  const hub = (key, method, body) => post(`/tg/bot${key}/${method}`, body);
  assert.equal((await hub('wrong', 'sendMessage', { chat_id: 'hub', text: 'x' })).status, 404);
  assert.equal((await hub(HUB, 'sendMessage', { chat_id: 'hub', text: 'Заказ EK-1' })).data.ok, true);
  const sent = await saw('sendMessage', b => b.text === 'Заказ EK-1');
  assert.equal(sent.body.chat_id, String(GROUP)); assert.equal(sent.body.message_thread_id, thread('thread_shop'));
  await hub(HUB, 'setMyCommands', { commands: [{ command: 'orders', description: 'Заказы' }] });
  assert.deepEqual((await saw('setMyCommands')).body.scope, { type: 'chat', chat_id: String(GROUP) });
  assert.equal((await hub(HUB, 'getChat', {})).data.ok, false);

  const first = updateId;
  push({ callback_query: { id: 's1', from: MANAGER, data: 'st:EK-1:paid', message: { message_id: 1, chat: { id: GROUP } } } });
  groupMsg('/orders', { message_thread_id: thread('thread_shop') });
  groupMsg('болтовня в теме сообщений', { message_thread_id: thread('thread_inbox') });
  push({ callback_query: { id: 's2', from: { id: 9 }, data: 'st:EK-1:paid', message: { message_id: 1, chat: { id: -5 } } } });
  await saw('answerCallbackQuery', b => b.callback_query_id === 's2' && b.text === 'Нет доступа');
  const got = (await hub(HUB, 'getUpdates', { offset: 0, timeout: 1 })).data.result;
  assert.deepEqual(got.map(u => u.update_id), [first, first + 1]);
  assert.equal(got[0].callback_query.message.chat.id, 'hub'); assert.equal(got[1].message.chat.id, 'hub'); assert.equal(got[1].message.text, '/orders');
  assert.deepEqual((await hub(HUB, 'getUpdates', { offset: first + 2, timeout: 0 })).data.result, []);
});

test('напоминание: новую заявку, которую никто не взял, один раз поднимают в теме', async () => {
  const id = (await lead({ contact: 'late@example.com' })).data.id;
  await saw('sendMessage', b => b.text.includes(`Заявка #${id}`));
  await quiet('sendMessage', b => /никто не взял/.test(b.text), 400);
  db.prepare("update leads set created_at = strftime('%Y-%m-%dT%H:%M:%fZ','now','-20 minutes') where id = ?").run(id);
  const ping = await saw('sendMessage', b => b.text.includes(`Заявку #${id} никто не взял`));
  assert.equal(ping.body.reply_to_message_id, db.prepare('select tg_msg from leads where id = ?').get(id).tg_msg); assert.equal(ping.body.message_thread_id, thread('thread_leads'));
  await quiet('sendMessage', b => /никто не взял/.test(b.text), 500);
});

test('роли: главный и менеджер упоминаются там, где нужно; /team и /leads', async () => {
  const cli = args => new Promise(ok => { const p = spawn(process.execPath, [path.join(HERE, 'leads.mjs'), ...args], { env: { ...process.env, DATA_DIR: TMP, NODE_NO_WARNINGS: '1' } }); let out = ''; p.stdout.on('data', d => out += d); p.on('close', code => ok({ code, out })); });
  const set = await cli(['role', 'boss', '8261834455', 'T']);
  assert.equal(set.code, 0); assert.match(set.out, /Главный: T/);
  groupMsg('/manager@erkak_test_bot');
  assert.match((await saw('sendMessage', b => /менеджер/.test(b.text))).body.text, /tg:\/\/user\?id=42/);
  groupMsg('/team');
  const t = (await saw('sendMessage', b => /Кто за что отвечает/.test(b.text))).body.text;
  assert.match(t, /Главный: T/); assert.match(t, /Менеджеры: Менеджер/);

  const id = (await lead({ contact: '+49 152 0000000', tourTitle: 'Роли' })).data.id;
  const card = await saw('sendMessage', b => b.text.includes(`Заявка #${id}`));
  assert.match(card.body.text, /в течение 15 минут · <a href="tg:\/\/user\?id=42">Менеджер<\/a>/);
  assert.doesNotMatch(card.body.text, /8261834455/, 'главного в каждой заявке не дёргаем');
  db.prepare("update leads set created_at = strftime('%Y-%m-%dT%H:%M:%fZ','now','-20 minutes') where id = ?").run(id);
  const ping = await saw('sendMessage', b => b.text.includes(`Заявку #${id} никто не взял`));
  assert.match(ping.body.text, /tg:\/\/user\?id=8261834455/); assert.match(ping.body.text, /tg:\/\/user\?id=42/);

  groupMsg('/leads');
  const list = (await saw('sendMessage', b => /Открытые заявки/.test(b.text))).body.text;
  assert.match(list, new RegExp(`#${id}</b> · новая`)); assert.match(list, /<code>\+49 152 0000000<\/code>/);
  const closed = db.prepare("select id from leads where status in ('done','lost')").all().map(r => r.id);
  assert.ok(closed.length, 'в тестах есть закрытая заявка');
  for (const c of closed) assert.doesNotMatch(list, new RegExp(`#${c}</b>`), 'закрытые заявки в список не попадают');

  groupMsg('/manager_off');
  await saw('sendMessage', b => /больше не упоминается/.test(b.text));
  const id2 = (await lead({ contact: 'x@example.com' })).data.id;
  assert.doesNotMatch((await saw('sendMessage', b => b.text.includes(`Заявка #${id2}`))).body.text, /tg:\/\/user/);
});
