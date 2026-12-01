import React from 'react';
import { Plus, CheckSquare, Square } from 'lucide-react';
import { PowerTriggeredChore } from '../../types/rhythm';
import type { LightlineApp } from '../../hooks/useLightlineApp';

export default function ChoresTab({ app }: { app: LightlineApp }) {
  const {
    chores,
    newChoreTitle,
    setNewChoreTitle,
    newChoreCategory,
    setNewChoreCategory,
    newChoreHeavy,
    setNewChoreHeavy,
    activeZone,
    handleToggleChore,
    handleAddChore,
  } = app;

  return (
    <div className="space-y-4">
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-4">
        <div>
          <h2 className="text-base font-bold text-white">
            Power-Triggered Chore Queue
          </h2>
          <p className="text-xs text-slate-400">
            Don't schedule heavy chores by clock time—queue them for the exact
            minute {activeZone?.discoName} brings light.
          </p>
        </div>

        {/* Add Chore Form */}
        <form onSubmit={handleAddChore} className="space-y-2.5 bg-slate-950 p-3 rounded-xl border border-slate-800">
          <input
            type="text"
            value={newChoreTitle}
            onChange={(e) => setNewChoreTitle(e.target.value)}
            placeholder="e.g., Pump borehole water, Iron Agbada, Blend pepper..."
            className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <select
                value={newChoreCategory}
                onChange={(e) =>
                  setNewChoreCategory(
                    e.target.value as PowerTriggeredChore['category']
                  )
                }
                className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-200"
              >
                <option value="WATER_PUMP">Water Pump</option>
                <option value="IRONING">Ironing</option>
                <option value="CHARGING">Charging Devices</option>
                <option value="FREEZER">Deep Freezer</option>
              </select>

              <label className="flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newChoreHeavy}
                  onChange={(e) => setNewChoreHeavy(e.target.checked)}
                  className="rounded border-slate-700"
                />
                High-Wattage (Grid Only)
              </label>
            </div>

            <button
              type="submit"
              className="px-3 py-1.5 rounded-lg bg-emerald-500 text-slate-950 font-bold text-xs flex items-center gap-1 hover:bg-emerald-400"
            >
              <Plus className="w-3.5 h-3.5" />
              Queue Task
            </button>
          </div>
        </form>

        {/* Chore List */}
        <div className="space-y-2.5">
          {chores.map((chore) => {
            const canRunNow =
              activeZone?.currentState === 'ON_GRID' || !chore.requiresHeavyLoad;

            return (
              <div
                key={chore.id}
                onClick={() => handleToggleChore(chore.id)}
                className={`cursor-pointer p-3.5 rounded-xl border transition flex items-start justify-between gap-3 ${
                  chore.completed
                    ? 'bg-slate-950/40 border-slate-800/50 opacity-60'
                    : canRunNow
                    ? 'bg-emerald-950/25 border-emerald-500/40'
                    : 'bg-slate-950 border-slate-800'
                }`}
              >
                <div className="flex items-start gap-3">
                  {chore.completed ? (
                    <CheckSquare className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                  ) : (
                    <Square className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <p
                      className={`text-sm font-semibold ${
                        chore.completed
                          ? 'line-through text-slate-500'
                          : 'text-white'
                      }`}
                    >
                      {chore.title}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 mt-1">
                      <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                        {chore.category.replace('_', ' ')}
                      </span>
                      {chore.requiresHeavyLoad && (
                        <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
                          Heavy Coil / Motor Load
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {!chore.completed && (
                  <span
                    className={`text-[11px] font-bold px-2.5 py-1 rounded-full shrink-0 ${
                      activeZone?.currentState === 'ON_GRID'
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {activeZone?.currentState === 'ON_GRID'
                      ? '⚡ DO NOW!'
                      : 'Waiting for Light'}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
