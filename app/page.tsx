import { cacheLife } from 'next/cache';
import { sql } from './lib/db';
import LiveResourceTickers from './components/LiveResourceTickers';
import CostCalculator, { ModelPing } from './components/CostCalculator';
import OfficialIncidentsBanner from './components/OfficialIncidentsBanner';
import { Activity, Clock, Gauge, Radio } from 'lucide-react';

async function getLatestModelStats(): Promise<ModelPing[]> {
  'use cache';
  cacheLife('minutes');

  try {
    const rows = await sql`
      SELECT DISTINCT ON (model_slug)
        model_slug,
        display_name,
        provider,
        ttft_ms,
        tps,
        status,
        cost_per_1m_input,
        cost_per_1m_output,
        created_at
      FROM model_pings
      ORDER BY model_slug, created_at DESC;
    `;
    return rows as ModelPing[];
  } catch {
    return [];
  }
}

async function getCopyrightYear() {
  'use cache';
  cacheLife('days');
  return new Date().getFullYear();
}

export default async function HomePage() {
  const models = await getLatestModelStats();
  const year = await getCopyrightYear();
  const sortedBySpeed = [...models].sort((a, b) => Number(b.tps) - Number(a.tps));

  // Pronađi najsvježiji timestamp mjerenja
  const latestProbeDate = models.reduce<Date | null>((latest, m) => {
    if (!m.created_at) return latest;
    const d = new Date(m.created_at);
    return !latest || d > latest ? d : latest;
  }, null);

  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100 selection:bg-emerald-500/30">
      <div className="max-w-6xl mx-auto px-4 py-8 sm:py-10">
        {/* Top Navbar / Brand */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-800 pb-6 mb-6">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="bg-emerald-500/10 border border-emerald-500/30 p-1.5 rounded-lg">
                <Radio className="w-5 h-5 text-emerald-400 animate-pulse" />
              </div>
              <span className="text-2xl font-black tracking-tight text-white">
                AI<span className="text-emerald-400">Meter</span>
                <span className="text-xs font-mono text-zinc-500 ml-1">.live</span>
              </span>
              <span className="ml-2 px-2 py-0.5 text-[10px] font-mono uppercase tracking-wider bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-full">
                Live Telemetry
              </span>
            </div>
            <p className="text-zinc-400 text-sm mt-2">
              Real-time AI model latency, token throughput, and global data center resource counters.
            </p>
          </div>

          {/* Mjesto za prvi oglasni banner (AdSense / Carbon Ads) */}
          <div className="bg-zinc-900/70 border border-dashed border-zinc-800 rounded-lg px-4 py-3 text-xs text-zinc-600 text-center sm:w-64">
            Ad Slot (320x100)
          </div>
        </header>

        {/* Zvanični status OpenAI, Anthropic, Cloudflare */}
        <OfficialIncidentsBanner />

        {/* Modul A: Worldometer Live Brojači */}
        <LiveResourceTickers />

        {/* Modul B: Live Speed & Latency Leaderboard */}
        <section className="bg-zinc-900/90 border border-zinc-800 rounded-xl overflow-hidden">
          <div className="p-6 border-b border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h1 className="text-xl font-bold text-white flex items-center gap-2">
                <Activity className="w-5 h-5 text-emerald-400" />
                Live LLM Speed &amp; Latency Leaderboard
              </h1>
              <p className="text-xs text-zinc-400 mt-1">
                Automated streaming probes executed every 15 minutes from edge nodes.
              </p>
            </div>

            {latestProbeDate && (
              <div className="flex items-center gap-2 text-xs font-mono text-zinc-300 bg-zinc-950 border border-zinc-800 px-3 py-1.5 rounded-lg self-start sm:self-auto">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>
                  Last probe:{' '}
                  {latestProbeDate.toLocaleTimeString('en-US', {
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                    timeZone: 'UTC',
                  })}{' '}
                  UTC
                </span>
              </div>
            )}
          </div>

          {sortedBySpeed.length === 0 ? (
            <div className="p-8 text-center text-zinc-400 text-sm">
              Waiting for first telemetry ping. Visit{' '}
              <code className="text-emerald-400">/api/cron/benchmark?secret=YOUR_SECRET</code> to initialize.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-zinc-800 text-xs uppercase text-zinc-400 bg-zinc-950/50">
                    <th className="py-3.5 px-6">Model</th>
                    <th className="py-3.5 px-4">Provider</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" /> TTFT (Latency)
                      </span>
                    </th>
                    <th className="py-3.5 px-4">
                      <span className="flex items-center gap-1">
                        <Gauge className="w-3.5 h-3.5" /> Speed (Tokens/s)
                      </span>
                    </th>
                    <th className="py-3.5 px-6 text-right">API Cost (1M In / Out)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/70 text-sm">
                  {sortedBySpeed.map((model, idx) => (
                    <tr key={model.model_slug} className="hover:bg-zinc-800/40 transition-colors">
                      <td className="py-4 px-6 font-semibold text-white">
                        <span className="text-zinc-500 font-mono mr-2">#{idx + 1}</span>
                        {model.display_name}
                      </td>
                      <td className="py-4 px-4 text-zinc-300">{model.provider}</td>
                      <td className="py-4 px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            model.status === 'operational'
                              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                              : model.status === 'degraded'
                              ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                              : 'bg-red-500/10 text-red-400 border border-red-500/20'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              model.status === 'operational'
                                ? 'bg-emerald-400'
                                : model.status === 'degraded'
                                ? 'bg-amber-400'
                                : 'bg-red-400'
                            }`}
                          />
                          {model.status}
                        </span>
                      </td>
                      <td className="py-4 px-4 font-mono text-zinc-200">{model.ttft_ms} ms</td>
                      <td className="py-4 px-4 font-mono font-bold text-emerald-400">{model.tps} tok/s</td>
                      <td className="py-4 px-6 text-right font-mono text-zinc-400">
                        ${Number(model.cost_per_1m_input).toFixed(2)} / ${Number(model.cost_per_1m_output).toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Modul C: Kalkulator troškova */}
        <CostCalculator models={sortedBySpeed} />

        {/* Footer & Methodology */}
        <footer className="mt-16 pt-8 border-t border-zinc-800 text-xs text-zinc-500 flex flex-col sm:flex-row justify-between gap-4">
          <div className="max-w-3xl">
            <strong className="text-zinc-300">Methodology &amp; Sources:</strong> Latency (TTFT) and throughput (TPS) are measured via automated streaming API probes every 15 minutes. Global resource counters extrapolate daily UTC run-rates from IEA Electricity Reports, Stanford AI Index, and data center water-intensity studies.
          </div>
          <div className="shrink-0">© {year} AIMeter.live</div>
        </footer>
      </div>
    </main>
  );
}