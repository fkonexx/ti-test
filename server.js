// ============================================================
//  ЧОТИРИ ІМПЕРІЇ 10.1 — сервер (мережа, кімнати, акаунти)
//  Уся ігрова логіка — у game.js
// ============================================================
const express = require('express');
const http = require('http');
const path = require('path');
const { Server } = require('socket.io');
const bcrypt = require('bcryptjs');
const db = require('./db');
const G = require('./game');
const Bots = require('./bots');

const app = express();
app.use(express.static(__dirname, { setHeaders(res, p) { if (/[\\/](assets|music|sprites)[\\/]/.test(p)) res.setHeader('Cache-Control', 'public, max-age=604800'); else res.setHeader('Cache-Control', 'no-cache'); } }));
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'index.html')));
app.get('/sprites.json', (req, res) => { let l = []; try { l = require('fs').readdirSync(path.join(__dirname, 'assets')); } catch (e) {} res.setHeader('Cache-Control', 'no-cache'); res.json(l); });   // які малюнки є — клієнт не просить відсутніх
app.get('/info.json', (req, res) => { res.setHeader('Cache-Control', 'no-cache'); res.json(G.info()); });   // числа для розділу «Інформація»
app.get('/health', (req, res) => res.send('ok'));
const server = http.createServer(app);
const io = new Server(server, { perMessageDeflate: { threshold: 1024 } });

const { W, H, COLORS, TICK_MS } = G;
const DEBUG_CODE = 'LNQ247';
const rooms = {};
function makeCode() { const s = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let c = ''; for (let i = 0; i < 6; i++) c += s[Math.floor(Math.random() * s.length)]; return c; }
function newRoomCode() { let c; do { c = makeCode(); } while (rooms[c]); return c; }
function newKey() { return Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 6); }

