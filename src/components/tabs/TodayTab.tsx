import React from 'react';
import { Zap, Flame, AlertTriangle, BatteryCharging, Plus, Fuel } from 'lucide-react';
import { TARIFF_BANDS, TariffBand } from '../../data/nigeriaStates';
import WetinDeyStrip from '../../components/WetinDeyStrip';
import GuideCard from '../../components/guide/GuideCard';
import DemoBar from '../../components/guide/DemoBar';
import NudgeBanner from '../../components/guide/NudgeBanner';
import type { LightlineApp } from '../../hooks/useLightlineApp';
import SampleChip from '../SampleChip';

export default function TodayTab({ app }: { app: LightlineApp }) {
  const {
    stateCode,
    currentState,
    genState,
    chores,
    bankWeather,
    marketRadar,
    setActiveTab,
    showAddArea,
    setShowAddArea,
    newAreaName,
    setNewAreaName,
    newAreaDisco,
    setNewAreaDisco,
    newAreaBand,
    setNewAreaBand,
    batteryPercentage,
    simulateChargerPlugIn,
    stateZones,
    activeZone,
    liveGenMetrics,
    readyGridChores,
    setGuideSettingsOpen,
    guide,
    openTab,
    handleAddArea,
    handleZoneChange,
    handlePingPower,
    toggleGenerator,
    handleAddFuelLitres,
  } = app;

  return (
    <div className="space-y-4">
      {guide.settings.demoMode && <DemoBar guide={guide} />}
      <NudgeBanner
        nudges={guide.liveNudges}
        lang={guide.settings.language}
        onOpen={openTab}
        onDismiss={(n) => guide.hideNudge(n.key)}
      />
      <GuideCard guide={guide} onOpenTab={openTab} onOpenSettings={() => setGuideSettingsOpen(true)} />
      {/* In demo mode only the Guide shows demo data, so the strip is hidden to avoid mixed figures */}
      {!guide.settings.demoMode && <WetinDeyStrip
        stateName={currentState.name}
        stateCode={stateCode}
        zone={activeZone}
        genFuelLitres={liveGenMetrics.liveFuelRemainingLitres}
        genHoursLeft={liveGenMetrics.hoursRemaining}
        genRunning={genState.isRunning}
        readyChores={readyGridChores.length}
        pendingChores={chores.filter((c) => !c.completed).length}
        bankWeather={bankWeather}
        marketRadar={marketRadar}
        onOpen={(tab) => {
          setActiveTab(tab);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />}

      {/* Feeder Selector Card */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
              Your area ({currentState.name})
            </span>
            <select
              value={activeZone?.zoneId}
              onChange={(e) => handleZoneChange(e.target.value)}
              className="mt-1 block w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm font-semibold text-white focus:outline-none focus:border-emerald-500"
            >
              {stateZones.map((z) => (
                <option key={z.zoneId} value={z.zoneId}>
                  {z.neighborhood} ({z.discoName}
                  {z.tariffBand ? ` • ${z.tariffBand}` : ''})
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setShowAddArea((v) => !v)}
              className="mt-1.5 inline-flex items-center gap-1 text-xs text-emerald-300 font-semibold"
            >
              <Plus className="w-3.5 h-3.5" />
              {showAddArea ? 'Cancel' : 'My area is not listed'}
            </button>
          </div>

          {(import.meta.env.DEV || guide.settings.demoMode) && (
          <button
            onClick={simulateChargerPlugIn}
            className="self-start sm:self-end inline-flex items-center gap-1.5 text-xs px-3 py-2 rounded-xl bg-slate-800/90 hover:bg-slate-800 text-emerald-300 border border-slate-700"
          >
            <BatteryCharging className="w-3.5 h-3.5" />
            Test Charger Sensor ({batteryPercentage}%)
          </button>
          )}
        </div>

        {showAddArea && (
          <form
            onSubmit={handleAddArea}
            className="bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-2.5"
          >
            <p className="text-xs text-slate-300">
              Add your street, estate or feeder in {currentState.name}. Neighbours who add
              the same name share one status.
            </p>
            <input
              id="new-area-name"
              type="text"
              value={newAreaName}
              onChange={(e) => setNewAreaName(e.target.value)}
              placeholder={`e.g., ${currentState.capital} GRA or your estate name`}
              className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                id="new-area-disco"
                type="text"
                value={newAreaDisco}
                onChange={(e) => setNewAreaDisco(e.target.value)}
                placeholder={`DisCo: ${currentState.disco}`}
                className="min-w-0 bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white placeholder:text-slate-500"
              />
              <select
                id="new-area-band"
                value={newAreaBand}
                onChange={(e) => setNewAreaBand(e.target.value as TariffBand | '')}
                className="min-w-0 bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-2 text-xs text-slate-200"
              >
                <option value="">Band not sure</option>
                {TARIFF_BANDS.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              disabled={newAreaName.trim().length < 2}
              className="px-3 py-1.5 rounded-lg bg-emerald-500 disabled:opacity-40 text-slate-950 font-bold text-xs"
            >
              Add area
            </button>
          </form>
        )}

        {/* Current Grid Status Display */}
        {activeZone && (
          <div
            className={`rounded-2xl p-4 border ${
              activeZone.currentState === 'ON_GRID'
                ? 'bg-emerald-950/40 border-emerald-500/40'
                : activeZone.currentState === 'LOW_VOLTAGE'
                ? 'bg-amber-950/40 border-amber-500/40'
                : activeZone.currentState === 'UNKNOWN'
                ? 'bg-slate-950 border-slate-700'
                : 'bg-rose-950/30 border-rose-500/30'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-block w-2.5 h-2.5 rounded-full ${
                      activeZone.currentState === 'ON_GRID'
                        ? 'bg-emerald-400 animate-pulse'
                        : activeZone.currentState === 'LOW_VOLTAGE'
                        ? 'bg-amber-400'
                        : activeZone.currentState === 'UNKNOWN'
                        ? 'bg-slate-500'
                        : 'bg-rose-500'
                    }`}
                  />
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                    {activeZone.discoName}
                    {activeZone.tariffBand ? ` • ${activeZone.tariffBand}` : ''}
                    {activeZone.tariffRateNgnKwh
                      ? ` (₦${activeZone.tariffRateNgnKwh}/kWh)`
                      : ''}
                  </span>
                </div>
                <h2 className="text-xl font-extrabold mt-1 text-white">
                  {activeZone.currentState === 'ON_GRID'
                    ? 'UP NEPA! Grid Power Active'
                    : activeZone.currentState === 'LOW_VOLTAGE'
                    ? 'LOW VOLTAGE (Half-Current)'
                    : activeZone.currentState === 'UNKNOWN'
                    ? new Date(activeZone.lastUpdatedAt).getTime() > 0
                      ? 'No recent reports'
                      : 'No reports yet'
                    : 'NO LIGHT (Off-Grid)'}
                </h2>
                <p className="text-xs text-slate-300 mt-1">
                  {activeZone.currentState === 'UNKNOWN'
                    ? new Date(activeZone.lastUpdatedAt).getTime() > 0
                      ? 'Nobody has reported in the last 12 hours. Tap below to update your neighbours.'
                      : `Be the first in ${activeZone.neighborhood} to report. Tap a button below.`
                    : activeZone.isSample
                    ? 'Example only. Your report and your neighbours\' replace it.'
                    : `${activeZone.recentConfirmations} neighbour report${activeZone.recentConfirmations === 1 ? '' : 's'} in the last 90 min • Est. ${activeZone.estimatedVoltage}V`}
                </p>
                {activeZone.isSample && <SampleChip />}
              </div>

              <div className="text-right">
                <span className="text-[11px] text-slate-400 block">Last Ping</span>
                <span className="text-xs font-semibold text-slate-200">
                  {activeZone.currentState === 'UNKNOWN'
                    ? '—'
                    : new Date(activeZone.lastUpdatedAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                </span>
              </div>
            </div>

            {/* 1-Tap Crowdsourced Grid Buttons */}
            <div className="grid grid-cols-3 gap-2 mt-4">
              <button
                onClick={() => handlePingPower('ON_GRID')}
                className="py-2.5 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm transition"
              >
                <Zap className="w-4 h-4 fill-slate-950" />
                Up NEPA!
              </button>
              <button
                onClick={() => handlePingPower('LOW_VOLTAGE')}
                className="py-2.5 px-3 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-500/40 font-semibold text-xs flex items-center justify-center gap-1.5 transition"
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                Low Voltage
              </button>
              <button
                onClick={() => handlePingPower('OFF_GRID')}
                className="py-2.5 px-3 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 border border-rose-500/40 font-semibold text-xs flex items-center justify-center gap-1.5 transition"
              >
                They Took Light
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Generator & Inverter Runtime Engine */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Flame
              className={`w-5 h-5 ${
                genState.isRunning
                  ? 'text-orange-400 animate-bounce'
                  : 'text-slate-400'
              }`}
            />
            <div>
              <h3 className="font-bold text-sm text-white">
                Generator & Keg Fuel Tracker
              </h3>
              <p className="text-xs text-slate-400">
                Burn Rate: {genState.burnRateLitresPerHour}L/hr @ ₦
                {genState.fuelPricePerLitreNgn}/L
              </p>
            </div>
          </div>

          <button
            onClick={() => toggleGenerator()}
            className={`px-4 py-2 rounded-xl font-bold text-xs transition ${
              genState.isRunning
                ? 'bg-rose-500 text-white hover:bg-rose-400'
                : 'bg-orange-500 text-slate-950 hover:bg-orange-400'
            }`}
          >
            {genState.isRunning ? 'Stop Gen' : 'Start Generator'}
          </button>
        </div>

        {/* Fuel Gauge Bar */}
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs">
            <span className="text-slate-300 font-medium">
              Tank Level:{' '}
              <strong className="text-white">
                {liveGenMetrics.liveFuelRemainingLitres}L
              </strong>{' '}
              / {genState.tankCapacityLitres}L
            </span>
            <span className="text-orange-300 font-semibold">
              ~{liveGenMetrics.hoursRemaining} hrs runtime left
            </span>
          </div>
          <div className="w-full h-3 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
            <div
              className={`h-full transition-all duration-500 ${
                liveGenMetrics.liveFuelRemainingLitres <= 2.5
                  ? 'bg-rose-500'
                  : 'bg-gradient-to-r from-orange-500 to-amber-400'
              }`}
              style={{
                width: `${Math.min(
                  100,
                  (liveGenMetrics.liveFuelRemainingLitres /
                    genState.tankCapacityLitres) *
                    100
                )}%`
              }}
            />
          </div>
        </div>

        {/* Runtime Stats Grid */}
        <div className="grid grid-cols-3 gap-2.5 pt-1">
          <div className="bg-slate-950/90 border border-slate-800/80 rounded-xl p-2.5">
            <span className="text-[11px] text-slate-400 block">Est. Tank Empty</span>
            <span className="text-sm font-bold text-white mt-0.5 block">
              {liveGenMetrics.estimatedEmptyTimeLabel}
            </span>
          </div>
          <div className="bg-slate-950/90 border border-slate-800/80 rounded-xl p-2.5">
            <span className="text-[11px] text-slate-400 block">This Gen Session</span>
            <span className="text-sm font-bold text-orange-300 mt-0.5 block">
              ₦{liveGenMetrics.sessionCostNgn.toLocaleString()}
            </span>
          </div>
          <div className="bg-slate-950/90 border border-slate-800/80 rounded-xl p-2.5">
            <span className="text-[11px] text-slate-400 block">7-Day Gen Spend</span>
            <span className="text-sm font-bold text-slate-200 mt-0.5 block">
              ₦{liveGenMetrics.weeklyGenCostNgn.toLocaleString()}
            </span>
          </div>
        </div>

        {/* Quick Keg Top-Up Buttons */}
        <div className="flex items-center justify-between pt-2 border-t border-slate-800/80">
          <span className="text-xs text-slate-400">Pour from Jerrycan:</span>
          <div className="flex items-center gap-2">
            {[2, 5, 10].map((litres) => (
              <button
                key={litres}
                onClick={() => handleAddFuelLitres(litres)}
                className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 border border-slate-700"
              >
                +{litres}L
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
