// Leaderboards for Brace of Puzzles.
// Stores only: a made-up name, daily scores, running totals, friend groups and the last day played.
// Scores are worked out here from the player's moves, so a made-up score can't be sent.
import WORDS from '../words.json';

const DAY1 = Date.UTC(2026, 11, 23), TOP = 20, MIN_GAMES = 3, MAX_GROUPS = 10, MAX_MEMBERS = 50;
const dayNow = () => Math.floor((Date.now() - DAY1) / 864e5) + 1;

/* ---- the same puzzle rules as the website ---- */
const rng = seed => { let a = 2166136261; for (const c of seed) a = Math.imul(a ^ c.charCodeAt(0), 16777619); return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } };
const shuffle = (list, r) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a };
const PTS = [0, 5, 10, 15, 25, 35, 60];
const hand = v => { const c = Array(9).fill(0); for (const x of v) c[x]++; let pairs = 0, top = 0, run = 0, long = 0; for (let i = 1; i < 9; i++) { if (c[i] === 2) pairs++; top = Math.max(top, c[i]); run = c[i] ? run + 1 : 0; long = Math.max(long, run) } return top === 4 ? 6 : long === 4 ? 5 : top === 3 ? 4 : pairs === 2 ? 3 : long === 3 ? 2 : pairs === 1 ? 1 : 0 };
function rowlumn(day, p) {
  const g = p?.grid; if (!Array.isArray(g) || g.length !== 16 || !g.every(x => Number.isInteger(x) && x > 0 && x < 9)) return null;
  const tiles = shuffle([1, 2, 3, 4, 5, 6, 7, 8].flatMap(n => [n, n, n, n]), rng('sixteen' + day)).slice(0, 16);
  if ([...tiles].sort().join() !== [...g].sort().join()) return null;
  let t = 0; for (let i = 0; i < 4; i++) t += PTS[hand([0, 1, 2, 3].map(j => g[i * 4 + j]))] + PTS[hand([0, 1, 2, 3].map(j => g[j * 4 + i]))];
  return t;
}
const EVERY = ' ' + WORDS.everyday + ' ', RARER = ' ' + WORDS.rarer + ' ', V = {};
for (const [v, l] of [[1, 'aeinorst'], [2, 'dlugcmhp'], [3, 'bfvwyk'], [5, 'jqxz']]) for (const c of l) V[c] = v;
function snowbellish(day, p) {
  const w = p?.words, h = p?.hints; if (!Array.isArray(w) || !w.length || w.length > 8 || !Number.isInteger(h) || h < 0 || h > 99) return null;
  const n = WORDS.starts.length; if (w[0] !== shuffle(WORDS.starts, rng('snowball' + Math.floor((day - 1) / n)))[(day - 1) % n]) return null;
  let t = 0;
  for (let i = 1; i < w.length; i++) {
    const q = w[i]; if (typeof q !== 'string' || !/^[a-z]{4,10}$/.test(q) || q.length !== w[i - 1].length + 1) return null;
    const left = [...q]; for (const c of w[i - 1]) { const k = left.indexOf(c); if (k < 0) return null; left.splice(k, 1) }
    if (!EVERY.includes(` ${q} `) && !RARER.includes(` ${q} `)) return null;
    t += q.length * V[left[0]];
  }
  return Math.max(0, t - 5 * h);
}
const GAMES = { rowlumn: { check: rowlumn, n: 'rn', s: 'rs' }, snowbellish: { check: snowbellish, n: 'sn', s: 'ss' } };

