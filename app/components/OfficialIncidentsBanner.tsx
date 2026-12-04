import { cacheLife } from 'next/cache';
import { AlertTriangle, CheckCircle2, ExternalLink } from 'lucide-react';

interface ProviderStatus {
  name: string;
  url: string;
  indicator: 'none' | 'minor' | 'major' | 'critical' | 'maintenance' | 'unknown';
  description: string;
}

const STATUS_ENDPOINTS = [
  { name: 'OpenAI', api: 'https://status.openai.com/api/v2/status.json', page: 'https://status.openai.com' },
  { name: 'Anthropic', api: 'https://status.anthropic.com/api/v2/status.json', page: 'https://status.anthropic.com' },
  { name: 'Cloudflare', api: 'https://www.cloudflarestatus.com/api/v2/status.json', page: 'https://www.cloudflarestatus.com' },
];

async function fetchOfficialStatuses(): Promise<ProviderStatus[]> {
  'use cache';
  cacheLife('minutes'); // Kešira provjeru na 1 minutu

  const results = await Promise.all(
    STATUS_ENDPOINTS.map(async (endpoint) => {
      try {
        const res = await fetch(endpoint.api, { next: { revalidate: 60 } });
        if (!res.ok) throw new Error('Failed to fetch');
        const data = await res.json();

        return {
          name: endpoint.name,
          url: endpoint.page,
          indicator: data?.status?.indicator ?? 'unknown',
          description: data?.status?.description ?? 'Status unknown',
        } as ProviderStatus;
      } catch {
        return {
          name: endpoint.name,
          url: endpoint.page,
          indicator: 'unknown',
          description: 'Unable to reach status API',
        } as ProviderStatus;
      }
    })
  );

  return results;
}

export default async function OfficialIncidentsBanner() {
  const statuses = await fetchOfficialStatuses();
  const activeIncidents = statuses.filter(
    (s) => s.indicator !== 'none' && s.indicator !== 'unknown'
  );

  // Ako postoji zvaničan incident kod nekog od provajdera -> crveni/narandžasti alert
  if (activeIncidents.length > 0) {
    return (
      <div className="mb-8 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4">
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5 animate-pulse" />
          <div className="flex-1">
            <h2 className="text-sm font-bold text-amber-300 uppercase tracking-wide">
              Official Provider Incident Detected
            </h2>
            <div className="mt-1.5 space-y-1">
              {activeIncidents.map((inc) => (
                <div key={inc.name} className="text-sm text-zinc-200 flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-white">{inc.name}:</span>
                  <span>{inc.description}</span>
                  <a
                    href={inc.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-amber-400 hover:underline font-mono"
                  >
                    Official Status <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Ako sve radi normalno -> čista status traka koja daje kredibilitet
  return (
    <div className="mb-8 rounded-xl border border-zinc-800/80 bg-zinc-900/50 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
      <div className="flex items-center gap-2 text-zinc-400 font-medium">
        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
        <span>Official Upstream Status:</span>
      </div>
      <div className="flex flex-wrap items-center gap-4">
        {statuses.map((s) => (
          <a
            key={s.name}
            href={s.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 text-zinc-300 hover:text-white transition-colors"
          >
            <span
              className={`w-2 h-2 rounded-full ${
                s.indicator === 'none' ? 'bg-emerald-400' : 'bg-zinc-500'
              }`}
            />
            <span>{s.name}</span>
            <span className="text-zinc-500">• Operational</span>
          </a>
        ))}
      </div>
    </div>
  );
}