function startPayload(room, extra) { const s = room.state; return Object.assign({ W, H, biomes: s.biomes, terr: Array.from(s.terr, v => v === 5 ? 3 : v), wt: s.wt, mode: s.mode, mod: s.mod, tree: s.tree || null, cycle: s.cycle, peace: Math.round(s.peace + s.t) }, extra || {}); }
function initRoomGame(room, opts) {
  room.state = G.initGame(room.players.map(p => p.index), Object.assign({ mode: room.mode, mod: room.mod }, opts));
  for (const p of room.players) if (p.bot) Bots.attach(room.state, p.index, p.bot);
  if (room.debug) room.state.sandbox = true;
  room.lastGrid = {}; room.debugFog = false;
}
function runLoop(room) {
  if (room.loop) clearInterval(room.loop);
  room.loop = setInterval(() => tick(room), TICK_MS);
}
function recomputePause(room) {
  if (!room.pauseReqs) room.pauseReqs = new Set();
  const ids = [...new Set(room.players.filter(p => p.connected && !String(p.id).startsWith('BOT')).map(p => p.id))];
  room.pauseTotal = ids.length; room.pauseVotes = ids.filter(id => room.pauseReqs.has(id)).length;
  room.paused = ids.length > 0 && ids.every(id => room.pauseReqs.has(id));
}
function tick(room) {
  const s = room.state; if (!s || s.winner !== null) return;
  if (room.leavePauseUntil && Date.now() >= room.leavePauseUntil) room.leavePauseUntil = null;
  if (room.paused || (room.leavePauseUntil && Date.now() < room.leavePauseUntil)) { broadcast(room); return; }
  const n = room.speed || 1;
  for (let k = 0; k < n && s.winner === null; k++) { s.fx = k === 0 ? [] : s.fx; G.step(s); if (room.hasBots) Bots.step(s); }
  if (s.winner !== null) return finishGame(room, s.winner);
  if (room.hasBots && !humans(room).some(p => { const q = G.playerOf(s, p.index); return q && q.alive; })) return finishGame(room, G.chooseWinner(s));   // лишилися самі боти — не змушуємо чекати
  broadcast(room);
}
function sendState(sock, room, o, full, key) {
  const s = room.state; const vis = full ? null : G.visibleCells(s, o);
  if (!full) G.checkDiscovery(s, o, vis);
  const ent = G.serialize(s, o, full, vis);
  const gb = room._gbuf || (room._gbuf = {}); const pair = gb[key] || (gb[key] = [new Int8Array(W * H), new Int8Array(W * H)]);
  const g = G.gridFor(s, o, full, vis, pair[0]); pair[0] = pair[1]; pair[1] = g;
  const last = room.lastGrid[key];
  if (!last) ent.gridFull = Array.from(g); else { const diff = []; for (let i = 0; i < g.length; i++) if (g[i] !== last[i]) diff.push(i, g[i]); ent.gridDiff = diff; }
  room.lastGrid[key] = g;
  const lp = room.leavePauseUntil ? Math.max(0, Math.ceil((room.leavePauseUntil - Date.now()) / 1000)) : 0;
  ent.leavePause = lp; ent.paused = !!(room.paused || lp > 0); ent.pauseVotes = room.pauseVotes || 0; ent.pauseTotal = room.pauseTotal || 0; ent.iPaused = !!(room.pauseReqs && room.pauseReqs.has(sock.id));
  sock.emit('state', ent);
}
function broadcast(room) {
  const s = room.state; if (!s) return;
  if (room.debug) { const sock = io.sockets.sockets.get(room.host); if (sock) sendState(sock, room, sock.data.index, !room.debugFog, 'd'); return; }
  for (const p of room.players) { const sock = io.sockets.sockets.get(p.id); if (sock) sendState(sock, room, p.index, false, p.index); }
}
function thin(a, n) { if (a.length <= n) return a; const o = []; for (let i = 0; i < n; i++) o.push(a[Math.round(i * (a.length - 1) / (n - 1))]); return o; }
function finishGame(room, winner) {
  const s = room.state; if (!s) return; s.winner = winner; if (room.loop) { clearInterval(room.loop); room.loop = null; }
  broadcast(room); io.to(room.code).emit('gameOver', { winner, mode: s.mode, mod: s.mod, stats: G.buildStats(s), tutorial: !!room.tutorial, time: Math.floor(s.t), names: Object.fromEntries((room.players || []).filter(p => p.name).map(p => [p.index, p.name])), hist: thin(s.hist || [], 80) });
  if (!room.debug && !room.tutorial && humans(room).length > 1) saveMatchStats(room, winner);
}
function saveMatchStats(room, winner) {
  const s = room.state; const st = G.buildStats(s); const dur = Math.floor(s.t); const nPlayers = room.players.filter(p => p.userId).length;
  for (const p of room.players) {
    if (!p.userId) continue;
    const es = st.find(x => x.index === p.index) || {}; const won = p.index === winner, draw = winner === -1;
    db.api().addStats(p.userId, { games: 1, wins: won ? 1 : 0, losses: won || draw ? 0 : 1, draws: draw ? 1 : 0, kills: es.kills || 0, made: es.made || 0, built: es.built || 0, razed: es.razed || 0, gathered: Math.floor(es.gathered || 0), best_guild: es.guildLevel || 0 }).catch(() => {});
    db.api().addMatch(p.userId, { result: won ? 'win' : draw ? 'draw' : 'loss', duration: dur, players: nPlayers, kills: es.kills || 0, color: p.color }).catch(() => {});
  }
}
function broadcastLobby(room) { io.to(room.code).emit('lobby', { mode: room.mode || 'classic', mod: room.quick ? null : room.mod || null, modPick: room.modPick || 'random', quick: !!room.quick, code: room.code, host: room.host, started: room.started, players: room.players.map(p => ({ index: p.index, color: p.color, name: p.name, connected: p.connected, id: p.id, userId: p.userId || null, ready: !!p.ready, bot: p.bot || null })) }); }
function humans(room) { return room.players.filter(p => !p.bot && !String(p.id).startsWith('BOT')); }
// після зміни складу: номер, колір і прив'язка кожного гравця
function reindex(room) { room.players.forEach((p, i) => { p.index = i; p.color = COLORS[i]; const k = io.sockets.sockets.get(p.id); if (k) k.data.index = i; }); }
function startRoom(room) {
  room.hasBots = room.players.some(p => p.bot);
  initRoomGame(room); room.started = true;
  io.to(room.code).emit('gameStarted', startPayload(room));
  runLoop(room); broadcastLobby(room);
}
function maybeStart(room) {
  if (room.started || room.debug) return;
  if (room.players.length < 2) return;
  if (!room.players.every(p => p.connected && p.ready)) return;
  startRoom(room);
}
function leaveCurrentRoom(socket) {
  { const r0 = rooms[socket.data.room]; if (r0 && r0.pauseReqs) { r0.pauseReqs.delete(socket.id); recomputePause(r0); } }
  const code = socket.data.room; socket.data.room = null;
  if (!code) return; const room = rooms[code]; if (!room) return; socket.leave(code);
  if (room.debug || room.tutorial) { if (room.loop) clearInterval(room.loop); delete rooms[code]; return; }
  if (!room.started) {
    room.players = room.players.filter(p => p.id !== socket.id);
    reindex(room);
    if (humans(room).length === 0) { if (room.loop) clearInterval(room.loop); delete rooms[code]; return; }
    if (room.host === socket.id) room.host = humans(room)[0].id; broadcastLobby(room); maybeStart(room);
  } else {
    const p = room.players.find(pp => pp.id === socket.id); if (p) { p.connected = false; p.left = true; }
    if (!room.leavePauseUsed && room.state && room.state.winner === null && humans(room).some(pp => pp.connected)) { room.leavePauseUsed = true; room.leavePauseUntil = Date.now() + 5 * 60 * 1000; }
    if (humans(room).every(pp => !pp.connected) && room.hasBots && room.state && room.state.winner === null) {   // бій із ботами чекає на гравця 5 хвилин
      if (room.loop) { clearInterval(room.loop); room.loop = null; } clearTimeout(room.grave); room.grave = setTimeout(() => { if (rooms[code] === room && !humans(room).some(pp => pp.connected)) delete rooms[code]; }, 5 * 60 * 1000);
    } else if (humans(room).every(pp => !pp.connected)) { if (room.loop) clearInterval(room.loop); delete rooms[code]; } else broadcastLobby(room);
  }
}
function startDebug(socket) {
  leaveCurrentRoom(socket);
  const code = newRoomCode(); const room = { code, host: socket.id, started: false, players: [], state: null, loop: null, debug: true }; rooms[code] = room;
  for (let i = 0; i < 4; i++) room.players.push({ id: socket.id, name: 'Імперія ' + (i + 1), index: i, color: COLORS[i], connected: true, ready: false });
  socket.data.room = code; socket.data.index = 0; socket.data.debug = true; socket.join(code);
  socket.emit('joined', { code, index: 0, color: COLORS[0], host: true, debug: true });
  broadcastLobby(room);
}
function startDebugGame(room) {
  const socket = io.sockets.sockets.get(room.host); if (!socket) return;
  initRoomGame(room); room.started = true;
  socket.emit('gameStarted', startPayload(room, { debug: true }));
  runLoop(room); broadcastLobby(room);
}
// навчання: 1 на 1 проти тихої бази, швидкість ×2, досвід ×2, зиму вмикає крок навчання
function startTutorial(socket, name) {
  leaveCurrentRoom(socket);
  const code = newRoomCode(); const room = { code, host: socket.id, started: false, players: [], state: null, loop: null, tutorial: true, speed: 2 }; rooms[code] = room;
  room.players.push({ id: socket.id, name: (name || 'Ти').slice(0, 16), index: 0, color: COLORS[0], connected: true });
  room.players.push({ id: 'BOT_' + code, name: 'Тренувальна база', index: 1, color: COLORS[1], connected: false });
  socket.data.room = code; socket.data.index = 0; socket.data.debug = false; socket.join(code);
  initRoomGame(room, { tutorial: true, peace: 0, xpMul: 2, winter: { w: 1e9, b: 2e9, c: 3e9 }, bots: [1] }); room.started = true;
  socket.emit('joined', { code, index: 0, color: COLORS[0], host: true });
  socket.emit('gameStarted', startPayload(room, { tutorial: true }));
  runLoop(room);
}