/* ---- ready-made names, so nobody can type a rude or real one ---- */
const ADJ = 'Bouncy Breezy Bright Brisk Bubbly Cheery Chilly Clever Cosy Crafty Curious Daring Dizzy Dreamy Fizzy Fluffy Frosty Gentle Giddy Jolly Lively Lucky Mellow Merry Mighty Nimble Peppy Plucky Quirky Rapid Shiny Sleepy Snazzy Sparkly Speedy Sunny Toasty Wacky Whizzy Zesty'.split(' ');
const ANI = 'Alpaca Badger Beaver Bison Camel Cheetah Dolphin Falcon Ferret Gecko Gibbon Hamster Hedgehog Heron Koala Lemur Llama Lobster Magpie Meerkat Narwhal Otter Panda Parrot Pelican Penguin Puffin Quokka Rabbit Raccoon Robin Seal Sloth Squirrel Starling Toucan Turtle Walrus Wombat Yak'.split(' ');
const pick = a => a[crypto.getRandomValues(new Uint32Array(1))[0] % a.length];
const playerName = () => `${pick(ADJ)} ${pick(ANI)} ${10 + crypto.getRandomValues(new Uint32Array(1))[0] % 90}`;
const plural = a => ({ Walrus: 'Walruses', Bison: 'Bison' })[a] || a + 's', HERDS = new Set(ANI.map(plural)), groupName = () => `The ${pick(ADJ)} ${plural(pick(ANI))}`;
const okPlayer = n => { const m = /^(\w+) (\w+) ([1-9]\d)$/.exec(n || ''); return !!m && ADJ.includes(m[1]) && ANI.includes(m[2]) };
const okGroup = n => { const m = /^The (\w+) (\w+)$/.exec(n || ''); return !!m && ADJ.includes(m[1]) && HERDS.has(m[2]) };
const CODE = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', random = (n, set) => Array.from(crypto.getRandomValues(new Uint32Array(n)), x => set[x % set.length]).join('');
const hash = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map(b => b.toString(16).padStart(2, '0')).join('');

/* ---- database ---- */
let ready;
const setup = db => ready ||= db.batch([
  'CREATE TABLE IF NOT EXISTS players (id TEXT PRIMARY KEY, key TEXT NOT NULL, name TEXT NOT NULL UNIQUE, seen INTEGER NOT NULL, rn INTEGER NOT NULL DEFAULT 0, rs INTEGER NOT NULL DEFAULT 0, sn INTEGER NOT NULL DEFAULT 0, ss INTEGER NOT NULL DEFAULT 0)',
  'CREATE TABLE IF NOT EXISTS scores (game TEXT NOT NULL, day INTEGER NOT NULL, player TEXT NOT NULL, score INTEGER NOT NULL, PRIMARY KEY (game, day, player)) WITHOUT ROWID',
  'CREATE INDEX IF NOT EXISTS by_score ON scores (game, day, score DESC)',
  'CREATE TABLE IF NOT EXISTS groups (code TEXT PRIMARY KEY, name TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS members (code TEXT NOT NULL, player TEXT NOT NULL, PRIMARY KEY (code, player)) WITHOUT ROWID',
  'CREATE INDEX IF NOT EXISTS by_player ON members (player)',
].map(q => db.prepare(q))).catch(e => { ready = null; throw e });
class Oops extends Error { constructor(code) { super(code); this.code = code } }

async function removePlayer(db, id) {
  await db.batch(['DELETE FROM scores WHERE player=?', 'DELETE FROM members WHERE player=?', 'DELETE FROM players WHERE id=?'].map(q => db.prepare(q).bind(id)));
  await db.prepare('DELETE FROM groups WHERE code NOT IN (SELECT code FROM members)').run();
}
// daily scores go after 30 days (only the running totals stay) and players after a year away
async function tidy(db) {
  await db.prepare('DELETE FROM scores WHERE day<?').bind(dayNow() - 30).run();
  const old = await db.prepare('SELECT id FROM players WHERE seen<? LIMIT 15').bind(dayNow() - 365).all();
  for (const p of old.results) await removePlayer(db, p.id);
}
const ranked = (rows, me) => { let r = 0; return rows.map((x, i) => { if (!i || x.score !== rows[i - 1].score) r = i + 1; return { rank: r, name: x.name, score: x.score, ...(x.games ? { games: x.games } : {}), ...(me && x.id === me.id ? { me: true } : {}) } }) };
const groupsOf = async (db, id) => (await db.prepare('SELECT g.code,g.name,(SELECT COUNT(*) FROM members WHERE code=g.code) AS size FROM members m JOIN groups g ON g.code=m.code WHERE m.player=? ORDER BY g.name').bind(id).all()).results;
const needGame = b => { if (!Object.hasOwn(GAMES, b.game)) throw new Oops('bad'); return GAMES[b.game] };
const needGroup = async (db, code) => { if (!/^[A-Z2-9]{6}$/.test(code || '')) throw new Oops('no-group'); const g = await db.prepare('SELECT code,name,(SELECT COUNT(*) FROM members WHERE code=g.code) AS size FROM groups g WHERE code=?').bind(code).first(); if (!g) throw new Oops('no-group'); return g };

