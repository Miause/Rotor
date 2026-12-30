// server.mjs
import { createServer } from "node:http";
import { pathToFileURL } from "node:url";

// scripts/db.mjs
import { DatabaseSync } from "node:sqlite";
function createDB() {
  const db = new DatabaseSync(":memory:");
  db.exec("CREATE TABLE `rooms` (\n	`code` text PRIMARY KEY NOT NULL,\n	`version` integer NOT NULL,\n	`state` text NOT NULL,\n	`expires` integer NOT NULL\n);\n--> statement-breakpoint\nCREATE INDEX `expiry` ON `rooms` (`expires`);");
  const cache = /* @__PURE__ */ new Map();
  return {
    prepare(sql) {
      if (!cache.has(sql)) cache.set(sql, db.prepare(sql));
      const stmt = cache.get(sql);
      return { bind(...args) {
        return {
          first: () => stmt.get(...args),
          run: () => ({ meta: stmt.run(...args) })
        };
      } };
    },
    batch(list) {
      db.exec("BEGIN");
      try {
        const results = list.map((stmt) => stmt.run());
        db.exec("COMMIT");
        return results;
      } catch (error) {
        db.exec("ROLLBACK");
        throw error;
      }
    },
    close: () => db.close()
  };
}

// docs/catalog.js
var classes = ["Atak", "Savunma", "Dayanıklılık", "Denge"];
var table = [
  ["Kızılkurt", "Kurtağzı", "wolf", "ff3523", "ac1521", "ff9b48", 3, "fang", "Kızıl baskın"],
  ["Taşkale", "Mancınık", "castle", "dfaa43", "6c5035", "fff1ab", 10, "fort", "Kale duvarı"],
  ["Aydöngü", "Hilal", "moon", "8276fa", "463b9d", "e5deff", 3, "wave", "Ay yörüngesi"],
  ["Tulparkan", "Kanatçık", "wing", "ff65a7", "a60a51", "ffd6f0", 3, "wing", "Pembe fırtına"],
  ["Yarpençe", "Yarık", "claw", "ffac14", "63301b", "fff063", 3, "saw", "Üçlü pençe"],
  ["Zırhkabuk", "Kubbe", "shell", "12be73", "04604c", "adffcd", 6, "hex", "Zırh kilidi"],
  ["Yelkovan", "Zemberek", "clock", "08e1d4", "006d77", "9dfff2", 12, "gear", "Zaman çarkı"],
  ["Şahmeran", "Çıngırak", "snake", "13e9ac", "f5aa13", "b1ffda", 5, "curve", "Yılan kıvrımı"],
  ["Boranok", "Boranyay", "arrow", "23dcff", "134fb6", "d4fcff", 3, "arrow", "Gök atışı"],
  ["Demirtoz", "Çelikyumruk", "chevron", "647c9f", "ec361e", "ff6736", 6, "plate", "Çelik darbe"],
  ["Derindalga", "Çapa", "wave", "0986fe", "17339e", "63f6ff", 4, "swell", "Gelgit"],
  ["İkizyıldız", "İkiz Namlu", "stars", "ffd529", "c6114e", "fffbc6", 5, "star", "Çifte yıldız"],
  ["Alazkan", "Körük", "flame", "ff7015", "d41812", "ffe455", 4, "flame", "Alev hortumu"],
  ["Buzdoruk", "Buzkıran", "ice", "80e4ff", "2367b4", "edfcff", 6, "frost", "Buz duvarı"],
  ["Çınaryel", "Çatal Dal", "leaf", "9feb20", "42770c", "e2ff83", 4, "leaf", "Kök salma"],
  ["Gölgebaz", "Gözcü", "eye", "9460ef", "36245a", "c3bcff", 4, "kite", "Gölge adımı"],
  ["Akrephan", "Kıskaç", "scorpion", "cd48f3", "592080", "ffabff", 3, "hook", "Zehirli kıskaç"],
  ["Karaboğa", "Çiftboynuz", "bull", "705568", "ffba00", "ffea6c", 4, "horn", "Boğa direnci"],
  ["Kumsaat", "Kumkapanı", "sand", "f6b442", "a15a21", "ffefac", 8, "dune", "Kum akışı"],
  ["Hümataç", "Taht", "crown", "ffce18", "c81d2e", "fff794", 8, "crown", "Tahtın gücü"]
];
var gallery = table.map(([name, tool, mark, base, cap, edge, n, style, move], i) => ({
  id: i + 4,
  name,
  tool,
  mark,
  n,
  style,
  move,
  base: parseInt(base, 16),
  cap: parseInt(cap, 16),
  edge: parseInt(edge, 16),
  type: classes[i % 4],
  role: i % 4,
  color: "#" + (i === 9 ? "ff7755" : i === 17 ? "ffca46" : base),
  tint: "#" + edge,
  family: Math.floor(i / 4)
}));
var playable = [...gallery.map((t) => t.id), 0, 1, 2];
var arenas = [
  ["Şampiyonlar Kubbesi", "Standart zemin", "29cfff", "ff612d", 0, 1, 1, 1],
  ["Kor Kalderası", "Sert duvar çarpışmaları", "ff5724", "ffc12f", 0, 1.19, 1.36, 1.02],
  ["Kutup Geçidi", "Buzda uzun kayışlar", "4bdaff", "6bffde", 1, 0.93, 0.82, 0.64],
  ["Sakura Tapınağı", "Merkeze güçlü çekim", "ff69b1", "ffb76d", 2, 1, 0.88, 1.01],
  ["Güneş Nekropolü", "Kumda hız kaybı", "ffb438", "58f3e4", 2, 0.94, 0.76, 1.59],
  ["Neon Limanı", "Hızlı hücumlar", "13eeff", "ff40dc", 1, 1.07, 1, 0.86]
].map(([name, desc, c1, c2, track, bounce, wall, drag], id) => ({ id, name, desc, c1: "#" + c1, c2: "#" + c2, track, bounce, wall, drag }));
var arsenal = gallery.map((x) => x.id);
function validKit(a) {
  return Array.isArray(a) && a.length === 4 && a.every((x) => playable.includes(x));
}