// 10.0: режим кімнати. Випадкову особливість долини визначаємо одразу, щоб її було видно ще до старту
function applyMode(room, mode, mod) {
  room.mode = G.MODES.includes(mode) ? mode : 'classic'; room.modPick = room.mode === 'valley' && G.MODS.includes(mod) ? mod : 'random';
  if (room.mode !== 'valley') room.mod = null; else if (room.modPick !== 'random') room.mod = room.modPick; else { let k; do { k = G.MODS[Math.floor(Math.random() * G.MODS.length)]; } while (k === room.mod); room.mod = k; }
}

let onlineCount = 0;
function publicRoomsInfo() {
  return Object.values(rooms).filter(r => r.public).map(r => ({
    code: r.code, players: [...new Set(r.players.filter(p => p.connected && !String(p.id).startsWith('BOT')).map(p => p.id))].length,
    max: 4, mode: r.mode || 'classic', mod: r.quick ? null : r.mod || null, started: !!r.started, elapsed: (r.started && r.state) ? Math.floor(r.state.t) : 0, host: (r.players[0] && r.players[0].name) || 'Гравець'
  }));
}
io.on('connection', (socket) => {
  onlineCount++; io.emit('online', onlineCount); socket.emit('online', onlineCount);
  socket.on('listRooms', () => socket.emit('roomList', publicRoomsInfo()));

  const validUser = u => typeof u === 'string' && /^[A-Za-z0-9_]{3,16}$/.test(u);
  async function doAuth(u, fresh) { socket.data.userId = u.id; socket.data.nick = u.nickname; const matches = await db.api().getMatches(u.id, 15).catch(() => []); socket.emit('authOk', { token: db.signToken(u.id), profile: db.publicProfile(u), matches, fresh: !!fresh }); }
  socket.on('register', async ({ username, password, nickname } = {}) => {
    try {
      username = (username || '').trim(); nickname = (nickname || '').trim().slice(0, 16) || username;
      if (!validUser(username)) return socket.emit('authErr', 'Логін: 3–16 символів (літери, цифри, _)');
      if (typeof password !== 'string' || password.length < 4) return socket.emit('authErr', 'Пароль: щонайменше 4 символи');
      const hash = bcrypt.hashSync(password, 8);
      const u = await db.api().createUser(username, hash, nickname);
      doAuth(u, true);
    } catch (e) { socket.emit('authErr', e && e.dup ? 'Такий логін уже зайнятий' : 'Помилка реєстрації'); }
  });
  socket.on('login', async ({ username, password } = {}) => {
    try {
      const u = await db.api().getByUsername((username || '').trim());
      if (!u || !bcrypt.compareSync(password || '', u.password_hash)) return socket.emit('authErr', 'Невірний логін або пароль');
      doAuth(u);
    } catch (e) { socket.emit('authErr', 'Помилка входу'); }
  });
  socket.on('authToken', async ({ token } = {}) => {
    const id = db.verifyToken(token); if (!id) return socket.emit('authErr', '');
    const u = await db.api().getById(id).catch(() => null); if (!u) return socket.emit('authErr', '');
    doAuth(u);
  });
  socket.on('logout', () => { socket.data.userId = null; socket.data.nick = null; });
  socket.on('setNick', async ({ nickname } = {}) => { if (!socket.data.userId) return; const nn = (nickname || '').trim().slice(0, 16); if (!nn) return; await db.api().setNickname(socket.data.userId, nn).catch(() => {}); socket.data.nick = nn; const u = await db.api().getById(socket.data.userId).catch(() => null); if (u) socket.emit('profileSelf', db.publicProfile(u)); });
  socket.on('getProfile', async ({ id } = {}) => { const u = await db.api().getById(+id).catch(() => null); if (!u) return; const matches = await db.api().getMatches(u.id, 10).catch(() => []); socket.emit('profileView', { profile: db.publicProfile(u), matches }); });
  socket.on('getLeaderboard', async () => { const list = await db.api().leaderboard(20).catch(() => []); const me = socket.data.userId ? await db.api().rankOf(socket.data.userId).catch(() => null) : null; socket.emit('leaderboard', { list, me }); });
  socket.on('enterTest', () => startDebug(socket));
  socket.on('startTutorial', ({ name } = {}) => startTutorial(socket, name));
  socket.on('createRoom', ({ name, isPublic, quick, mode, mod } = {}) => {
    leaveCurrentRoom(socket);
    const code = newRoomCode(); const room = { code, host: socket.id, started: false, players: [], state: null, loop: null, public: !!isPublic, quick: !!quick }; rooms[code] = room; applyMode(room, mode, mod);
    room.players.push({ id: socket.id, userId: socket.data.userId || null, rejoinKey: newKey(), name: (socket.data.nick || name || 'Гравець 1').slice(0, 16), index: 0, color: COLORS[0], connected: true, ready: false });
    socket.data.room = code; socket.data.index = 0; socket.data.debug = false; socket.join(code);
    socket.emit('joined', { code, index: 0, color: COLORS[0], host: true, rejoinKey: room.players[0].rejoinKey }); broadcastLobby(room);
  });
  socket.on('joinRoom', ({ code, name } = {}) => {
    code = (code || '').toUpperCase().trim(); leaveCurrentRoom(socket);
    if (code === DEBUG_CODE) return startDebug(socket);
    const room = rooms[code];
    if (!room) return socket.emit('errorMsg', 'Кімнату не знайдено');
    const bot = room.players.filter(p => p.bot && (!room.started || (room.state && room.state.winner === null && G.playerOf(room.state, p.index).alive))).pop();
    if (room.started && !bot) return socket.emit('errorMsg', 'Гра вже почалась');
    if (bot) {   // гравець сідає на місце бота — і до старту, і посеред бою
      Object.assign(bot, { id: socket.id, userId: socket.data.userId || null, rejoinKey: newKey(), name: (socket.data.nick || name || ('Гравець ' + (bot.index + 1))).slice(0, 16), connected: true, ready: false, bot: null });
      socket.data.room = code; socket.data.index = bot.index; socket.data.debug = false; socket.join(code);
      socket.emit('joined', { code, index: bot.index, color: bot.color, host: false, rejoinKey: bot.rejoinKey });
      if (room.started) { Bots.detach(room.state, bot.index); delete room.lastGrid[bot.index]; recomputePause(room); clearTimeout(room.grave); if (!room.loop) runLoop(room); socket.emit('gameStarted', startPayload(room)); }
      return broadcastLobby(room);
    }
    if (room.players.length >= 4) return socket.emit('errorMsg', 'Кімната повна (макс. 4)');
    const index = room.players.length;
    const rk = newKey(); room.players.push({ id: socket.id, userId: socket.data.userId || null, rejoinKey: rk, name: (socket.data.nick || name || ('Гравець ' + (index + 1))).slice(0, 16), index, color: COLORS[index], connected: true, ready: false });
    socket.data.room = code; socket.data.index = index; socket.data.debug = false; socket.join(code);
    socket.emit('joined', { code, index, color: COLORS[index], host: room.host === socket.id, rejoinKey: rk }); broadcastLobby(room);
  });
  // боти: додає, прибирає і змінює рівень господар кімнати
  const botRoom = () => { const r = rooms[socket.data.room]; return r && r.host === socket.id && !r.started && !r.debug ? r : null; };
  socket.on('addBot', () => {
    const room = botRoom(); if (!room || room.players.length >= 4) return; const used = room.players.map(p => p.name), names = Bots.NAMES.filter(n => !used.includes(n)), index = room.players.length;
    for (const p of humans(room)) p.ready = false;
    room.players.push({ id: 'BOT_' + newKey(), bot: room.botLvl || 'normal', name: names[Math.floor(Math.random() * names.length)], index, color: COLORS[index], connected: true, ready: true }); broadcastLobby(room);
  });
  socket.on('botLevel', ({ id } = {}) => { const room = botRoom(), p = room && room.players.find(q => q.bot && q.id === id); if (!p) return; const L = Object.keys(Bots.LEVELS); p.bot = room.botLvl = L[(L.indexOf(p.bot) + 1) % L.length]; broadcastLobby(room); });
  socket.on('kickBot', ({ id } = {}) => { const room = botRoom(); if (!room || !room.players.some(q => q.bot && q.id === id)) return; room.players = room.players.filter(q => q.id !== id); reindex(room); broadcastLobby(room); });
  socket.on('setMode', ({ mode, mod } = {}) => {
    const room = rooms[socket.data.room]; if (!room || room.host !== socket.id || room.started || room.quick) return;
    applyMode(room, mode, mod); for (const p of humans(room)) p.ready = false; broadcastLobby(room);
  });
  socket.on('setReady', ({ ready } = {}) => {
    const room = rooms[socket.data.room]; if (!room || room.started) return;
    const p = room.players.find(pp => pp.id === socket.id); if (!p) return;
    p.ready = (ready === undefined) ? !p.ready : !!ready;
    broadcastLobby(room); maybeStart(room);
  });
  socket.on('startGame', () => {
    const room = rooms[socket.data.room];
    if (!room || room.host !== socket.id || room.started) return;
    if (room.debug) return startDebugGame(room);
    if (room.players.length < 2) return socket.emit('errorMsg', 'Потрібно щонайменше 2 гравці');
    startRoom(room);
  });
  socket.on('switchEmpire', () => { if (!socket.data.debug) return; const room = rooms[socket.data.room]; if (!room) return; socket.data.index = (socket.data.index + 1) % room.players.length; room.lastGrid = {}; socket.emit('empireSwitched', { index: socket.data.index, color: COLORS[socket.data.index] }); });
  socket.on('toggleFog', () => { if (!socket.data.debug) return; const room = rooms[socket.data.room]; if (!room) return; room.debugFog = !room.debugFog; room.lastGrid = {}; socket.emit('fogToggled', { on: room.debugFog }); });
  socket.on('debugEnd', () => { if (!socket.data.debug) return; const room = rooms[socket.data.room]; if (!room || !room.state) return; finishGame(room, G.chooseWinner(room.state)); });
  socket.on('debugGrant', () => { if (!socket.data.debug) return; const room = rooms[socket.data.room]; if (!room || !room.state) return; const p = G.playerOf(room.state, socket.data.index); if (!p) return; for (const k of ['wood', 'stone', 'food', 'gold']) p.res[k] = Math.max(p.res[k], 500); G.addXP(room.state, p, 1000); });
  socket.on('debugTime', () => { if (!socket.data.debug) return; const room = rooms[socket.data.room]; if (!room || !room.state) return; room.state.t += 300; room.state.peace = 0; });

  socket.on('command', (cmd) => {
    const room = rooms[socket.data.room]; if (!room || !room.started || !room.state || room.state.winner !== null) return;
    if (room.paused || (room.leavePauseUntil && Date.now() < room.leavePauseUntil)) return;
    try { G.command(room.state, socket.data.index, cmd); } catch (e) { console.error('command', e); }
  });
  socket.on('pingCheck', (ts) => socket.emit('pongCheck', ts));
  socket.on('leaveRoom', () => leaveCurrentRoom(socket));
  socket.on('rejoinRoom', ({ code, rejoinKey } = {}) => {
    const room = rooms[(code || '').toUpperCase()];
    if (!room || !room.started || !room.state || room.state.winner !== null) return socket.emit('errorMsg', 'Бій уже завершився');
    const p = room.players.find(pp => pp.rejoinKey === rejoinKey);
    if (!p) return socket.emit('errorMsg', 'Не вдалося повернутися до бою');
    leaveCurrentRoom(socket);
    p.id = socket.id; p.connected = true; p.left = false;
    socket.data.room = room.code; socket.data.index = p.index; socket.data.debug = false; socket.join(room.code);
    if (room.pauseReqs) { room.pauseReqs.delete(socket.id); recomputePause(room); }
    room.leavePauseUntil = null; delete room.lastGrid[p.index]; clearTimeout(room.grave); if (!room.loop) runLoop(room);
    socket.emit('joined', { code: room.code, index: p.index, color: p.color, host: room.host === socket.id, rejoinKey: p.rejoinKey });
    socket.emit('gameStarted', startPayload(room));
    broadcastLobby(room);
  });
  socket.on('chat', ({ text } = {}) => {
    const room = rooms[socket.data.room]; if (!room || !room.started) return;
    text = (typeof text === 'string' ? text : '').trim().slice(0, 200); if (!text) return;
    const rp = room.players.find(pp => pp.index === socket.data.index);
    const name = (socket.data.nick || (rp && rp.name) || 'Гравець').slice(0, 16);
    io.to(room.code).emit('chatMsg', { name, color: rp ? rp.color : 'red', text, at: Date.now() });
  });
  socket.on('pauseToggle', () => { const room = rooms[socket.data.room]; if (!room || !room.started) return; if (!room.pauseReqs) room.pauseReqs = new Set(); if (room.pauseReqs.has(socket.id)) room.pauseReqs.delete(socket.id); else room.pauseReqs.add(socket.id); recomputePause(room); });
  socket.on('disconnect', () => { leaveCurrentRoom(socket); onlineCount = Math.max(0, onlineCount - 1); io.emit('online', onlineCount); });
});

const PORT = process.env.PORT || 3000;
db.init().catch(e => console.error('db init', e));
server.listen(PORT, () => console.log('Чотири Імперії 10.1 — сервер на порту ' + PORT));