const DO = {
  async names() { return { players: Array.from({ length: 6 }, playerName), groups: Array.from({ length: 4 }, groupName) } },
  async join(b, db) {
    if (!okPlayer(b.name)) throw new Oops('bad');
    const id = random(12, 'abcdefghjkmnpqrstuvwxyz23456789'), key = random(24, 'abcdefghjkmnpqrstuvwxyz23456789');
    const r = await db.prepare('INSERT OR IGNORE INTO players (id,key,name,seen) VALUES (?,?,?,?)').bind(id, await hash(key), b.name, dayNow()).run();
    if (!r.meta.changes) throw new Oops('taken');
    return { token: `${id}-${key}`, name: b.name, groups: [] };
  },
  async me(b, db, me) { return { name: me.name, groups: await groupsOf(db, me.id) } },
  async submit(b, db, me) {
    const g = needGame(b), now = dayNow(); if (!Number.isInteger(b.day) || b.day < 1 || Math.abs(b.day - now) > 1) throw new Oops('closed');
    const score = g.check(b.day, b.play); if (score == null) throw new Oops('bad');
    const r = await db.prepare('INSERT OR IGNORE INTO scores (game,day,player,score) VALUES (?,?,?,?)').bind(b.game, b.day, me.id, score).run();
    if (r.meta.changes) await db.prepare(`UPDATE players SET ${g.n}=${g.n}+1, ${g.s}=${g.s}+?, seen=? WHERE id=?`).bind(score, now, me.id).run();
    const [mine, total] = await db.batch([db.prepare('SELECT score,(SELECT COUNT(*) FROM scores o WHERE o.game=s.game AND o.day=s.day AND o.score>s.score)+1 AS rank FROM scores s WHERE game=? AND day=? AND player=?').bind(b.game, b.day, me.id), db.prepare('SELECT COUNT(*) AS n FROM scores WHERE game=? AND day=?').bind(b.game, b.day)]);
    return { ...mine.results[0], total: total.results[0].n };
  },
  async board(b, db, me) {
    const g = needGame(b), all = b.when === 'all'; if (!all && !Number.isInteger(b.day)) throw new Oops('bad');
    let grp = null; if (b.group) { if (!me) throw new Oops('who'); grp = await needGroup(db, b.group); if (!await db.prepare('SELECT 1 FROM members WHERE code=? AND player=?').bind(grp.code, me.id).first()) throw new Oops('no-group') }
    const join = grp ? 'JOIN members m ON m.player=p.id AND m.code=?' : '', a = grp ? [grp.code] : [], max = grp ? MAX_MEMBERS : TOP;
    let rows, total, mine = null;
    if (all) {
      const avg = `ROUND(p.${g.s}*1.0/p.${g.n},1)`, from = `FROM players p ${join} WHERE p.${g.n}>=${MIN_GAMES}`;
      const [x, t] = await db.batch([db.prepare(`SELECT p.id,p.name,${avg} AS score,p.${g.n} AS games ${from} ORDER BY score DESC,p.name LIMIT ${max}`).bind(...a), db.prepare(`SELECT COUNT(*) AS n ${from}`).bind(...a)]);
      rows = x.results; total = t.results[0].n;
      if (me && !rows.some(r => r.id === me.id) && me[g.n] >= MIN_GAMES) { const s = Math.round(me[g.s] * 10 / me[g.n]) / 10, r = await db.prepare(`SELECT COUNT(*)+1 AS r ${from} AND ${avg}>?`).bind(...a, s).first(); mine = { rank: r.r, name: me.name, score: s, games: me[g.n], me: true } }
    } else {
      const from = `FROM scores s JOIN players p ON p.id=s.player ${join} WHERE s.game=? AND s.day=?`, c = [...a, b.game, b.day];
      const [x, t] = await db.batch([db.prepare(`SELECT p.id,p.name,s.score ${from} ORDER BY s.score DESC,p.name LIMIT ${max}`).bind(...c), db.prepare(`SELECT COUNT(*) AS n ${from}`).bind(...c)]);
      rows = x.results; total = t.results[0].n;
      if (me && !rows.some(r => r.id === me.id)) { const s = await db.prepare('SELECT score FROM scores WHERE game=? AND day=? AND player=?').bind(b.game, b.day, me.id).first(); if (s) { const r = await db.prepare(`SELECT COUNT(*)+1 AS r ${from} AND s.score>?`).bind(...c, s.score).first(); mine = { rank: r.r, name: me.name, score: s.score, me: true } } }
    }
    const out = { rows: ranked(rows, me), total, mine, min: MIN_GAMES };
    if (grp && !all) out.waiting = (await db.prepare('SELECT p.name FROM members m JOIN players p ON p.id=m.player WHERE m.code=? AND m.player NOT IN (SELECT player FROM scores WHERE game=? AND day=?) ORDER BY p.name').bind(grp.code, b.game, b.day).all()).results.map(r => r.name);
    return out;
  },
  async peek(b, db) { const g = await needGroup(db, b.code); return { code: g.code, name: g.name, size: g.size } },
  async newGroup(b, db, me) {
    if (!okGroup(b.name)) throw new Oops('bad'); if ((await groupsOf(db, me.id)).length >= MAX_GROUPS) throw new Oops('too-many');
    const code = random(6, CODE); await db.batch([db.prepare('INSERT INTO groups (code,name) VALUES (?,?)').bind(code, b.name), db.prepare('INSERT INTO members (code,player) VALUES (?,?)').bind(code, me.id)]);
    return { code, groups: await groupsOf(db, me.id) };
  },
  async joinGroup(b, db, me) {
    const g = await needGroup(db, b.code), mine = await groupsOf(db, me.id);
    if (!mine.some(x => x.code === g.code)) { if (mine.length >= MAX_GROUPS) throw new Oops('too-many'); if (g.size >= MAX_MEMBERS) throw new Oops('full'); await db.prepare('INSERT OR IGNORE INTO members (code,player) VALUES (?,?)').bind(g.code, me.id).run() }
    return { code: g.code, groups: await groupsOf(db, me.id) };
  },
  async leaveGroup(b, db, me) {
    await db.prepare('DELETE FROM members WHERE code=? AND player=?').bind(String(b.code), me.id).run();
    await db.prepare('DELETE FROM groups WHERE code=? AND code NOT IN (SELECT code FROM members)').bind(String(b.code)).run();
    return { groups: await groupsOf(db, me.id) };
  },
  async forget(b, db, me) { await removePlayer(db, me.id); return { gone: true } },
};
const OPEN = new Set(['names', 'join', 'board', 'peek']); // the rest need a player key