// docs/config.js
var old = ["#23e6ff", "#cd88ff", "#4fffd2", "#ff5830"];
var profiles = [
  [1, 1, 1, 1, 1],
  [1.21, 0.87, 1.12, 1.15, 1.48],
  [0.87, 1.21, 0.9, 0.87, 0.72],
  [1.02, 1, 1.01, 1.01, 1],
  [1.26, 0.87, 1.093, 1.114, 1.36],
  [0.9, 1.25, 1.04, 0.91, 0.8],
  [0.92, 0.96, 0.804, 1.01, 0.72],
  [1.054, 1.054, 0.97, 1.035, 1.04]
];
function profile(id) {
  if (id < 4) return profiles[id];
  const t = gallery[id - 4], k = t.family - 2;
  return profiles[t.role + 4].map((v, i) => v + k * [0.013, -0.013, 0.011, 0.014, -0.05][i]);
}
function configure(ids) {
  const p = ids.map(profile);
  const blend = (i, a, b, c, d) => p[0][i] * a + p[1][i] * b + p[2][i] * c + p[3][i] * d;
  const hit = blend(0, 0.22, 0.62, 0.12, 0.04), guard = blend(1, 0.23, 0.25, 0.44, 0.08), drag = blend(2, 0.27, 0.09, 0.18, 0.46), speed = blend(3, 0.06, 0.16, 0.29, 0.49), orbit = blend(4, 0.05, 0.15, 0.16, 0.64);
  const accent = gallery[ids[1] - 4];
  return {
    hit,
    guard,
    drag,
    speed,
    orbit,
    color: accent?.color || old[ids[1]],
    role: accent?.role ?? 3,
    move: accent?.move || "Rotor darbesi",
    stats: [hit * 72, guard * 74, 74 / drag, speed * 76].map((v) => Math.min(99, Math.round(v)))
  };
}

