import { NextResponse } from 'next/server';
import { sql } from '../../../lib/db';

const TEST_PROMPT = 'Explain how a transformer neural network works in exactly two concise sentences.';

interface ModelConfig {
  slug: string;
  name: string;
  provider: string;
  url: string;
  apiKeyEnv: string;
  modelId: string;
  inputCost: number;
  outputCost: number;
  type: 'openai-compatible' | 'gemini';
}

const MODELS: ModelConfig[] = [
  {
    slug: 'gpt-oss-120b-groq',
    name: 'GPT OSS 120B',
    provider: 'Groq',
    url: 'https://api.groq.com/openai/v1/chat/completions',
    apiKeyEnv: 'GROQ_API_KEY',
    modelId: 'openai/gpt-oss-120b',
    inputCost: 0.33,
    outputCost: 0.71,
    type: 'openai-compatible',
  },
  {
    slug: 'gpt-oss-20b-groq',
    name: 'GPT OSS 20B',
    provider: 'Groq',
    url: 'https://api.groq.com/openai/v1/chat/completions',
    apiKeyEnv: 'GROQ_API_KEY',
    modelId: 'openai/gpt-oss-20b',
    inputCost: 0.17,
    outputCost: 0.36,
    type: 'openai-compatible',
  },
  {
    slug: 'gemini-2-5-flash',
    name: 'Gemini 2.5 Flash',
    provider: 'Google',
    url: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:streamGenerateContent?alt=sse',
    apiKeyEnv: 'GEMINI_API_KEY',
    modelId: 'gemini-2.5-flash',
    inputCost: 0.075,
    outputCost: 0.30,
    type: 'gemini',
  },
  // Zakomentarisano dok ne potvrdiš aktuelne slugove:
  // {
  //   slug: 'gemini-2-5-pro',
  //   name: 'Gemini 2.5 Pro',
  //   provider: 'Google',
  //   url: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-pro:streamGenerateContent?alt=sse',
  //   apiKeyEnv: 'GEMINI_API_KEY',
  //   modelId: 'gemini-2.5-pro',
  //   inputCost: 1.25,
  //   outputCost: 5.00,
  //   type: 'gemini',
  // },
  // {
  //   slug: 'deepseek-r1-free',
  //   name: 'DeepSeek R1 (Free Tier)',
  //   provider: 'OpenRouter',
  //   url: 'https://openrouter.ai/api/v1/chat/completions',
  //   apiKeyEnv: 'OPENROUTER_API_KEY',
  //   modelId: 'deepseek/deepseek-r1:free',
  //   inputCost: 0.55,
  //   outputCost: 2.19,
  //   type: 'openai-compatible',
  // },
];

async function benchmarkModel(model: ModelConfig) {
  const apiKey = process.env[model.apiKeyEnv]?.trim();
  if (!apiKey) {
    return { model: model.slug, skipped: true, reason: `Missing ${model.apiKeyEnv}` };
  }

  const startTime = performance.now();
  let firstTokenTime: number | null = null;
  let chunkCount = 0;

  try {
    const isGemini = model.type === 'gemini';
    const isOpenRouter = model.provider === 'OpenRouter';
    const fetchUrl = isGemini ? `${model.url}&key=${apiKey}` : model.url;

    const body = isGemini
      ? JSON.stringify({
          contents: [{ parts: [{ text: TEST_PROMPT }] }],
          generationConfig: { maxOutputTokens: 80 },
        })
      : JSON.stringify({
          model: model.modelId,
          messages: [{ role: 'user', content: TEST_PROMPT }],
          max_tokens: 80,
          stream: true,
        });

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (!isGemini) {
      headers['Authorization'] = `Bearer ${apiKey}`;
    }
    if (isOpenRouter) {
      headers['HTTP-Referer'] = 'https://aimeter.live';
      headers['X-Title'] = 'AIMeter.live';
    }

    const response = await fetch(fetchUrl, { method: 'POST', headers, body });

    if (!response.ok || !response.body) {
      const errorBody = await response.text().catch(() => '');
      throw new Error(`HTTP ${response.status}: ${errorBody.slice(0, 200)}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const text = decoder.decode(value, { stream: true });
      const lines = text.split('\n').filter((line) => line.startsWith('data: '));

      for (const line of lines) {
        if (line.includes('[DONE]')) continue;
        if (firstTokenTime === null) {
          firstTokenTime = performance.now();
        }
        chunkCount++;
      }
    }

    const endTime = performance.now();
    const ttftMs = Math.round((firstTokenTime ?? endTime) - startTime);
    const generationSeconds = Math.max((endTime - (firstTokenTime ?? startTime)) / 1000, 0.05);
    const estimatedTokens = Math.max(chunkCount * 1.1, 10);
    const tps = Number((estimatedTokens / generationSeconds).toFixed(2));
    const status = ttftMs > 3000 ? 'degraded' : 'operational';

    await sql`
      INSERT INTO model_pings (model_slug, display_name, provider, ttft_ms, tps, status, cost_per_1m_input, cost_per_1m_output)
      VALUES (${model.slug}, ${model.name}, ${model.provider}, ${ttftMs}, ${tps}, ${status}, ${model.inputCost}, ${model.outputCost})
    `;

    return { model: model.slug, ttftMs, tps, status };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[Benchmark Error] ${model.slug}:`, message);

    await sql`
      INSERT INTO model_pings (model_slug, display_name, provider, ttft_ms, tps, status, cost_per_1m_input, cost_per_1m_output)
      VALUES (${model.slug}, ${model.name}, ${model.provider}, 0, 0, 'down', ${model.inputCost}, ${model.outputCost})
    `;

    return { model: model.slug, error: true, message };
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const secret = searchParams.get('secret') || request.headers.get('authorization')?.replace('Bearer ', '');

  if (secret !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const results = await Promise.all(MODELS.map(benchmarkModel));
  return NextResponse.json({ timestamp: new Date().toISOString(), results });
}