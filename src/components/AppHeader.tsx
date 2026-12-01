import React from 'react';
import { Activity, Wifi, WifiOff, RefreshCw, MapPin } from 'lucide-react';
import { GEO_ZONES, NIGERIAN_STATES, StateCode } from '../data/nigeriaStates';
import type { LightlineApp } from '../hooks/useLightlineApp';

export default function AppHeader({ app }: { app: LightlineApp }) {
  const {
    stateCode,
    outboxCount,
    isOnline,
    isSyncing,
    handleStateChange,
    handleSyncOutbox,
  } = app;

  return (
    <>
      {/* Compact one-row header: brand, state picker, sync status. Never wraps on phones. */}
      <header
        className="sticky z-30 bg-slate-950/95 backdrop-blur-md border-b border-slate-800/80 px-4 py-2.5"
        style={{ top: 'env(safe-area-inset-top, 0px)' }}
      >
        <div className="max-w-2xl mx-auto flex items-center gap-2">
          <div className="flex items-center gap-2 shrink-0">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
              <Activity className="w-4 h-4" strokeWidth={2.75} />
            </div>
            <div className="leading-tight">
              <h1 className="font-extrabold text-sm tracking-tight text-white">Lightline</h1>
              <p className="text-[11px] font-semibold text-emerald-300">
                Wetin dey?
                <span className="hidden sm:inline font-normal text-slate-400">
                  {' '}
                  Light, bank network, prices & money
                </span>
              </p>
            </div>
          </div>

          {/* State picker: all 36 states + FCT, grouped by geopolitical zone */}
          <label htmlFor="state-picker" className="sr-only">
            Your state
          </label>
          <div className="relative flex-1 min-w-0 flex justify-end">
            <MapPin className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-emerald-400" />
            <select
              id="state-picker"
              value={stateCode}
              onChange={(e) => handleStateChange(e.target.value as StateCode)}
              className="w-full max-w-[13rem] appearance-none truncate bg-slate-900 border border-slate-800 rounded-lg pl-7 pr-7 py-1.5 text-xs font-semibold text-white focus:outline-none focus:border-emerald-500"
            >
              {GEO_ZONES.map((gz) => (
                <optgroup key={gz} label={gz}>
                  {NIGERIAN_STATES.filter((st) => st.zone === gz).map((st) => (
                    <option key={st.code} value={st.code}>
                      {st.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
            <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 text-[10px]">
              ▼
            </span>
          </div>

          <button
            onClick={() => handleSyncOutbox()}
            disabled={isSyncing}
            aria-label={
              outboxCount > 0 ? `Sync ${outboxCount} saved reports` : 'Sync now'
            }
            className="shrink-0 flex items-center gap-1 px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-300"
          >
            {isOnline ? (
              <Wifi className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <WifiOff className="w-3.5 h-3.5 text-amber-400" />
            )}
            <RefreshCw className={`w-3 h-3 ${isSyncing ? 'animate-spin' : ''}`} />
            {outboxCount > 0 && (
              <span className="px-1.5 bg-amber-500 text-slate-950 font-bold rounded-full text-[10px]">
                {outboxCount}
              </span>
            )}
          </button>
        </div>
      </header>
    </>
  );
}