// docs/physics.js
var clamp = (x, a, b) => Math.max(a, Math.min(b, x));
var hypot = Math.hypot;
function rotor(x, z, config, energy = 100) {
  return { x, z, config, h: 0, energy, vx: 0, vz: 0, spin: 0, dash: 0, cool: 0, wall: 0, focus: 0, burst: 0, shield: 0, specials: 0 };
}
function dash(p, q, human = true) {
  if (p.cool > 0 || p.energy <= 0) return false;
  const dx = q.x - p.x, dz = q.z - p.z, d = hypot(dx, dz);
  const lead = clamp((d - 1.22) / 19, 0, 0.46) * (human ? 0.89 : 0.52);
  let ux = dx + q.vx * lead, uz = dz + q.vz * lead, v = hypot(ux, uz) || 1;
  const charged = p.focus === 3;
  if (charged) {
    p.focus = 0;
    p.burst = 0.72;
    p.specials++;
    if (p.config.role === 1) p.shield = 2.35;
    if (p.config.role === 2) p.energy = Math.min(p.energy + 6, 100);
  }
  const speed = (charged ? [1.22, 1.09, 1.11, 1.16][p.config.role] : 1) * (p.zone === 5 ? 1.22 : 1) * (p.config.speed || 1) * (human ? 16.8 : 13.8) * (0.77 + 0.23 * p.energy / 100);
  p.vx = ux * speed / v;
  p.vz = uz * speed / v;
  p.cool = (human ? 3.35 : 4.5) * (charged && p.config.role === 3 ? 0.48 : 1);
  p.dash = charged ? 0.72 : human ? 0.55 : 0.42;
  return true;
}
var Duel = class {
  constructor(me, cpu, power, aim, random = Math.random) {
    this.map = arenas[0];
    this.a = me;
    this.b = cpu;
    this.t = 0;
    this.random = random;
    this.finished = false;
    this.next = 2.8 + random() * 1.9;
    this.lock = 0;
    this.hits = 0;
    me.energy = 60 + 40 * power;
    cpu.energy = 88 + random() * 9;
    me.x = -0.66 + 0.46 * aim;
    me.z = 3.98;
    let dx = aim * 4.1 - me.x, dz = -0.21 - me.z;
    let v = (me.config.speed || 1) * (7.68 + power * 4.9) / hypot(dx, dz);
    me.vx = v * dx;
    me.vz = v * dz;
    cpu.vx = -1.4 - random() * 2;
    cpu.vz = 4.5 + 2 * random();
    me.launch = power;
  }
  setMap(id) {
    this.map = arenas[id] || arenas[0];
    this.a.zone = this.b.zone = this.map.id;
  }
  step(dt, steer, emit) {
    if (this.finished) return;
    const a = this.a, b = this.b;
    this.t += dt;
    this.lock -= dt;
    if (!this.online && this.t > this.next && b.cool <= 0) {
      this.next = this.t + 4.6 + this.random() * 2.3;
      if (dash(b, a, false)) emit("attack", b.x, b.z, b.burst ? 2 : 1);
    }
    for (let p of [a, b]) {
      const u = p === a ? b : a, dir = p === a ? -1 : 1;
      p.dash = Math.max(0, p.dash - dt);
      p.cool = Math.max(0, p.cool - dt);
      p.wall -= dt;
      p.burst = Math.max(0, p.burst - dt);
      p.shield = Math.max(0, p.shield - dt);
      let r2 = hypot(p.x, p.z), speed = hypot(p.vx, p.vz);
      let q = hypot(u.x - p.x, u.z - p.z) || 1;
      const contact = Math.min(1, this.t / 0.82);
      const force = contact * (p.dash > 0 ? 1 : 2.4 + 2 * clamp((this.t - 1) / 1.5, 0, 1));
      const orbit = p.dash > 0 ? 0 : (p.config.orbit || 1) * dir * (1.52 + 0.56 * Math.cos(this.t * 1.7)) * contact;
      let k = p.dash > 0 ? 0.27 : (1.21 + 0.16 * r2) * (this.map.id === 3 ? 1.47 : 1);
      let ax = -p.x * k + p.z * orbit + (u.x - p.x) / q * force;
      let az = -p.z * k - p.x * orbit + (u.z - p.z) / q * force;
      if (p.dash === 0) {
        let move = p === a ? steer : this.away;
        if (move) {
          ax += move.x * 11;
          az += move.z * 11;
        }
      }
      const drag = Math.exp(-dt * this.map.drag * (p.dash > 0 ? 0.039 : 0.165 + Math.max(0, speed - 8) * 0.24));
      p.vx = (p.vx + ax * dt) * drag;
      p.vz = (p.vz + az * dt) * drag;
      p.x += p.vx * dt;
      p.z += p.vz * dt;
      r2 = hypot(p.x, p.z);
      if (r2 > 6.81) {
        let nx = p.x / r2, nz = p.z / r2, impact = nx * p.vx + nz * p.vz;
        p.x = nx * 6.8;
        p.z = nz * 6.8;
        if (impact > 0) {
          p.vx -= (1 + 0.82 * this.map.bounce) * impact * nx;
          p.vz -= (1 + 0.82 * this.map.bounce) * impact * nz;
          if (p.wall <= 0 && impact > 1.25) {
            p.energy -= Math.min(4, impact * 0.265 * this.map.wall) * (p.shield ? 0.35 : 1) / p.config.guard;
            emit("wall", nx * 7.24, nz * 7.24, impact);
            p.wall = 0.22;
          }
        }
      }
      p.energy = Math.max(0, p.energy - (2.88 + 0.067 * speed) * p.config.drag * dt);
    }
    let dx = b.x - a.x, dz = b.z - a.z, r = hypot(dx, dz) || 1e-4;
    if (r < 1.33) {
      let x = dx / r, z = dz / r, depth = (1.332 - r) / 2;
      a.x -= depth * x;
      a.z -= depth * z;
      b.x += depth * x;
      b.z += depth * z;
      let closing = (a.vx - b.vx) * x + (a.vz - b.vz) * z;
      if (closing > 0) {
        let as = hypot(a.vx, a.vz), bs = hypot(b.vx, b.vz);
        let ag = a.dash > 0, bg = b.dash > 0;
        const push = Math.max(5.7, closing * 0.86 + 2.62), twist = (this.random() - 0.5) * 4.6;
        a.vx -= x * push - z * twist;
        a.vz -= z * push + x * twist;
        b.vx += x * push - z * twist;
        b.vz += z * push + x * twist;
        if (this.lock <= 0) {
          const damage = 3.3 + Math.min(17, closing) * 0.37;
          const energy = (as - bs) * 0.043 + (a.energy - b.energy) * 2e-3;
          const edge = clamp(energy + (ag ? 0.63 : 0) - (bg ? this.online ? 0.63 : 0.54 : 0) + (this.t < 1 ? (a.launch - (b.launch || 0)) * 0.42 : 0), -0.75, 0.76);
          const strength = (p) => p.burst ? p.config.role === 0 ? 1.46 : 1.16 : 1;
          a.energy = Math.max(0, a.energy - damage * (1 - edge) * b.config.hit * strength(b) * (a.shield ? 0.32 : 1) / a.config.guard);
          b.energy = Math.max(0, b.energy - damage * (1 + edge) * a.config.hit * strength(a) * (b.shield ? 0.32 : 1) / b.config.guard);
          for (let p of [a, b]) p.focus = Math.min(3, p.focus + 1);
          this.hits++;
          this.lock = 0.29;
          if (a.burst || b.burst) emit("shock", (a.x + b.x) * 0.5, (a.z + b.z) * 0.5, closing);
          emit(ag ? "crush" : bg ? "hurt" : "hit", (a.x + b.x) * 0.5, (a.z + b.z) * 0.5, closing);
        }
        a.burst = b.burst = a.dash = b.dash = 0;
      }
    }
    if (!a.energy || !b.energy) {
      this.finished = true;
      this.result = a.energy === b.energy ? -1 : a.energy > b.energy ? 0 : 1;
    }
  }
};

