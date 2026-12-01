/**
 * Background Daily Guide tests.
 *  Part 1: the background logic in Node with a fake phone (storage, notifications, clock,
 *          battery, network, area updates).
 *  Part 2: the real bundled script (public/runners/guide-runner.js) inside QuickJS, the engine
 *          the background runner plugin uses on Android, with the plugin's phone APIs faked.
 * Run: npm run test:background   (build the script first: npm run build:runner)
 */
process.env.TZ = 'Africa/Lagos';
const mem = new Map<string, string>();
(globalThis as any).localStorage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) };

import { readFileSync } from 'node:fs';
const { guideTick, syncSnapshot, forgetBackground, liveFuelLitres, BG_STATE_KEY, SNAPSHOT_KEY } = await import('../src/background/guideRunner');
const { buildDemoWorld } = await import('../src/agent/demo');
const { runAgent } = await import('../src/agent/agent');
const { recordBrief } = await import('../src/agent/governor');
const { DEFAULT_SETTINGS, EMPTY_GOVERNOR } = await import('../src/agent/store');
import type { GuideSnapshot, Notification, RunnerEnv } from '../src/background/guideRunner';

let passed = 0;
const failures: string[] = [];
async function test(name: string, fn: () => void | Promise<void>) {
  try { await fn(); passed++; } catch (e) { failures.push(`${name}: ${(e as Error).message}`); }
}
function ok(c: unknown, m: string) { if (!c) throw new Error(m); }

// ---------------------------------------------------------------- fixtures
const REAL = new Date(2026, 10, 30); // demo day resolves to Thu 26 Nov 2026
const settings = { ...DEFAULT_SETTINGS, demoMode: false };

/** A snapshot as the app would send it after the 6am brief, built from the demo week. */
function snapshotAt(hour: number, minute: number, over: Partial<GuideSnapshot> = {}): GuideSnapshot {
  const { ctx } = buildDemoWorld(REAL, hour, minute, settings);
  const morning = buildDemoWorld(REAL, 6, 0, settings).ctx;
  const governor = recordBrief(EMPTY_GOVERNOR, runAgent(morning).insights, morning.now);
  return {
    version: 1,
    savedAt: ctx.now.toISOString(),
    apiBase: 'https://api.example',
    deviceId: '0f8fad5b-d9cb-469f-a165-70867728950e',
    stateCode: ctx.stateCode,
    stateName: ctx.stateName,
    zone: { zoneId: ctx.zoneId, stateCode: ctx.stateCode, neighborhood: ctx.zoneName, discoName: 'AEDC', tariffBand: 'Band A', tariffRateNgnKwh: 209.5, currentState: 'ON_GRID', lastUpdatedAt: new Date(ctx.now.getTime() - 3600_000).toISOString(), recentConfirmations: 3, estimatedVoltage: 220 },
    gen: ctx.gen,
    chores: ctx.chores,
    bankWeather: ctx.bankWeather,
    marketRadar: ctx.marketRadar,
    ledger: ctx.ledger.map((e) => ({ id: e.id, institution: e.institution, direction: e.direction, amountNgn: e.amountNgn, category: e.category, occurredAtIso: e.occurredAtIso })),
    journal: ctx.journal,
    settings: { ...ctx.settings, demoMode: false },
    governor,
    ...over
  };
}

function fakePhone(now: Date, opts: { online?: boolean; battery?: number | null; charging?: boolean; bootstrap?: any } = {}) {
  const kv = new Map<string, string>();
  const sent: Notification[] = [];
  let fetches = 0;
  const env: RunnerEnv = {
    kvGet: (k) => kv.get(k) ?? null,
    kvSet: (k, v) => void kv.set(k, v),
    notify: (list) => void sent.push(...list),
    now: () => now,
    online: () => opts.online ?? true,
    battery: () => ({ level: opts.battery === undefined ? 0.8 : opts.battery, charging: !!opts.charging }),
    fetchJson: async () => { fetches++; return opts.bootstrap ? { ok: true, data: opts.bootstrap } : { ok: false, data: null }; }
  };
  return { env, kv, sent, fetches: () => fetches, setNow: (d: Date) => { now = d; } };
}