export default {
  // runs every morning (see crons in wrangler.jsonc)
  async scheduled(event, env) { await setup(env.DB); await tidy(env.DB) },
  async fetch(req, env) {
    const from = req.headers.get('Origin'), ok = from === env.SITE;
    const send = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', Vary: 'Origin', ...(ok ? { 'Access-Control-Allow-Origin': from } : {}) } });
    if (req.method !== 'POST') return send({ service: 'Brace of Puzzles leaderboards', working: true });
    if (!ok) return send({ error: 'bad' }, 403);
    try {
      if (env.LIMIT && !(await env.LIMIT.limit({ key: req.headers.get('CF-Connecting-IP') || 'local' })).success) return send({ error: 'slow-down' }, 429);
      const text = await req.text(); if (text.length > 2000) throw new Oops('bad');
      let b; try { b = JSON.parse(text) } catch { throw new Oops('bad') }
      if (!b || typeof b !== 'object' || !Object.hasOwn(DO, b.do)) throw new Oops('bad');
      await setup(env.DB);
      let me = null;
      if (typeof b.token === 'string') { const [id, key] = b.token.split('-'); me = id && key ? await env.DB.prepare('SELECT * FROM players WHERE id=? AND key=?').bind(id, await hash(key)).first() : null; if (!me) throw new Oops('who') }
      if (!me && !OPEN.has(b.do)) throw new Oops('who');
      return send(await DO[b.do](b, env.DB, me));
    } catch (e) { if (e instanceof Oops) return send({ error: e.code }, 400); console.error(e); return send({ error: 'broken' }, 500) }
  },
};