// docs/replay.js
function startDuel(state) {
  let n = state.seed;
  const rnd = () => (n = Math.imul(n, 1664525) + 1013904223 >>> 0) / 4294967296;
  let [a, b] = state.shots.map((q) => rotor(0, 0, configure(q.parts)));
  let d = new Duel(a, b, state.shots[0].power, state.shots[0].aim, rnd);
  d.setMap(state.court || 0);
  d.online = true;
  d.tick = 0;
  d.event = 0;
  d.home = { x: 0, z: 0 };
  d.away = { x: 0, z: 0 };
  for (let i = 0; i < 2; i++) {
    let p = i ? b : a, q = state.shots[i], side = i ? -1 : 1;
    p.x = side * (-0.66 + q.aim * 0.46);
    p.z = side * 3.98;
    p.launch = q.power;
    p.energy = 60 + q.power * 40;
    let dx = side * q.aim * 4.1 - p.x, dz = side * -0.21 - p.z;
    let speed = p.config.speed * (7.68 + 4.9 * q.power) / Math.hypot(dx, dz);
    p.vx = speed * dx;
    p.vz = speed * dz;
  }
  return d;
}
function stepTo(d, events, target, emit = () => {
}) {
  while (!d.finished && d.tick < target) {
    while (d.event < events.length && events[d.event][0] <= d.tick) {
      let [, id, x, z, attack] = events[d.event++], s = id ? -1 : 1;
      const move = id ? d.away : d.home;
      move.x = x * s;
      move.z = z * s;
      if (attack && dash(id ? d.b : d.a, id ? d.a : d.b)) emit(id ? "away" : "home", 0, 0, (id ? d.b : d.a).burst ? 2 : 1);
    }
    d.step(1 / 120, d.home, emit);
    d.tick++;
  }
  return d;
}

