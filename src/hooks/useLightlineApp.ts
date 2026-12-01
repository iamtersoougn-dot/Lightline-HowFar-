/**
 * Lightline's app state and actions (everything except how screens look).
 * Each screen in src/components/tabs/ receives this object as `app`.
 */
import React, { useState, useEffect, useMemo } from 'react';
import { Fuel } from 'lucide-react';
import { StateCode, TariffBand, getState } from '../data/nigeriaStates';
import { BankChannel, BankWeatherItem, FeederZoneStatus, GeneratorState, GridPowerState, MarketRadarItem, PowerTriggeredChore, TransferOutcome } from '../types/rhythm';
import { OfflineSyncEngine } from '../services/offlineSyncEngine';
import { useHardwarePowerSensor } from '../hooks/useHardwarePowerSensor';
import { useDailyGuide } from '../hooks/useDailyGuide';
import type { AgentEvent } from '../agent/types';

export type ActiveTab = 'LIGHT_GEN' | 'BANK_WEATHER' | 'CHORE_QUEUE' | 'FUEL_RADAR' | 'MONEY';

export function useLightlineApp() {
  // Core Persistent State
  const [stateCode, setStateCode] = useState<StateCode>(() => OfflineSyncEngine.getSelectedState());
  const currentState = getState(stateCode);
  const [zones, setZones] = useState<FeederZoneStatus[]>(() => OfflineSyncEngine.getZones());
  const [selectedZoneId, setSelectedZoneId] = useState<string>(() =>
    OfflineSyncEngine.getSelectedZoneId()
  );
  const [genState, setGenState] = useState<GeneratorState>(() =>
    OfflineSyncEngine.getGeneratorState()
  );
  const [chores, setChores] = useState<PowerTriggeredChore[]>(() =>
    OfflineSyncEngine.getChores()
  );
  const [bankWeather, setBankWeather] = useState<BankWeatherItem[]>(() =>
    OfflineSyncEngine.getBankWeather()
  );
  const [marketRadar, setMarketRadar] = useState<MarketRadarItem[]>(() =>
    OfflineSyncEngine.getMarketRadar()
  );
  const [outboxCount, setOutboxCount] = useState<number>(
    () => OfflineSyncEngine.getOutbox().length
  );

  // UI & Runtime State
  const [activeTab, setActiveTab] = useState<ActiveTab>('LIGHT_GEN');
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [nowTick, setNowTick] = useState<number>(Date.now());

  // Add-your-area form
  const [showAddArea, setShowAddArea] = useState(false);
  const [newAreaName, setNewAreaName] = useState('');
  const [newAreaDisco, setNewAreaDisco] = useState('');
  const [newAreaBand, setNewAreaBand] = useState<TariffBand | ''>('');

  // Chore Form State
  const [newChoreTitle, setNewChoreTitle] = useState('');
  const [newChoreCategory, setNewChoreCategory] =
    useState<PowerTriggeredChore['category']>('WATER_PUMP');
  const [newChoreHeavy, setNewChoreHeavy] = useState(true);

  // Market Radar Form State
  const [newRadarLocation, setNewRadarLocation] = useState('');
  const [newRadarCategory, setNewRadarCategory] =
    useState<MarketRadarItem['category']>('PMS_FUEL');
  const [newRadarPrice, setNewRadarPrice] = useState('1020');
  const [newRadarQueue, setNewRadarQueue] =
    useState<MarketRadarItem['queueSeverity']>('MOVING_FAST');
  const [newRadarNotes, setNewRadarNotes] = useState('');

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3800);
  };

  // Hardware Charger Hook
  const {
    isDevicePluggedIn,
    batteryPercentage,
    powerTransitionDetectedAt,
    dismissTransitionAlert,
    simulateChargerPlugIn
  } = useHardwarePowerSensor(() => {
    showToast('⚡ Charger voltage detected! Did AEDC/EKEDC just bring light?');
  });

  // Live 5-second ticker for Generator Fuel Burn math
  useEffect(() => {
    const interval = setInterval(() => {
      setNowTick(Date.now());
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  // Network Connectivity & Outbox Auto-Flush
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      handleSyncOutbox();
    };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // On launch: push anything queued offline, then pull the latest crowd data
    handleSyncOutbox(true);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const stateZones = useMemo(
    () => zones.filter((z) => z.stateCode === stateCode),
    [zones, stateCode]
  );

  const activeZone = useMemo(() => {
    const z = stateZones.find((x) => x.zoneId === selectedZoneId) || stateZones[0];
    // Example areas shipped with the app have no real reports: show them as such everywhere
    // (status card, chore alerts, Today tiles). Demo mode is where the app shows full data.
    if (z?.isSample) {
      return { ...z, currentState: 'UNKNOWN' as const, recentConfirmations: 0, estimatedVoltage: 0, lastUpdatedAt: new Date(0).toISOString() };
    }
    // A report older than 12 hours says nothing about the light now
    if (z && !z.isSample && z.currentState !== 'UNKNOWN' && staleReport(z.lastUpdatedAt)) {
      return { ...z, currentState: 'UNKNOWN' as const, recentConfirmations: 0 };
    }
    return z;
    // nowTick: re-check staleness as time passes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stateZones, selectedZoneId, Math.floor(nowTick / 600_000)]);

  // Live Generator Fuel Calculations
  const liveGenMetrics = useMemo(() => {
    if (!genState.isRunning || !genState.startedAtIso) {
      const hoursLeft =
        genState.currentFuelLitres / Math.max(0.2, genState.burnRateLitresPerHour);
      return {
        elapsedHours: 0,
        liveFuelRemainingLitres: Number(genState.currentFuelLitres.toFixed(2)),
        hoursRemaining: Number(hoursLeft.toFixed(1)),
        estimatedEmptyTimeLabel: 'Gen is Standby',
        sessionCostNgn: 0,
        weeklyGenCostNgn: Math.round(
          genState.totalGenHoursThisWeek *
            genState.burnRateLitresPerHour *
            genState.fuelPricePerLitreNgn
        )
      };
    }

    const elapsedMs = Math.max(0, nowTick - new Date(genState.startedAtIso).getTime());
    const elapsedHours = elapsedMs / (1000 * 60 * 60);
    const burnedLitres = elapsedHours * genState.burnRateLitresPerHour;
    const liveFuelRemainingLitres = Math.max(
      0,
      Number((genState.fuelLevelAtStartLitres - burnedLitres).toFixed(2))
    );
    const hoursRemaining =
      liveFuelRemainingLitres / Math.max(0.2, genState.burnRateLitresPerHour);

    const emptyTimestamp = new Date(nowTick + hoursRemaining * 3600 * 1000);
    const estimatedEmptyTimeLabel =
      liveFuelRemainingLitres <= 0.05
        ? 'TANK EMPTY!'
        : emptyTimestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const sessionCostNgn = Math.round(burnedLitres * genState.fuelPricePerLitreNgn);
    const weeklyGenCostNgn = Math.round(
      (genState.totalGenHoursThisWeek + elapsedHours) *
        genState.burnRateLitresPerHour *
        genState.fuelPricePerLitreNgn
    );

    return {
      elapsedHours: Number(elapsedHours.toFixed(2)),
      liveFuelRemainingLitres,
      hoursRemaining: Number(hoursRemaining.toFixed(1)),
      estimatedEmptyTimeLabel,
      sessionCostNgn,
      weeklyGenCostNgn
    };
  }, [genState, nowTick]);

  // Ready-to-run chores when Grid is ON_GRID
  const readyGridChores = useMemo(
    () =>
      chores.filter(
        (c) =>
          !c.completed &&
          c.triggerCondition === 'ON_GRID_RESTORED' &&
          activeZone?.currentState === 'ON_GRID' &&
          // Example areas say nothing about the user's real light
          !activeZone.isSample
      ),
    [chores, activeZone]
  );

  // ------------------------------------------------------------------ Daily Guide agent
  const [ledgerVersion, setLedgerVersion] = useState(0);
  useEffect(() => setLedgerVersion((v) => v + 1), [activeTab]);
  const [chatOpen, setChatOpen] = useState(false);
  const [guideSettingsOpen, setGuideSettingsOpen] = useState(false);
  const guide = useDailyGuide({
    stateCode,
    stateName: currentState.name,
    zone: activeZone,
    gen: genState,
    genLiveFuelLitres: liveGenMetrics.liveFuelRemainingLitres,
    bankWeather,
    marketRadar,
    chores,
    isOnline,
    batteryPct: batteryPercentage,
    isCharging: isDevicePluggedIn,
    ledgerVersion
  });

  /** Crowd data that arrives from the server becomes part of the Guide's memory. */
  const recordSnapshot = (snapshot: { zones: FeederZoneStatus[]; marketRadar: MarketRadarItem[] }, code: StateCode) => {
    const events: AgentEvent[] = [];
    const mine = snapshot.zones.find((z) => z.zoneId === OfflineSyncEngine.getSelectedZoneId());
    if (mine && mine.currentState !== 'UNKNOWN' && new Date(mine.lastUpdatedAt).getTime() > 0) {
      events.push({ id: `pw-${mine.zoneId}-${mine.lastUpdatedAt}`, t: 'POWER', at: mine.lastUpdatedAt, zoneId: mine.zoneId, state: mine.currentState, source: 'CROWD' });
    }
    for (const m of snapshot.marketRadar) {
      if (m.stateCode !== code) continue;
      events.push({ id: `price-${m.id}`, t: 'PRICE', at: m.reportedAtIso, stateCode: m.stateCode, category: m.category, priceNgn: m.priceNgn, location: m.locationTitle, own: false });
    }
    guide.record(events);
  };

  const openTab = (tab: ActiveTab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Handlers
  const handleStateChange = (next: StateCode) => {
    setStateCode(next);
    OfflineSyncEngine.setSelectedState(next);
    setShowAddArea(false);
    const firstZone = zones.find((z) => z.stateCode === next);
    if (firstZone) {
      setSelectedZoneId(firstZone.zoneId);
      OfflineSyncEngine.setSelectedZoneId(firstZone.zoneId);
    }
    // Pull the latest reports for the new state if we are online
    OfflineSyncEngine.pullLiveSnapshot(next).then((snapshot) => {
      if (!snapshot) return;
      recordSnapshot(snapshot, next);
      setZones(snapshot.zones);
      setBankWeather(snapshot.bankWeather);
      setMarketRadar(snapshot.marketRadar);
    });
  };

  const handleAddArea = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newAreaName.trim();
    if (name.length < 2) return;
    const { zones: updated, zoneId } = OfflineSyncEngine.addArea(
      stateCode,
      name,
      newAreaDisco || currentState.disco,
      newAreaBand || null
    );
    setZones(updated);
    setSelectedZoneId(zoneId);
    OfflineSyncEngine.setSelectedZoneId(zoneId);
    setNewAreaName('');
    setNewAreaDisco('');
    setNewAreaBand('');
    setShowAddArea(false);
    showToast(`📍 ${name} added. Report light status so neighbours can see it.`);
  };

  const handleZoneChange = (zoneId: string) => {
    setSelectedZoneId(zoneId);
    OfflineSyncEngine.setSelectedZoneId(zoneId);
  };

  const handlePingPower = (
    newState: GridPowerState,
    source: 'MANUAL' | 'CHARGER_HOOK' = 'MANUAL'
  ) => {
    if (!activeZone) return;
    const updated = OfflineSyncEngine.recordPowerPing(
      activeZone.zoneId,
      newState,
      source
    );
    const pinged = updated.find((z) => z.zoneId === activeZone.zoneId);
    if (pinged) {
      guide.record([{ id: `pw-${pinged.zoneId}-${pinged.lastUpdatedAt}`, t: 'POWER', at: pinged.lastUpdatedAt, zoneId: pinged.zoneId, state: newState, source: 'SELF' }]);
    }
    setZones(updated);
    setOutboxCount(OfflineSyncEngine.getOutbox().length);
    dismissTransitionAlert();

    if (newState === 'ON_GRID') {
      // Automatically offer to stop generator if running
      if (genState.isRunning) {
        toggleGenerator(false);
        showToast('⚡ Up NEPA confirmed! Generator switched to Standby to save fuel.');
      } else {
        showToast(`⚡ Up NEPA logged for ${activeZone.neighborhood}!`);
      }
    } else if (newState === 'OFF_GRID') {
      showToast(`🕯️ Outage logged for ${activeZone.neighborhood}.`);
    } else {
      showToast(`⚠️ Low voltage (Half-current) logged. Unplug fridge & iron!`);
    }
  };

  const toggleGenerator = (forceState?: boolean) => {
    const nextRunning = forceState !== undefined ? forceState : !genState.isRunning;

    if (nextRunning) {
      const updated: GeneratorState = {
        ...genState,
        isRunning: true,
        startedAtIso: new Date().toISOString(),
        fuelLevelAtStartLitres: genState.currentFuelLitres
      };
      setGenState(updated);
      OfflineSyncEngine.saveGeneratorState(updated);
      showToast('⛽ Generator started. Live fuel burn timer active.');
    } else {
      if (genState.startedAtIso && liveGenMetrics.elapsedHours >= 0.05) {
        guide.record([{
          id: `gen-${genState.startedAtIso}`,
          t: 'GEN_RUN',
          at: new Date().toISOString(),
          startedAt: genState.startedAtIso,
          hours: liveGenMetrics.elapsedHours,
          litres: Number((liveGenMetrics.elapsedHours * genState.burnRateLitresPerHour).toFixed(2))
        }]);
      }
      const updated: GeneratorState = {
        ...genState,
        isRunning: false,
        startedAtIso: null,
        currentFuelLitres: liveGenMetrics.liveFuelRemainingLitres,
        fuelLevelAtStartLitres: liveGenMetrics.liveFuelRemainingLitres,
        totalGenHoursThisWeek: Number(
          (genState.totalGenHoursThisWeek + liveGenMetrics.elapsedHours).toFixed(2)
        )
      };
      setGenState(updated);
      OfflineSyncEngine.saveGeneratorState(updated);
    }
  };

  const handleAddFuelLitres = (litresToAdd: number) => {
    const capped = Math.min(
      genState.tankCapacityLitres,
      Number((liveGenMetrics.liveFuelRemainingLitres + litresToAdd).toFixed(1))
    );
    // If the gen is running, bank the hours burned so far before restarting the session clock
    const nowIso = new Date().toISOString();
    const events: AgentEvent[] = [{ id: `fuel-${nowIso}`, t: 'GEN_FUEL', at: nowIso, litres: litresToAdd }];
    if (genState.isRunning && genState.startedAtIso && liveGenMetrics.elapsedHours >= 0.05) {
      events.push({
        id: `gen-${genState.startedAtIso}`,
        t: 'GEN_RUN',
        at: nowIso,
        startedAt: genState.startedAtIso,
        hours: liveGenMetrics.elapsedHours,
        litres: Number((liveGenMetrics.elapsedHours * genState.burnRateLitresPerHour).toFixed(2))
      });
    }
    guide.record(events);
    const updated: GeneratorState = {
      ...genState,
      currentFuelLitres: capped,
      fuelLevelAtStartLitres: capped,
      startedAtIso: genState.isRunning ? new Date().toISOString() : null,
      totalGenHoursThisWeek: genState.isRunning
        ? Number((genState.totalGenHoursThisWeek + liveGenMetrics.elapsedHours).toFixed(2))
        : genState.totalGenHoursThisWeek
    };
    setGenState(updated);
    OfflineSyncEngine.saveGeneratorState(updated);
    showToast(`⛽ Added ${litresToAdd}L to keg/tank (${capped}L total).`);
  };

  const handleBankTelemetryVote = (
    institutionId: string,
    channel: BankChannel,
    outcome: TransferOutcome
  ) => {
    const updated = OfflineSyncEngine.recordBankReport(institutionId, channel, outcome);
    const atIso = new Date().toISOString();
    guide.record([{ id: `bank-${institutionId}-${atIso}`, t: 'BANK', at: atIso, institutionId, channel, outcome }]);
    setBankWeather(updated);
    setOutboxCount(OfflineSyncEngine.getOutbox().length);
    showToast(
      outcome === 'INSTANT'
        ? '✅ Logged: Instant alert confirmed!'
        : '⚠️ Logged: Network delay recorded for neighbors.'
    );
  };

  const handleToggleChore = (id: string) => {
    const updated = chores.map((c) =>
      c.id === id ? { ...c, completed: !c.completed } : c
    );
    setChores(updated);
    OfflineSyncEngine.saveChores(updated);
  };

  const handleAddChore = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChoreTitle.trim()) return;
    const item: PowerTriggeredChore = {
      id: `chore-${Date.now()}`,
      title: newChoreTitle.trim(),
      category: newChoreCategory,
      triggerCondition: 'ON_GRID_RESTORED',
      estimatedMinutes: 25,
      requiresHeavyLoad: newChoreHeavy,
      completed: false,
      createdAtIso: new Date().toISOString()
    };
    const updated = [item, ...chores];
    setChores(updated);
    OfflineSyncEngine.saveChores(updated);
    setNewChoreTitle('');
    showToast('📌 Added to Power-Triggered Chore Queue.');
  };

  const handleAddRadarReport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRadarLocation.trim() || !newRadarPrice) return;
    const unitLabel =
      newRadarCategory === 'PMS_FUEL' || newRadarCategory === 'DIESEL'
        ? 'per Litre'
        : newRadarCategory === 'COOKING_GAS'
        ? 'per Kg'
        : 'per Seat';

    const updated = OfflineSyncEngine.addMarketRadarReport({
      stateCode,
      category: newRadarCategory,
      locationTitle: newRadarLocation.trim(),
      priceNgn: Number(newRadarPrice),
      unitLabel,
      queueSeverity: newRadarQueue,
      posAccepted: true,
      notes: newRadarNotes.trim() || 'Confirmed on ground.'
    });

    const mineReport = updated[0];
    guide.record([{ id: `price-${mineReport.id}`, t: 'PRICE', at: mineReport.reportedAtIso, stateCode: mineReport.stateCode, category: mineReport.category, priceNgn: mineReport.priceNgn, location: mineReport.locationTitle, own: true }]);
    setMarketRadar(updated);
    setOutboxCount(OfflineSyncEngine.getOutbox().length);
    setNewRadarLocation('');
    setNewRadarNotes('');
    showToast('📍 Street price & queue update broadcasted!');
  };

  const handleSyncOutbox = async (silent = false) => {
    setIsSyncing(true);
    const result = await OfflineSyncEngine.flushOutbox();
    setOutboxCount(result.remainingCount);
    const snapshot = await OfflineSyncEngine.pullLiveSnapshot(
      OfflineSyncEngine.getSelectedState()
    );
    if (snapshot) {
      recordSnapshot(snapshot, OfflineSyncEngine.getSelectedState());
      setZones(snapshot.zones);
      setBankWeather(snapshot.bankWeather);
      setMarketRadar(snapshot.marketRadar);
    }
    setIsSyncing(false);
    if (silent) return;
    if (result.flushedCount > 0) {
      showToast(`☁️ Synced ${result.flushedCount} offline telemetry reports!`);
    } else if (result.remainingCount === 0) {
      showToast('✓ All local data is backed up.');
    } else {
      showToast('📦 Saved to local outbox. Will auto-sync when network stabilizes.');
    }
  };


  return {
    stateCode,
    setStateCode,
    currentState,
    zones,
    setZones,
    selectedZoneId,
    setSelectedZoneId,
    genState,
    setGenState,
    chores,
    setChores,
    bankWeather,
    setBankWeather,
    marketRadar,
    setMarketRadar,
    outboxCount,
    setOutboxCount,
    activeTab,
    setActiveTab,
    isOnline,
    setIsOnline,
    isSyncing,
    setIsSyncing,
    toastMessage,
    setToastMessage,
    nowTick,
    setNowTick,
    showAddArea,
    setShowAddArea,
    newAreaName,
    setNewAreaName,
    newAreaDisco,
    setNewAreaDisco,
    newAreaBand,
    setNewAreaBand,
    newChoreTitle,
    setNewChoreTitle,
    newChoreCategory,
    setNewChoreCategory,
    newChoreHeavy,
    setNewChoreHeavy,
    newRadarLocation,
    setNewRadarLocation,
    newRadarCategory,
    setNewRadarCategory,
    newRadarPrice,
    setNewRadarPrice,
    newRadarQueue,
    setNewRadarQueue,
    newRadarNotes,
    setNewRadarNotes,
    showToast,
    isDevicePluggedIn,
    batteryPercentage,
    powerTransitionDetectedAt,
    dismissTransitionAlert,
    simulateChargerPlugIn,
    stateZones,
    activeZone,
    liveGenMetrics,
    readyGridChores,
    ledgerVersion,
    setLedgerVersion,
    chatOpen,
    setChatOpen,
    guideSettingsOpen,
    setGuideSettingsOpen,
    guide,
    recordSnapshot,
    openTab,
    handleStateChange,
    handleAddArea,
    handleZoneChange,
    handlePingPower,
    toggleGenerator,
    handleAddFuelLitres,
    handleBankTelemetryVote,
    handleToggleChore,
    handleAddChore,
    handleAddRadarReport,
    handleSyncOutbox,
  };
}

export type LightlineApp = ReturnType<typeof useLightlineApp>;

/** True when a light report is more than 12 hours old. */
function staleReport(iso: string): boolean {
  const t = new Date(iso).getTime();
  return t > 0 && Date.now() - t > 12 * 3_600_000;
}
