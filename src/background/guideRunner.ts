/**
 * The Daily Guide in the background (Android), via @capacitor/background-runner.
 *
 * The runner is a small JavaScript engine Android wakes on a schedule (WorkManager), even when
 * Lightline is closed. It cannot read the app's storage, so the app hands it the Guide's data
 * ("snapshot") every time the Guide runs. Each wake-up then:
 *   1. fetches the latest reports for the user's area, if online and the battery isn't low
 *   2. re-runs the same Daily Guide (learn → decide) on the phone
 *   3. plans reminders with the same nudge limiter (daily cap, quiet hours, no repeats)
 *   4. schedules them as phone notifications
 * Nothing new leaves the phone: the only network call is the same public area update the app
 * makes. Bank data in the snapshot is reduced to amounts, categories, dates and bank names.
 *
 * Phone features come in through `RunnerEnv`, so this file is tested in Node and in QuickJS.
 */
import { runAgent } from '../agent/agent';
import { planNudges, recordNudges } from '../agent/governor';
import { notificationId } from '../agent/notify';
import type { AgentContext, AgentEvent, GovernorState, GuideSettings, NudgeLogEntry } from '../agent/types';
import type { LedgerEntry } from '../services/moneyLedger';
import { mergeLiveSnapshot } from '../services/liveMerge';
import type {
  BankWeatherItem,
  FeederZoneStatus,
  GeneratorState,
  MarketRadarItem,
  PowerTriggeredChore,
  StateCode
} from '../types/rhythm';

export const SNAPSHOT_KEY = 'lightline.guide.snapshot';
export const BG_STATE_KEY = 'lightline.guide.background';
/** Must match plugins.BackgroundRunner.label in capacitor.config.ts */
export const RUNNER_LABEL = 'com.theaffilmtiser.lightline.guide';
const HOUR = 3_600_000;
const KEEP_DAYS = 14;

/** Bank alert reduced to what the Guide's maths needs: no narration, names or account digits. */
export type CompactLedgerEntry = Pick<LedgerEntry, 'id' | 'institution' | 'direction' | 'amountNgn' | 'category' | 'occurredAtIso'>;

export interface GuideSnapshot {
  version: 1;
  savedAt: string;
  apiBase: string;
  deviceId: string | null;
  stateCode: StateCode;
  stateName: string;
  zone: FeederZoneStatus;
  gen: GeneratorState;
  chores: PowerTriggeredChore[];
  bankWeather: BankWeatherItem[];
  marketRadar: MarketRadarItem[];
  ledger: CompactLedgerEntry[];
  journal: AgentEvent[];
  settings: GuideSettings;
  governor: GovernorState;
}

/** What the background keeps between wake-ups, and hands back to the app. */
export interface BackgroundState {
  delivered: NudgeLogEntry[]; // reminders scheduled in the background
  events: AgentEvent[]; // area reports fetched in the background
  lastTickAt: string | null;
  lastFetchAt: string | null;
  ticks: number;
}

export interface Notification {
  id: number;
  title: string;
  body: string;
  largeBody: string;
  scheduleAt: Date;
}

export interface RunnerEnv {
  kvGet(key: string): string | null;
  kvSet(key: string, value: string): void;
  notify(list: Notification[]): void;
  now(): Date;
  online(): boolean;
  battery(): { level: number | null; charging: boolean };
  fetchJson?(url: string, headers: Record<string, string>): Promise<{ ok: boolean; data: any }>;
}

export interface TickResult {
  ran: boolean;
  reason?: string;
  fetched: boolean;
  insights: number;
  scheduled: number;
}

const EMPTY_BG: BackgroundState = { delivered: [], events: [], lastTickAt: null, lastFetchAt: null, ticks: 0 };