// worker/index.js
var answer = (data, status = 200) => Response.json(data, { status, headers: { "cache-control": "no-store" } });
var fail = (error, status = 400) => answer({ error }, status);
var between = (x, a = -1, b = 1) => Number.isFinite(x) && x >= a && x <= b;
function blank(s) {
  Object.assign(s, { start: 0, events: [], shots: [null, null], result: null, next: [false, false], seed: Math.floor(Math.random() * 1e8) });
}
function reply(code, s, id, now) {
  const { keys, seen, ...pub } = s;
  return answer({ code, id, now, full: !!keys[1], ...pub });
}
async function api(request, db) {
  if (request.method !== "POST" || !request.headers.get("content-type")?.includes("application/json")) return fail("Geçersiz istek.");
  if (Number(request.headers.get("content-length")) > 1600) return fail("İstek çok uzun.");
  let raw = await request.text();
  if (raw.length > 1600) return fail("İstek çok uzun.");
  let m = JSON.parse(raw), { act, key, code } = m, now = Date.now();
  if (!/^[a-f0-9-]{36}$/.test(key) || typeof key !== "string") return fail("Geçersiz oyuncu.");
  if (act === "create") {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    code = Array.from(crypto.getRandomValues(new Uint8Array(6)), (x) => chars[x % 32]).join("");
    let s = { court: Number.isInteger(m.court) && arenas[m.court] ? m.court : 0, keys: [key, null], seen: [now, 0], kits: [validKit(m.parts) ? m.parts : [0, 0, 0, 0], [0, 0, 0, 0]], score: [0, 0], round: 1 };
    blank(s);
    const result = await db.batch([
      db.prepare("DELETE FROM rooms WHERE code IN (SELECT code FROM rooms WHERE expires < ? LIMIT 64)").bind(now),
      db.prepare("INSERT OR IGNORE INTO rooms(code,version,state,expires) VALUES(?,1,?,?)").bind(code, JSON.stringify(s), now + 12e5)
    ]);
    return result[1].meta.changes ? reply(code, s, 0, now) : fail("Odayı tekrar kur.", 409);
  }
  if (!/^[A-Z2-9]{6}$/.test(code)) return fail("Altı karakterli oda kodunu gir.");
  for (let retry = 0; retry < 5; retry++) {
    let row = await db.prepare("SELECT state,version FROM rooms WHERE code=? AND expires>?").bind(code, now).first();
    if (!row) return fail("Oda bulunamadı veya süresi doldu.", 404);
    let s = JSON.parse(row.state), id = s.keys.indexOf(key), dirty = false;
    if (act === "join" && id < 0) {
      if (s.keys[1]) return fail("Oda dolu.", 409);
      if (now - s.seen[0] > 65e3) return fail("Oda sahibi ayrıldı.", 410);
      id = 1;
      s.keys[1] = key;
      s.kits[1] = validKit(m.parts) ? m.parts : [0, 0, 0, 0];
      dirty = true;
    }
    if (id < 0) return fail("Bu odada değilsin.", 403);
    if (act === "leave") {
      await db.prepare("DELETE FROM rooms WHERE code=?").bind(code).run();
      return answer({ closed: true });
    }
    if (s.keys[1] && now - s.seen[1 - id] > 65e3) return fail("Rakibin bağlantısı kesildi.", 410);
    if (now - s.seen[id] > 8e3 || dirty) {
      s.seen[id] = now;
      dirty = true;
    }
    if (m.round === s.round && s.keys[1]) {
      if (act === "shot" && !s.shots[id]) {
        if (!between(m.power, 0.21, 1) || !between(m.aim) || !validKit(m.parts)) return fail("Atış geçersiz.");
        s.shots[id] = { parts: m.parts, power: m.power, aim: m.aim };
        s.kits[id] = m.parts;
        dirty = true;
        if (s.shots[1 - id]) s.start = now + 1950;
      }
      if (s.start && now >= s.start && s.result === null) {
        let tick = Math.floor((now - s.start) * 0.12);
        if (act === "move" && between(m.x) && between(m.z) && s.events.length < 450) {
          let prior = s.events.findLast((e) => e[1] === id);
          if (!prior || m.hit && tick + 16 - prior[0] >= 1 || tick + 16 - prior[0] >= 12) {
            s.events.push([Math.max(s.events.at(-1)?.[0] || 0, tick + 16), id, m.x, m.z, m.hit ? 1 : 0]);
            dirty = true;
          }
        }
        if (act === "end" || tick >= 4800) {
          let d = stepTo(startDuel(s), s.events, tick);
          if (d.finished) {
            s.result = d.result;
            if (d.result >= 0) s.score[d.result]++;
            dirty = true;
          }
        }
      }
      if (act === "next" && s.result !== null && !s.next[id]) {
        dirty = true;
        s.next[id] = true;
        if (s.next[1 - id]) {
          s.round++;
          if (s.score.includes(3)) {
            s.score = [0, 0];
            s.round = 1;
          }
          blank(s);
        }
      }
    }
    if (dirty) {
      let updated = await db.prepare("UPDATE rooms SET state=?,version=version+1,expires=? WHERE code=? AND version=?").bind(JSON.stringify(s), now + 12e5, code, row.version).run();
      if (!updated.meta.changes) continue;
    }
    return reply(code, s, id, Date.now());
  }
  return fail("Oda meşgul.", 503);
}

