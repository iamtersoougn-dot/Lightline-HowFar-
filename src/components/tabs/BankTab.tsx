import React from 'react';
import type { LightlineApp } from '../../hooks/useLightlineApp';
import SampleChip from '../SampleChip';

export default function BankTab({ app }: { app: LightlineApp }) {
  const {
    bankWeather,
    handleBankTelemetryVote,
  } = app;

  return (
    <div className="space-y-4">
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="text-base font-bold text-white">
              Bank & POS Network Weather
            </h2>
            <p className="text-xs text-slate-400">
              Check before you do transfer at market, filling station, or POS.
            </p>
          </div>
          {bankWeather.some((b) => b.isSample) ? (
            <span className="text-[11px] px-2.5 py-1 rounded-full bg-violet-500/15 text-violet-200 border border-violet-500/30 font-semibold shrink-0">
              Example figures
            </span>
          ) : (
            <span className="text-[11px] px-2.5 py-1 rounded-full bg-slate-800 text-emerald-300 font-semibold shrink-0">
              Last 60 min
            </span>
          )}
        </div>

        {bankWeather.some((b) => b.isSample) && (
          <p className="mb-3 text-[11px] text-violet-200/90 bg-violet-950/40 border border-violet-500/30 rounded-lg px-3 py-2">
            These are example figures to show how it works. Real reports from people near you
            replace them when you are online.
          </p>
        )}
        <div className="space-y-3">
          {bankWeather.map((bank) => {
            const noRecent = !bank.isSample && (bank.liveChannels?.length ?? 0) === 0;
            const badgeStyle = !bank.isSample && (bank.liveChannels?.length ?? 0) === 0
              ? 'bg-slate-800 text-slate-400 border-slate-700'
              : bank.statusAdvisory === 'SMOOTH'
                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                : bank.statusAdvisory === 'SLIGHT_DELAY'
                ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                : 'bg-rose-500/20 text-rose-300 border-rose-500/40';

            const badgeLabel = noRecent
              ? 'No recent reports'
              : bank.statusAdvisory === 'SMOOTH'
                ? 'Going Sharp-Sharp'
                : bank.statusAdvisory === 'SLIGHT_DELAY'
                ? 'Slight Delay'
                : 'Network Dey Hang!';

            return (
              <div
                key={bank.institutionId}
                className="bg-slate-950 border border-slate-800/90 rounded-xl p-3.5 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-sm text-white">
                        {bank.institutionName}
                      </h3>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-900 text-slate-400 border border-slate-800">
                        {bank.institutionType === 'FINTECH' ? 'Fintech' : 'Bank'}
                      </span>
                      {bank.isSample && <SampleChip />}
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {noRecent
                        ? 'Nobody has reported this bank in the last hour.'
                        : `Avg alert time: ~${bank.avgLatencySec}s • ${bank.reportsLastHour} reports in last hr`}
                    </p>
                  </div>

                  <span
                    className={`text-[11px] font-bold px-2.5 py-1 rounded-full border ${badgeStyle}`}
                  >
                    {badgeLabel}
                  </span>
                </div>

                {/* Channel Metrics: only channels with reports show a figure */}
                <div className="grid grid-cols-3 gap-2 text-center bg-slate-900/70 rounded-lg p-2">
                  {([
                    ['APP_TRANSFER', 'App Transfer', bank.appTransferSuccessPct],
                    ['POS_CARD', 'POS Card', bank.posCardSuccessPct],
                    ['USSD', 'USSD', bank.ussdSuccessPct]
                  ] as const).map(([channel, label, pct]) => {
                    const known = bank.isSample || (bank.liveChannels || []).includes(channel);
                    return (
                      <div key={channel}>
                        <span className="text-[10px] text-slate-400 block">{label}</span>
                        <span
                          className={`text-xs font-bold tabular-nums ${
                            !known ? 'text-slate-500' : pct >= 80 ? 'text-emerald-400' : pct >= 60 ? 'text-amber-400' : 'text-rose-400'
                          }`}
                        >
                          {known ? `${pct}%` : '—'}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* 1-Tap Report Buttons */}
                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-[11px] text-slate-400">
                    Just did a transaction?
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() =>
                        handleBankTelemetryVote(
                          bank.institutionId,
                          'APP_TRANSFER',
                          'INSTANT'
                        )
                      }
                      className="px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 text-[11px] font-semibold"
                    >
                      ✓ Alert Entered Fast
                    </button>
                    <button
                      onClick={() =>
                        handleBankTelemetryVote(
                          bank.institutionId,
                          'APP_TRANSFER',
                          'HANGING'
                        )
                      }
                      className="px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 text-[11px] font-semibold"
                    >
                      ✕ Hanging / Reversed
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
