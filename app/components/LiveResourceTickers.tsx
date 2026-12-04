'use client';

import { useEffect, useState } from 'react';
import { Zap, Droplets, Cpu } from 'lucide-react';

export default function LiveResourceTickers() {
  const [secondsSinceMidnight, setSecondsSinceMidnight] = useState<number>(0);

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      const midnightUTC = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
      setSecondsSinceMidnight((now.getTime() - midnightUTC) / 1000);
    };

    updateClock();
    const interval = setInterval(updateClock, 100);
    return () => clearInterval(interval);
  }, []);

  const energyMWh = secondsSinceMidnight * 1.45;
  const waterLiters = secondsSinceMidnight * 1850;
  const tokensGenerated = secondsSinceMidnight * 185_000_000;
  const usHomesEquivalent = Math.round(energyMWh * 33.4);

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-10">
      <div className="bg-zinc-900/90 border border-zinc-800 rounded-xl p-6">
        <div className="flex items-center justify-between text-zinc-400 text-xs uppercase tracking-wider mb-2">
          <span className="font-semibold">AI Power Consumed Today</span>
          <Zap className="w-4 h-4 text-amber-400 animate-pulse" />
        </div>
        <div className="text-3xl sm:text-4xl font-mono font-bold text-white tabular-nums">
          {energyMWh.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}{' '}
          <span className="text-base text-amber-400">MWh</span>
        </div>
        <p className="text-xs text-zinc-500 mt-2">
          Equivalent to powering <span className="text-zinc-300 font-semibold">{usHomesEquivalent.toLocaleString()}</span> US homes today
        </p>
      </div>

      <div className="bg-zinc-900/90 border border-zinc-800 rounded-xl p-6">
        <div className="flex items-center justify-between text-zinc-400 text-xs uppercase tracking-wider mb-2">
          <span className="font-semibold">Cooling Water Evaporated</span>
          <Droplets className="w-4 h-4 text-cyan-400 animate-pulse" />
        </div>
        <div className="text-3xl sm:text-4xl font-mono font-bold text-white tabular-nums">
          {Math.round(waterLiters).toLocaleString('en-US')}{' '}
          <span className="text-base text-cyan-400">Liters</span>
        </div>
        <p className="text-xs text-zinc-500 mt-2">
          Estimated data center cooling footprint (UTC day)
        </p>
      </div>

      <div className="bg-zinc-900/90 border border-zinc-800 rounded-xl p-6">
        <div className="flex items-center justify-between text-zinc-400 text-xs uppercase tracking-wider mb-2">
          <span className="font-semibold">Global Tokens Generated</span>
          <Cpu className="w-4 h-4 text-emerald-400 animate-pulse" />
        </div>
        <div className="text-3xl sm:text-4xl font-mono font-bold text-white tabular-nums">
          {(tokensGenerated / 1_000_000_000).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}{' '}
          <span className="text-base text-emerald-400">B</span>
        </div>
        <p className="text-xs text-zinc-500 mt-2">
          Real-time inference volume across major foundation models
        </p>
      </div>
    </div>
  );
}