// scripts/app.mjs
import { readFileSync } from "node:fs";
var html = readFileSync(new URL("./index.html", import.meta.url), "utf8");
var gamePage = Buffer.from(html.replace("<head>", '<head><meta name="rotor-rooms" content="local">'));
function staticAsset(request, path) {
  if (path !== "/" && path !== "/index.html") return new Response("Bulunamadı", { status: 404 });
  return new Response(request.method === "HEAD" ? null : gamePage, { headers: {
    "content-type": "text/html; charset=utf-8",
    "content-length": String(gamePage.length),
    "cache-control": "no-cache",
    "x-content-type-options": "nosniff"
  } });
}
var app_default = {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    if (path === "/api/room") {
      const origin = request.headers.get("origin");
      const cors = origin && env.ALLOWED_ORIGIN && origin === env.ALLOWED_ORIGIN;
      let res;
      if (request.method === "OPTIONS") res = new Response(null, { status: 204 });
      else {
        try {
          res = await api(request, env.DB);
        } catch (e) {
          const bad = e instanceof SyntaxError || e instanceof TypeError;
          res = Response.json({ error: bad ? "Geçersiz istek." : "Oda sunucusu kullanılamıyor." }, { status: bad ? 400 : 503 });
        }
      }
      res.headers.set("vary", "Origin");
      if (cors) {
        res.headers.set("access-control-allow-origin", origin);
        res.headers.set("access-control-allow-methods", "POST, OPTIONS");
        res.headers.set("access-control-allow-headers", "Content-Type");
      }
      return res;
    }
    if (!["GET", "HEAD"].includes(request.method)) return new Response(null, { status: 405 });
    if (path === "/healthz") return Response.json({ ok: true });
    return staticAsset(request, path);
  }
};

// server.mjs
function gameServer(allowedOrigin = process.env.ALLOWED_ORIGIN || "") {
  const env = { DB: createDB(), ALLOWED_ORIGIN: allowedOrigin.replace(/\/+$/, "") };
  const server = createServer(async (req, res) => {
    try {
      const url = new URL("http://localhost" + req.url);
      const method = req.method;
      let body;
      if (method === "POST") {
        const parts = [];
        let length = 0;
        for await (const chunk of req) {
          length += chunk.length;
          if (length > 1600) {
            res.writeHead(413, { "content-type": "application/json", "connection": "close" });
            res.end(JSON.stringify({ error: "İstek çok uzun." }));
            return;
          }
          parts.push(chunk);
        }
        body = Buffer.concat(parts);
      }
      const r = await app_default.fetch(new Request(url, { method, headers: req.headers, body }), env);
      res.writeHead(r.status, Object.fromEntries(r.headers));
      res.end(r.body ? Buffer.from(await r.arrayBuffer()) : void 0);
    } catch {
      if (!res.headersSent) res.writeHead(400, { "content-type": "application/json" });
      res.end(JSON.stringify({ error: "Geçersiz istek." }));
    }
  });
  server.on("close", () => env.DB.close());
  return server;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT || 4173);
  gameServer().listen(port, process.env.HOST || "0.0.0.0", () => console.log("ROTOR • http://localhost:" + port));
}
export {
  gameServer
};
