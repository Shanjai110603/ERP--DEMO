'use client';

import * as React from 'react';

interface StockProgressBarProps {
  yardAvailable: number;
  outOnRent: number;
  underRepair: number;
  lostScrapped: number;
  totalOwned: number;
}

export function StockProgressBar({
  yardAvailable,
  outOnRent,
  underRepair,
  lostScrapped,
  totalOwned,
}: StockProgressBarProps) {
  const total = totalOwned > 0 ? totalOwned : yardAvailable + outOnRent + underRepair + lostScrapped;
  if (total === 0) return <div className="h-2 w-full bg-slate-100 rounded-full" />;

  const yardPct = Math.max(0, (yardAvailable / total) * 100);
  const outPct = Math.max(0, (outOnRent / total) * 100);
  const repairPct = Math.max(0, (underRepair / total) * 100);
  const lostPct = Math.max(0, (lostScrapped / total) * 100);

  return (
    <div className="w-full">
      <div
        className="flex h-2.5 w-full overflow-hidden rounded-full bg-slate-100 shadow-inner"
        title={`Yard: ${yardAvailable} (${yardPct.toFixed(0)}%) | Rented: ${outOnRent} (${outPct.toFixed(0)}%) | Repair: ${underRepair} | Lost: ${lostScrapped}`}
      >
        {yardPct > 0 && (
          <div
            style={{ width: `${yardPct}%` }}
            className="bg-emerald-500 transition-all hover:bg-emerald-600"
          />
        )}
        {outPct > 0 && (
          <div
            style={{ width: `${outPct}%` }}
            className="bg-blue-600 transition-all hover:bg-blue-700"
          />
        )}
        {repairPct > 0 && (
          <div
            style={{ width: `${repairPct}%` }}
            className="bg-amber-500 transition-all hover:bg-amber-600"
          />
        )}
        {lostPct > 0 && (
          <div
            style={{ width: `${lostPct}%` }}
            className="bg-red-500 transition-all hover:bg-red-600"
          />
        )}
      </div>
      <div className="flex justify-between items-center text-[10px] text-slate-500 mt-1 font-mono">
        <span className="text-emerald-700 font-semibold">{yardAvailable} Ready</span>
        <span className="text-blue-700 font-semibold">{outOnRent} Rented</span>
        {underRepair > 0 && <span className="text-amber-700">{underRepair} Rep</span>}
      </div>
    </div>
  );
}

