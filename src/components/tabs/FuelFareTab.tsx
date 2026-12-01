import React from 'react';
import { Fuel } from 'lucide-react';
import { MarketRadarItem } from '../../types/rhythm';
import type { LightlineApp } from '../../hooks/useLightlineApp';
import SampleChip from '../SampleChip';

export default function FuelFareTab({ app }: { app: LightlineApp }) {
  const {
    stateCode,
    currentState,
    marketRadar,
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
    handleAddRadarReport,
  } = app;

  return (
    <div className="space-y-4">
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-4">
        <div>
          <h2 className="text-base font-bold text-white">
            {currentState.name} Fuel, Gas & Fare Radar
          </h2>
          <p className="text-xs text-slate-400">
            Real street prices and queue status reported by commuters today.
          </p>
        </div>

        {/* Quick Crowdsource Report Form */}
        <form
          onSubmit={handleAddRadarReport}
          className="bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-2.5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              type="text"
              value={newRadarLocation}
              onChange={(e) => setNewRadarLocation(e.target.value)}
              placeholder={
                stateCode === 'FC'
                  ? 'e.g., Conoil Gwarinpa or Berger -> Wuse'
                  : stateCode === 'LA'
                  ? 'e.g., Mobil Opebi or Oshodi -> VI'
                  : `e.g., NNPC ${currentState.capital} or Motor park -> Market`
              }
              className="bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white"
            />
            <div className="flex gap-2">
              <select
                value={newRadarCategory}
                onChange={(e) =>
                  setNewRadarCategory(
                    e.target.value as MarketRadarItem['category']
                  )
                }
                className="bg-slate-900 border border-slate-800 rounded-lg px-2 py-2 text-xs text-slate-200 flex-1"
              >
                <option value="PMS_FUEL">Fuel (PMS)</option>
                <option value="COOKING_GAS">Cooking Gas (LPG)</option>
                <option value="ROUTE_FARE">Bus / Along Fare</option>
                <option value="DIESEL">Diesel (AGO)</option>
              </select>
              <input
                type="number"
                value={newRadarPrice}
                onChange={(e) => setNewRadarPrice(e.target.value)}
                placeholder="₦ Price"
                className="w-24 bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-2 text-xs text-white"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <select
              value={newRadarQueue}
              onChange={(e) =>
                setNewRadarQueue(
                  e.target.value as MarketRadarItem['queueSeverity']
                )
              }
              className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-200"
            >
              <option value="NO_QUEUE">No Queue / Free Flow</option>
              <option value="MOVING_FAST">Moving Fast</option>
              <option value="LONG_HOLDUP">Long Queue / Hold-Up</option>
              <option value="LOCKED_UP">Locked Up / No Product</option>
            </select>

            <input
              type="text"
              value={newRadarNotes}
              onChange={(e) => setNewRadarNotes(e.target.value)}
              placeholder="Short note (e.g., POS working, 4 pumps active)"
              className="flex-1 min-w-[160px] bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white"
            />

            <button
              type="submit"
              className="px-3 py-1.5 rounded-lg bg-emerald-500 text-slate-950 font-bold text-xs hover:bg-emerald-400"
            >
              Post Update
            </button>
          </div>
        </form>

        {/* Radar Feed */}
        {!marketRadar.some((item) => item.stateCode === stateCode) && (
          <p className="text-xs text-slate-400 bg-slate-950 border border-dashed border-slate-700 rounded-xl p-4">
            No prices reported in {currentState.name} yet. Seen a fuel price, gas refill or bus
            fare today? Post it above and neighbours in {currentState.capital} will see it.
          </p>
        )}
        <div className="space-y-2.5">
          {marketRadar
            .filter((item) => item.stateCode === stateCode)
            .map((item) => (
              <div
                key={item.id}
                className="bg-slate-950 border border-slate-800 rounded-xl p-3.5 flex items-start justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-slate-800 text-emerald-300">
                      {item.category.replace('_', ' ')}
                    </span>
                    {item.isSample && <SampleChip />}
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded ${
                        item.queueSeverity === 'NO_QUEUE' ||
                        item.queueSeverity === 'MOVING_FAST'
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : 'bg-amber-500/15 text-amber-300'
                      }`}
                    >
                      {item.queueSeverity.replace('_', ' ')}
                    </span>
                  </div>
                  <h3 className="font-bold text-sm text-white">
                    {item.locationTitle}
                  </h3>
                  <p className="text-xs text-slate-400">{item.notes}</p>
                </div>

                <div className="text-right shrink-0">
                  <span className="text-base font-extrabold text-emerald-400 block">
                    ₦{item.priceNgn.toLocaleString()}
                  </span>
                  <span className="text-[11px] text-slate-400 block">
                    {item.unitLabel}
                  </span>
                </div>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}
