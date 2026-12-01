import React from 'react';
import { Zap, BatteryCharging, ArrowUpRight, Sparkles } from 'lucide-react';
import MoneyTab from './components/MoneyTab';
import GuideChat from './components/guide/GuideChat';
import GuideSettings from './components/guide/GuideSettings';
import AppHeader from './components/AppHeader';
import TodayTab from './components/tabs/TodayTab';
import BankTab from './components/tabs/BankTab';
import ChoresTab from './components/tabs/ChoresTab';
import FuelFareTab from './components/tabs/FuelFareTab';
import BottomNav from './components/BottomNav';
import { useLightlineApp } from './hooks/useLightlineApp';

export default function App() {
  const app = useLightlineApp();
  const {
    genState,
    chores,
    activeTab,
    setActiveTab,
    toastMessage,
    showToast,
    powerTransitionDetectedAt,
    dismissTransitionAlert,
    activeZone,
    liveGenMetrics,
    readyGridChores,
    chatOpen,
    setChatOpen,
    guideSettingsOpen,
    setGuideSettingsOpen,
    guide,
    handlePingPower,
    handleAddFuelLitres,
  } = app;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-40 selection:bg-emerald-500 selection:text-slate-950">
      <AppHeader app={app} />

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-md bg-emerald-950/95 border border-emerald-500/50 text-emerald-100 px-4 py-3 rounded-xl shadow-2xl flex items-center gap-2.5 text-sm font-medium">
          <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      <main className="max-w-2xl mx-auto px-4 pt-4 space-y-4">
        {/* Hardware Charger Auto-Detection Banner */}
        {powerTransitionDetectedAt && (
          <div className="bg-emerald-950/70 border border-emerald-500/50 rounded-2xl p-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <BatteryCharging className="w-6 h-6 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-emerald-200">
                  Phone Charger Voltage Detected!
                </p>
                <p className="text-xs text-emerald-300/80">
                  Did {activeZone?.discoName} just bring light in{' '}
                  {activeZone?.neighborhood}? Confirm to alert neighbors & trigger chores.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 self-end sm:self-center">
              <button
                onClick={() => handlePingPower('ON_GRID', 'CHARGER_HOOK')}
                className="px-3 py-1.5 rounded-lg bg-emerald-500 text-slate-950 font-bold text-xs hover:bg-emerald-400"
              >
                Confirm Up NEPA!
              </button>
              <button
                onClick={dismissTransitionAlert}
                className="px-2.5 py-1.5 rounded-lg bg-slate-900 text-slate-400 text-xs hover:text-slate-200"
              >
                It's Gen / Powerbank
              </button>
            </div>
          </div>
        )}

        {/* Active Grid Chore Alert Strip */}
        {readyGridChores.length > 0 && activeTab !== 'LIGHT_GEN' && (
          <div
            onClick={() => setActiveTab('CHORE_QUEUE')}
            className="cursor-pointer bg-amber-500/10 border border-amber-500/40 rounded-xl p-3 flex items-center justify-between gap-3 hover:bg-amber-500/15 transition"
          >
            <div className="flex items-center gap-2.5">
              <Zap className="w-4 h-4 text-amber-400 shrink-0" />
              <p className="text-xs font-medium text-amber-200">
                <strong className="font-bold">Grid is ON:</strong> You have{' '}
                {readyGridChores.length} power-triggered chore(s) waiting (e.g.,{' '}
                {readyGridChores[0].title}).
              </p>
            </div>
            <ArrowUpRight className="w-4 h-4 text-amber-400 shrink-0" />
          </div>
        )}

        {/* =================================================================== */}
        {/* TAB 1: UP NEPA & GENERATOR FUEL CALCULATOR                          */}
        {/* =================================================================== */}
        {activeTab === 'LIGHT_GEN' && (
          <TodayTab app={app} />
        )}

        {/* =================================================================== */}
        {/* TAB 2: LIVE BANK & POS NETWORK WEATHER                              */}
        {/* =================================================================== */}
        {activeTab === 'BANK_WEATHER' && (
          <BankTab app={app} />
        )}

        {/* =================================================================== */}
        {/* TAB 3: POWER-TRIGGERED CHORE QUEUE                                  */}
        {/* =================================================================== */}
        {activeTab === 'CHORE_QUEUE' && (
          <ChoresTab app={app} />
        )}

        {/* =================================================================== */}
        {/* TAB 4: STREET FUEL, GAS & ALONG-FARE RADAR                          */}
        {/* =================================================================== */}
        {activeTab === 'FUEL_RADAR' && (
          <FuelFareTab app={app} />
        )}
        {/* =================================================================== */}
        {/* TAB 5: MONEY ALERTS (ON-DEVICE BANK ALERT PARSER)                   */}
        {/* =================================================================== */}
        {activeTab === 'MONEY' && (
          <MoneyTab
            fuelPricePerLitreNgn={genState.fuelPricePerLitreNgn}
            tankSpaceLitres={genState.tankCapacityLitres - liveGenMetrics.liveFuelRemainingLitres}
            onAddFuelToGen={handleAddFuelLitres}
            showToast={showToast}
          />
        )}
      </main>

      {/* Ask the Daily Guide */}
      {!chatOpen && (
        <button
          type="button"
          onClick={() => setChatOpen(true)}
          className="fixed z-40 inline-flex items-center gap-1.5 pl-3 pr-3.5 py-2.5 rounded-full bg-emerald-500 text-slate-950 font-bold text-sm shadow-lg shadow-emerald-950/60"
          style={{
            right: 'max(16px, env(safe-area-inset-right, 0px))',
            bottom: 'calc(5.25rem + env(safe-area-inset-bottom, 0px))'
          }}
        >
          <Sparkles className="w-4 h-4" />
          {guide.settings.language === 'pcm' ? 'Ask am' : 'Ask Guide'}
        </button>
      )}
      {chatOpen && <GuideChat guide={guide} onClose={() => setChatOpen(false)} />}
      {guideSettingsOpen && (
        <GuideSettings guide={guide} onClose={() => setGuideSettingsOpen(false)} showToast={showToast} />
      )}

      <BottomNav app={app} />
    </div>
  );
}
