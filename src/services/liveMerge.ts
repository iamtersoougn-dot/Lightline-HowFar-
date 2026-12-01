/**
 * Merges the server's live snapshot (/api/v1/bootstrap) into local data. Pure functions with
 * no storage access, shared by the app (offlineSyncEngine) and the background Guide, so both
 * read live reports the same way.
 */
import type { BankChannel, BankWeatherItem, FeederZoneStatus, MarketRadarItem, StateCode } from '../types/rhythm';

export interface LocalData {
  zones: FeederZoneStatus[];
  bankWeather: BankWeatherItem[];
  marketRadar: MarketRadarItem[];
}

export function mergeLiveSnapshot(local: LocalData, data: any, code: StateCode): LocalData & {
  changed: { zones: boolean; bankWeather: boolean; marketRadar: boolean };
} {
  const changed = { zones: false, bankWeather: false, marketRadar: false };
  // Zones: server rows win by id; areas this phone added that the server lacks are kept
  let zones = local.zones;
  if (Array.isArray(data.zones) && data.zones.length > 0) {
    const serverZones: FeederZoneStatus[] = data.zones.map((r: any) => ({
      zoneId: r.zone_id,
      stateCode: r.state_code,
      neighborhood: r.neighborhood,
      discoName: r.disco_name,
      tariffBand: r.tariff_band ?? null,
      tariffRateNgnKwh: r.tariff_rate_ngn_kwh == null ? null : Number(r.tariff_rate_ngn_kwh),
      currentState: r.current_state,
      lastUpdatedAt: r.last_updated_at,
      recentConfirmations: Number(r.recent_confirmations),
      estimatedVoltage: Number(r.estimated_voltage)
    }));
    const serverIds = new Set(serverZones.map((z) => z.zoneId));
    zones = [...zones.filter((z) => !serverIds.has(z.zoneId)), ...serverZones];
    changed.zones = true;
  }

  // Bank weather: the view returns one row per institution+channel (last 60 minutes).
  // Live data replaces the example figures. A bank with no reports in the last hour keeps
  // its card but shows "no recent reports" instead of old numbers.
  let bankWeather = local.bankWeather;
  if (Array.isArray(data.bankWeather)) {
    const byInst = new Map<string, BankWeatherItem>(
      bankWeather.map((b) => [
        b.institutionId,
        { ...b, isSample: false, liveChannels: [], reportsLastHour: 0, statusAdvisory: 'SMOOTH' as const }
      ])
    );
    const latencyAcc = new Map<string, { sum: number; n: number }>();
    for (const r of data.bankWeather) {
      const base: BankWeatherItem = byInst.get(r.institution_id) || {
        institutionId: r.institution_id,
        institutionName: r.institution_name,
        institutionType: r.institution_type,
        appTransferSuccessPct: 0,
        posCardSuccessPct: 0,
        ussdSuccessPct: 0,
        avgLatencySec: 0,
        reportsLastHour: 0,
        statusAdvisory: 'SMOOTH',
        lastUpdatedIso: r.last_reported_at,
        isSample: false,
        liveChannels: []
      };
      if (!latencyAcc.has(r.institution_id)) latencyAcc.set(r.institution_id, { sum: 0, n: 0 });
      const pct = Number(r.success_rate_pct);
      if (r.channel === 'APP_TRANSFER') base.appTransferSuccessPct = pct;
      if (r.channel === 'POS_CARD') base.posCardSuccessPct = pct;
      if (r.channel === 'USSD') base.ussdSuccessPct = pct;
      base.liveChannels = [...new Set([...(base.liveChannels || []), r.channel as BankChannel])];
      base.reportsLastHour += Number(r.total_reports_60m);
      const acc = latencyAcc.get(r.institution_id)!;
      acc.sum += Number(r.avg_latency_sec) * Number(r.total_reports_60m);
      acc.n += Number(r.total_reports_60m);
      base.avgLatencySec = Math.round(acc.sum / Math.max(1, acc.n));
      if (r.last_reported_at > base.lastUpdatedIso) base.lastUpdatedIso = r.last_reported_at;
      // Status from the channels people actually reported (app and POS matter most)
      const main = (['APP_TRANSFER', 'POS_CARD'] as BankChannel[]).filter((c) => base.liveChannels!.includes(c));
      const pcts = (main.length ? main : base.liveChannels!).map((c) =>
        c === 'APP_TRANSFER' ? base.appTransferSuccessPct : c === 'POS_CARD' ? base.posCardSuccessPct : base.ussdSuccessPct
      );
      const minMain = Math.min(...pcts);
      base.statusAdvisory =
        minMain >= 80 ? 'SMOOTH' : minMain >= 60 ? 'SLIGHT_DELAY' : 'HIGH_FAILURE_HOLD_ON';
      byInst.set(r.institution_id, base);
    }
    bankWeather = Array.from(byInst.values());
    changed.bankWeather = true;
  }

  // Market radar: server feed for this state, other states stay cached
  let marketRadar = local.marketRadar;
  if (Array.isArray(data.marketRadar)) {
    const serverItems: MarketRadarItem[] = data.marketRadar.map((r: any) => ({
      id: r.id,
      stateCode: r.state_code,
      category: r.category,
      locationTitle: r.location_title,
      priceNgn: Number(r.price_ngn),
      unitLabel: r.unit_label,
      queueSeverity: r.queue_severity,
      posAccepted: Boolean(r.pos_accepted),
      notes: r.notes || '',
      reportedAtIso: r.created_at
    }));
    marketRadar = [...serverItems, ...marketRadar.filter((m) => m.stateCode !== code)];
    changed.marketRadar = true;
  }

  return { zones, bankWeather, marketRadar, changed };
}
