import React from 'react';
import { Sunrise, Building2, Navigation, CheckCircle2, Fuel, Wallet } from 'lucide-react';
import type { LightlineApp } from '../hooks/useLightlineApp';

export default function BottomNav({ app }: { app: LightlineApp }) {
  const {
    activeTab,
    setActiveTab,
    readyGridChores,
  } = app;

  return (
    <>
      {/* Bottom Mobile Navigation Bar */}
      <nav className="fixed bottom-0 inset-x-0 z-40 bg-slate-950/95 backdrop-blur-md border-t border-slate-800 px-2 py-1.5">
        <div className="max-w-md mx-auto grid grid-cols-5 gap-1">
          <button
            onClick={() => setActiveTab('LIGHT_GEN')}
            className={`flex flex-col items-center py-1.5 rounded-xl transition ${
              activeTab === 'LIGHT_GEN'
                ? 'text-emerald-400 bg-emerald-500/10 font-bold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Sunrise className="w-5 h-5" />
            <span className="text-[11px] mt-0.5">Today</span>
          </button>

          <button
            onClick={() => setActiveTab('BANK_WEATHER')}
            className={`flex flex-col items-center py-1.5 rounded-xl transition ${
              activeTab === 'BANK_WEATHER'
                ? 'text-emerald-400 bg-emerald-500/10 font-bold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Building2 className="w-5 h-5" />
            <span className="text-[11px] mt-0.5">Bank/POS</span>
          </button>

          <button
            onClick={() => setActiveTab('CHORE_QUEUE')}
            className={`relative flex flex-col items-center py-1.5 rounded-xl transition ${
              activeTab === 'CHORE_QUEUE'
                ? 'text-emerald-400 bg-emerald-500/10 font-bold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <CheckCircle2 className="w-5 h-5" />
            <span className="text-[11px] mt-0.5">Chores</span>
            {readyGridChores.length > 0 && (
              <span className="absolute top-1 right-3 w-2 h-2 rounded-full bg-amber-400" />
            )}
          </button>

          <button
            onClick={() => setActiveTab('FUEL_RADAR')}
            className={`flex flex-col items-center py-1.5 rounded-xl transition ${
              activeTab === 'FUEL_RADAR'
                ? 'text-emerald-400 bg-emerald-500/10 font-bold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Fuel className="w-5 h-5" />
            <span className="text-[11px] mt-0.5">Fuel & Fare</span>
          </button>

          <button
            onClick={() => setActiveTab('MONEY')}
            className={`flex flex-col items-center py-1.5 rounded-xl transition ${
              activeTab === 'MONEY'
                ? 'text-emerald-400 bg-emerald-500/10 font-bold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Wallet className="w-5 h-5" />
            <span className="text-[11px] mt-0.5">Money</span>
          </button>
        </div>
      </nav>
    </>
  );
}
