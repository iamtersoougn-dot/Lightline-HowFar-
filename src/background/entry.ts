/**
 * Entry file for the background runner (bundled to public/runners/guide-runner.js by
 * scripts/build-runner.mjs). Connects the runner's built-in phone APIs to guideRunner.ts.
 *
 * Events:
 *   guideTick     Android wakes this on the schedule in capacitor.config.ts
 *   syncSnapshot  the app sends the Guide's latest data; gets back what the background did
 */
import { forgetBackground, guideTick, syncSnapshot, type GuideSnapshot, type RunnerEnv } from './guideRunner';

/* Globals provided by @capacitor/background-runner */
declare const CapacitorKV: { get(key: string): { value: string } | null; set(key: string, value: string): void };
declare const CapacitorNotifications: { schedule(list: unknown[]): void };
declare const CapacitorDevice: {
  getBatteryStatus(): { batteryLevel?: number; isCharging?: boolean };
  getNetworkStatus(): { connected?: boolean };
};
declare function addEventListener(
  event: string,
  handler: (resolve: (v?: unknown) => void, reject: (e?: unknown) => void, args: any) => void
): void;

const env: RunnerEnv = {
  kvGet: (key) => {
    try {
      const r = CapacitorKV.get(key);
      return r && typeof r.value === 'string' ? r.value : null;
    } catch {
      return null;
    }
  },
  kvSet: (key, value) => CapacitorKV.set(key, value),
  notify: (list) => CapacitorNotifications.schedule(list),
  now: () => new Date(),
  online: () => {
    try {
      return CapacitorDevice.getNetworkStatus().connected !== false;
    } catch {
      return true;
    }
  },
  battery: () => {
    try {
      const b = CapacitorDevice.getBatteryStatus();
      return { level: typeof b.batteryLevel === 'number' ? b.batteryLevel : null, charging: !!b.isCharging };
    } catch {
      return { level: null, charging: false };
    }
  },
  fetchJson: async (url, headers) => {
    const res = await fetch(url, { method: 'GET', headers });
    return { ok: res.ok, data: res.ok ? await res.json() : null };
  }
};

addEventListener('guideTick', (resolve, reject) => {
  guideTick(env).then(resolve, (err) => reject(String(err)));
});

addEventListener('syncSnapshot', (resolve, reject, args) => {
  try {
    resolve(syncSnapshot(env, args.snapshot as GuideSnapshot));
  } catch (err) {
    reject(String(err));
  }
});

addEventListener('forget', (resolve, reject) => {
  try {
    forgetBackground(env);
    resolve();
  } catch (err) {
    reject(String(err));
  }
});