function readJson<T>(env: RunnerEnv, key: string, fallback: T): T {
  try {
    const raw = env.kvGet(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

/** Fuel in the tank now, including a run that started before the snapshot (same as the app). */
export function liveFuelLitres(gen: GeneratorState, now: Date): number {
  if (!gen.isRunning || !gen.startedAtIso) return gen.currentFuelLitres;
  const hours = Math.max(0, now.getTime() - new Date(gen.startedAtIso).getTime()) / HOUR;
  return Math.max(0, Number((gen.fuelLevelAtStartLitres - hours * gen.burnRateLitresPerHour).toFixed(2)));
}

function stale(iso: string, now: Date): boolean {
  const t = new Date(iso).getTime();
  return t > 0 && now.getTime() - t > 12 * HOUR;
}

function mergeGovernor(app: GovernorState, bg: NudgeLogEntry[]): GovernorState {
  const seen = new Set(app.delivered.map((d) => d.key));
  return { ...app, delivered: [...app.delivered, ...bg.filter((d) => !seen.has(d.key))] };
}

/** Stores the app's latest data. Returns what the background did since, for the app to merge. */
export function syncSnapshot(env: RunnerEnv, snapshot: GuideSnapshot): { delivered: NudgeLogEntry[]; events: AgentEvent[]; ticks: number; lastTickAt: string | null } {
  const bg = readJson<BackgroundState>(env, BG_STATE_KEY, EMPTY_BG);
  const reply = { delivered: bg.delivered, events: bg.events, ticks: bg.ticks, lastTickAt: bg.lastTickAt };
  // Keep only what the app doesn't have yet (it adds the rest from this reply)
  const appKeys = new Set(snapshot.governor.delivered.map((d) => d.key));
  const appEvents = new Set(snapshot.journal.map((e) => e.id));
  env.kvSet(BG_STATE_KEY, JSON.stringify({
    ...bg,
    delivered: bg.delivered.filter((d) => !appKeys.has(d.key)),
    events: bg.events.filter((e) => !appEvents.has(e.id))
  }));
  env.kvSet(SNAPSHOT_KEY, JSON.stringify(snapshot));
  return reply;
}

/** "Forget everything": the background keeps nothing either. */
export function forgetBackground(env: RunnerEnv): void {
  env.kvSet(BG_STATE_KEY, JSON.stringify(EMPTY_BG));
  env.kvSet(SNAPSHOT_KEY, '');
}

/** One background wake-up. */
export async function guideTick(env: RunnerEnv): Promise<TickResult> {
  const snap = readJson<GuideSnapshot | null>(env, SNAPSHOT_KEY, null);
  const result: TickResult = { ran: false, fetched: false, insights: 0, scheduled: 0 };
  if (!snap || snap.version !== 1) return { ...result, reason: 'No data from the app yet' };
  if (snap.settings.demoMode) return { ...result, reason: 'Demo mode' };

  const now = env.now();
  const bg = readJson<BackgroundState>(env, BG_STATE_KEY, EMPTY_BG);
  const battery = env.battery();
  const lowPower = battery.level !== null && battery.level < 0.15 && !battery.charging;

  // 1. Latest reports for the area (same public request the app makes)
  let { zone, bankWeather, marketRadar } = snap;
  if (env.fetchJson && env.online() && !lowPower && snap.apiBase) {
    try {
      const res = await env.fetchJson(`${snap.apiBase}/api/v1/bootstrap?state=${snap.stateCode}`, snap.deviceId ? { 'X-Lightline-Device': snap.deviceId } : {});
      if (res.ok && res.data && (res.data.mode === 'LIVE' || res.data.mode === 'SUPABASE_LIVE')) {
        const merged = mergeLiveSnapshot({ zones: [zone], bankWeather, marketRadar }, res.data, snap.stateCode);
        zone = merged.zones.find((z) => z.zoneId === zone.zoneId) || zone;
        bankWeather = merged.bankWeather;
        marketRadar = merged.marketRadar;
        result.fetched = true;
        bg.lastFetchAt = now.toISOString();
        const known = new Set([...snap.journal, ...bg.events].map((e) => e.id));
        const fresh: AgentEvent[] = [];
        if (zone.currentState !== 'UNKNOWN' && new Date(zone.lastUpdatedAt).getTime() > 0) {
          fresh.push({ id: `pw-${zone.zoneId}-${zone.lastUpdatedAt}`, t: 'POWER', at: zone.lastUpdatedAt, zoneId: zone.zoneId, state: zone.currentState, source: 'CROWD' });
        }
        for (const m of marketRadar) {
          if (m.stateCode !== snap.stateCode || m.isSample) continue;
          fresh.push({ id: `price-${m.id}`, t: 'PRICE', at: m.reportedAtIso, stateCode: m.stateCode, category: m.category, priceNgn: m.priceNgn, location: m.locationTitle, own: false });
        }
        bg.events = [...bg.events, ...fresh.filter((e) => !known.has(e.id))].slice(-500);
        // Later wake-ups start from the newest data
        env.kvSet(SNAPSHOT_KEY, JSON.stringify({ ...snap, zone, bankWeather, marketRadar }));
      }
    } catch {
      // Offline or server asleep: plan from what we have
    }
  }

  // 2. Re-run the Daily Guide on the phone
  const journalIds = new Set(snap.journal.map((e) => e.id));
  const ctx: AgentContext = {
    now,
    stateCode: snap.stateCode,
    stateName: snap.stateName,
    zoneId: zone.zoneId,
    zoneName: zone.neighborhood,
    zoneState: zone.isSample || stale(zone.lastUpdatedAt, now) ? 'UNKNOWN' : zone.currentState,
    gen: snap.gen,
    genLiveFuelLitres: liveFuelLitres(snap.gen, now),
    bankWeather: bankWeather.filter((b) => !b.isSample),
    marketRadar: marketRadar.filter((m) => !m.isSample),
    chores: snap.chores,
    ledger: snap.ledger.map((e) => ({ ...e, fingerprint: e.id, narration: '', maskedAccount: null })),
    journal: [...snap.journal, ...bg.events.filter((e) => !journalIds.has(e.id))],
    settings: snap.settings
  };
  const run = runAgent(ctx);
  result.ran = true;
  result.insights = run.insights.length;

  // 3. Plan with the same limits as the app, counting what either side already sent
  const governor = mergeGovernor(snap.governor, bg.delivered);
  const plan = planNudges(run.insights, governor, snap.settings, now);

  // 4. Schedule
  if (plan.scheduled.length) {
    const pcm = snap.settings.language === 'pcm';
    env.notify(
      plan.scheduled.map((n) => {
        const text = pcm ? n.insight.titlePcm : n.insight.title;
        return {
          id: notificationId(n.insight.key),
          title: 'Lightline: Wetin dey?',
          body: text,
          largeBody: `${text}\n\nWhy: ${n.insight.why}`,
          scheduleAt: new Date(Math.max(n.at.getTime(), now.getTime() + 5000))
        };
      })
    );
    const recorded = recordNudges({ ...governor, delivered: bg.delivered }, plan.scheduled, now);
    bg.delivered = recorded.delivered;
    result.scheduled = plan.scheduled.length;
  }

  const keepFrom = now.getTime() - KEEP_DAYS * 24 * HOUR;
  bg.delivered = bg.delivered.filter((d) => new Date(d.at).getTime() >= keepFrom);
  bg.lastTickAt = now.toISOString();
  bg.ticks += 1;
  env.kvSet(BG_STATE_KEY, JSON.stringify(bg));
  return result;
}
