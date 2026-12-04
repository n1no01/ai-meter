'use client';

import { useState } from 'react';
import { Calculator } from 'lucide-react';

export interface ModelPing {
  model_slug: string;
  display_name: string;
  provider: string;
  ttft_ms: number;
  tps: number;
  status: string;
  cost_per_1m_input: number;
  cost_per_1m_output: number;
  created_at: string;
}

export default function CostCalculator({ models }: { models: ModelPing[] }) {
  const [dailyRequests, setDailyRequests] = useState<number>(10000);
  const avgInputTokens = 500;
  const avgOutputTokens = 300;

  const monthlyRequests = dailyRequests * 30;
  const monthlyInputMillions = (monthlyRequests * avgInputTokens) / 1_000_000;
  const monthlyOutputMillions = (monthlyRequests * avgOutputTokens) / 1_000_000;

  return (
    <div className="bg-zinc-900/90 border border-zinc-800 rounded-xl p-6 mt-10">
      <div className="flex items-center gap-2 mb-4">
        <Calculator className="w-5 h-5 text-emerald-400" />
        <h2 className="text-xl font-bold text-white">Live API Cost &amp; Speed Simulator</h2>
      </div>

      <div className="mb-6">
        <div className="flex justify-between text-sm mb-2">
          <span className="text-zinc-400">Daily Requests (500 input / 300 output tokens avg):</span>
          <span className="font-mono font-bold text-emerald-400 text-lg">
            {dailyRequests.toLocaleString()} req/day
          </span>
        </div>
        <input
          type="range"
          min={1000}
          max={500000}
          step={1000}
          value={dailyRequests}
          onChange={(e) => setDailyRequests(Number(e.target.value))}
          className="w-full accent-emerald-500 cursor-pointer"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {models.map((m) => {
          const monthlyCost =
            monthlyInputMillions * Number(m.cost_per_1m_input) +
            monthlyOutputMillions * Number(m.cost_per_1m_output);

          return (
            <div key={m.model_slug} className="bg-zinc-950 border border-zinc-800/80 rounded-lg p-4">
              <div className="flex justify-between items-center mb-1">
                <span className="font-semibold text-white">{m.display_name}</span>
                <span className="text-xs px-2 py-0.5 rounded bg-zinc-800 text-zinc-300">{m.provider}</span>
              </div>
              <div className="text-2xl font-mono font-bold text-emerald-400 my-2">
                ${monthlyCost.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                <span className="text-xs text-zinc-500 font-normal"> / month</span>
              </div>
              <div className="text-xs text-zinc-400">
                Live Speed: <span className="text-zinc-200 font-mono">{m.tps} tok/s</span> • Latency:{' '}
                <span className="text-zinc-200 font-mono">{m.ttft_ms}ms</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}