const at = (h: number, m: number) => buildDemoWorld(REAL, h, m, settings).ctx.now;
const hm = (d: Date) => `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;

// ================================================================= Part 1: logic
await test('without data from the app, the background does nothing', async () => {
  const p = fakePhone(at(12, 30));
  const r = await guideTick(p.env);
  ok(!r.ran && p.sent.length === 0, JSON.stringify(r));
});

await test('plans the same reminders as the app: bank now, chores 5pm, charge 6:15pm', async () => {
  const p = fakePhone(at(12, 30));
  syncSnapshot(p.env, snapshotAt(12, 30));
  const r = await guideTick(p.env);
  ok(r.ran && r.scheduled === 3, JSON.stringify(r));
  const got = p.sent.map((n) => hm(n.scheduleAt)).join(' ');
  ok(/^12:30 17:00 18:15$/.test(got), `times ${got}`);
  ok(p.sent.every((n) => n.title === 'Lightline: Wetin dey?' && n.largeBody.includes('Why: ')), 'title and why line');
  ok(/Zenith/.test(p.sent[0].body), `first is the bank: ${p.sent[0].body}`);
});

await test('never repeats: a later wake-up schedules nothing new', async () => {
  const p = fakePhone(at(12, 30));
  syncSnapshot(p.env, snapshotAt(12, 30));
  await guideTick(p.env);
  p.setNow(at(13, 30));
  const r = await guideTick(p.env);
  ok(r.ran && r.scheduled === 0 && p.sent.length === 3, `second tick scheduled ${r.scheduled}`);
});

await test('respects what the app already sent, and the app learns what the background sent', async () => {
  const p = fakePhone(at(12, 30));
  syncSnapshot(p.env, snapshotAt(12, 30));
  await guideTick(p.env);
  // App opens later: it gets the background's reminders back…
  const reply = syncSnapshot(p.env, snapshotAt(13, 0));
  ok(reply.delivered.length === 3, `reply ${reply.delivered.length}`);
  // …and once its next snapshot includes them, the background stops keeping its own copy
  const appGov = { ...snapshotAt(13, 0).governor };
  appGov.delivered = [...appGov.delivered, ...reply.delivered];
  syncSnapshot(p.env, snapshotAt(13, 0, { governor: appGov }));
  const bg = JSON.parse(p.kv.get(BG_STATE_KEY)!);
  ok(bg.delivered.length === 0, 'background copy cleared');
  p.setNow(at(13, 30));
  const r = await guideTick(p.env);
  ok(r.scheduled === 0, `no repeat after hand-over: ${r.scheduled}`);
});

await test('reminders off, quiet hours and demo mode are respected', async () => {
  const off = fakePhone(at(12, 30));
  syncSnapshot(off.env, snapshotAt(12, 30, { settings: { ...settings, frequency: 'OFF' } }));
  await guideTick(off.env);
  ok(off.sent.length === 0, 'Off → nothing');

  const night = fakePhone(at(23, 0));
  syncSnapshot(night.env, snapshotAt(23, 0));
  await guideTick(night.env);
  ok(night.sent.every((n) => n.scheduleAt.getHours() >= 6 && n.scheduleAt.getHours() < 22), `quiet hours: ${night.sent.map((n) => hm(n.scheduleAt))}`);

  const demo = fakePhone(at(12, 30));
  syncSnapshot(demo.env, snapshotAt(12, 30, { settings: { ...settings, demoMode: true } }));
  const r = await guideTick(demo.env);
  ok(!r.ran && demo.sent.length === 0, 'demo → nothing');
});

await test('fetches area updates only when online and the battery is fine', async () => {
  const live = { mode: 'LIVE', zones: [], bankWeather: [], marketRadar: [] };
  const lowBattery = fakePhone(at(12, 30), { battery: 0.1, bootstrap: live });
  syncSnapshot(lowBattery.env, snapshotAt(12, 30));
  await guideTick(lowBattery.env);
  ok(lowBattery.fetches() === 0, 'low battery → no network');

  const charging = fakePhone(at(12, 30), { battery: 0.1, charging: true, bootstrap: live });
  syncSnapshot(charging.env, snapshotAt(12, 30));
  await guideTick(charging.env);
  ok(charging.fetches() === 1, 'charging → fetch is fine');

  const offline = fakePhone(at(12, 30), { online: false, bootstrap: live });
  syncSnapshot(offline.env, snapshotAt(12, 30));
  const r = await guideTick(offline.env);
  ok(offline.fetches() === 0 && r.ran && r.scheduled === 3, 'offline → still plans from what it has');
});

await test('area reports fetched in the background reach the Guide and the app', async () => {
  const now = at(12, 30);
  const zone = snapshotAt(12, 30).zone;
  const bootstrap = {
    mode: 'LIVE',
    zones: [{ zone_id: zone.zoneId, state_code: 'FC', neighborhood: zone.neighborhood, disco_name: 'AEDC', tariff_band: 'Band A', tariff_rate_ngn_kwh: '209.50', current_state: 'OFF_GRID', last_updated_at: new Date(now.getTime() - 5 * 60_000).toISOString(), recent_confirmations: '4', estimated_voltage: '0' }],
    bankWeather: [],
    marketRadar: [{ id: 'srv-1', state_code: 'FC', category: 'PMS_FUEL', location_title: 'Conoil Kubwa', price_ngn: '1090.00', unit_label: 'per Litre', queue_severity: 'NO_QUEUE', pos_accepted: true, notes: '', created_at: now.toISOString() }]
  };
  const p = fakePhone(now, { bootstrap });
  syncSnapshot(p.env, snapshotAt(12, 30));
  const r = await guideTick(p.env);
  ok(r.fetched, 'fetched');
  const bg = JSON.parse(p.kv.get(BG_STATE_KEY)!);
  ok(bg.events.some((e: any) => e.t === 'POWER' && e.state === 'OFF_GRID') && bg.events.some((e: any) => e.t === 'PRICE' && e.priceNgn === 1090), JSON.stringify(bg.events));
  // Light is off now, so the "charge before light goes" reminder isn't planned
  ok(!p.sent.some((n) => /Charge your phone/.test(n.body)), 'no "will go off" while already off');
  const stored: GuideSnapshot = JSON.parse(p.kv.get(SNAPSHOT_KEY)!);
  ok(stored.zone.currentState === 'OFF_GRID', 'later wake-ups start from the newest status');
  const reply = syncSnapshot(p.env, snapshotAt(13, 0));
  ok(reply.events.length === 2, `app gets the fetched reports: ${reply.events.length}`);
});

await test('nothing private in what the background keeps; forget clears it', async () => {
  const p = fakePhone(at(12, 30));
  syncSnapshot(p.env, snapshotAt(12, 30));
  await guideTick(p.env);
  const stored = p.kv.get(SNAPSHOT_KEY)!;
  ok(!/NIP\/|POS\/WEB|MUSA|LANDLORD|••34|SALARY/.test(stored), 'no alert text or account digits stored');
  forgetBackground(p.env);
  ok(p.kv.get(SNAPSHOT_KEY) === '' && JSON.parse(p.kv.get(BG_STATE_KEY)!).delivered.length === 0, 'forgotten');
  const r = await guideTick(p.env);
  ok(!r.ran, 'nothing to run after forget');
});

await test('fuel left accounts for a generator that is still running', () => {
  const gen = { ...snapshotAt(12, 30).gen, isRunning: true, startedAtIso: new Date(2026, 10, 26, 19, 0).toISOString(), fuelLevelAtStartLitres: 9.5, burnRateLitresPerHour: 1.35 };
  ok(liveFuelLitres(gen, new Date(2026, 10, 26, 21, 0)) === 6.8, `${liveFuelLitres(gen, new Date(2026, 10, 26, 21, 0))}`);
  ok(liveFuelLitres({ ...gen, isRunning: false, currentFuelLitres: 7 }, new Date()) === 7, 'standby');
});

// ================================================================= Part 2: real bundle in QuickJS
await test('the bundled script runs in QuickJS and plans the same reminders', async () => {
  const { getQuickJS } = await import('quickjs-emscripten');
  const QuickJS = await getQuickJS();
  const vm = QuickJS.newContext();
  const kv = new Map<string, string>();
  const notes: any[] = [];
  const fixed = at(12, 30).getTime();
  const host = (name: string, fn: (...a: string[]) => string | undefined) => {
    const h = vm.newFunction(name, (...args) => {
      const r = fn(...args.map((a) => vm.getString(a)));
      return r === undefined ? vm.undefined : vm.newString(r);
    });
    vm.setProp(vm.global, name, h);
    h.dispose();
  };
  host('__kvGet', (k) => (kv.has(k) ? kv.get(k)! : '\u0000none'));
  host('__kvSet', (k, v) => void kv.set(k, v));
  host('__notify', (json) => void notes.push(...JSON.parse(json)));
  const prelude = `
    const __RealDate = Date;
    globalThis.Date = class extends __RealDate { constructor(...a) { if (a.length) super(...a); else super(${fixed}); } static now() { return ${fixed}; } };
    globalThis.__handlers = {};
    globalThis.addEventListener = (name, fn) => { __handlers[name] = fn; };
    globalThis.CapacitorKV = { get: (k) => { const v = __kvGet(k); return v === '\\u0000none' ? null : { value: v }; }, set: (k, v) => __kvSet(k, v) };
    globalThis.CapacitorNotifications = { schedule: (list) => __notify(JSON.stringify(list)) };
    globalThis.CapacitorDevice = { getBatteryStatus: () => ({ batteryLevel: 0.8, isCharging: false }), getNetworkStatus: () => ({ connected: false }) };
    globalThis.__dispatch = (name, args) => { globalThis.__out = undefined; __handlers[name]((v) => { globalThis.__out = { ok: v === undefined ? null : v }; }, (e) => { globalThis.__out = { error: String(e) }; }, args); };
  `;
  vm.unwrapResult(vm.evalCode(prelude)).dispose();
  vm.unwrapResult(vm.evalCode(readFileSync('public/runners/guide-runner.js', 'utf8'), 'guide-runner.js')).dispose();
  const dispatch = (name: string, args: unknown) => {
    vm.unwrapResult(vm.evalCode(`__dispatch(${JSON.stringify(name)}, ${JSON.stringify(args)})`)).dispose();
    for (let i = 0; i < 100; i++) {
      const jobs = vm.runtime.executePendingJobs();
      if ('error' in jobs && jobs.error) { const e = vm.dump(jobs.error); jobs.error.dispose(); throw new Error(JSON.stringify(e)); }
      const outH = vm.getProp(vm.global, '__out');
      const out = vm.dump(outH);
      outH.dispose();
      if (out !== undefined) return out;
    }
    throw new Error(`${name} never resolved`);
  };
  const s = dispatch('syncSnapshot', { snapshot: snapshotAt(12, 30) });
  ok(s.ok && Array.isArray(s.ok.delivered), `sync: ${JSON.stringify(s).slice(0, 200)}`);
  const t = dispatch('guideTick', {});
  ok(t.ok && t.ok.ran === true && t.ok.scheduled === 3, `tick: ${JSON.stringify(t)}`);
  const times = notes.map((n) => hm(new Date(n.scheduleAt))).join(' ');
  ok(times === '12:30 17:00 18:15', `QuickJS times ${times}`);
  const ids = notes.map((n) => n.id);
  ok(ids.every((id) => Number.isInteger(id) && id > 0 && id < 2 ** 31), 'notification IDs are valid Android IDs');
  const expected = (await (async () => { const p = fakePhone(at(12, 30)); syncSnapshot(p.env, snapshotAt(12, 30)); await guideTick(p.env); return p.sent.map((n) => n.id); })());
  ok(JSON.stringify(ids) === JSON.stringify(expected), `same notification IDs as Node: ${ids} vs ${expected}`);
  const f = dispatch('forget', {});
  ok(f.ok === null && kv.get('lightline.guide.snapshot') === '', 'forget works in QuickJS');
  vm.dispose();
});

if (failures.length) {
  console.log(`${failures.length} FAILED, ${passed} passed`);
  for (const f of failures) console.log('  FAIL ' + f);
  process.exit(1);
}
console.log(`ALL ${passed} BACKGROUND TESTS PASS`);
