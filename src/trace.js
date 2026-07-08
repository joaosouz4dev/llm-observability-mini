// Envelopa uma chamada de LLM medindo latencia por fase, custo e sinais
// de qualidade, produzindo um span que voce agrega depois. Sem dependencia
// de biblioteca de tracing: o span e um objeto simples que voce exporta
// para o seu backend (OpenTelemetry, log estruturado, etc.).

import { estimateCost } from './cost.js';
import { qualitySignals } from './quality.js';
import { buildLogRecord } from './redact.js';

let counter = 0;
function nextTraceId() {
  counter += 1;
  return `trace-${counter.toString(36).padStart(6, '0')}`;
}

// Instrumenta uma chamada de LLM.
//   opts: { route, model, requiredKeys?, prompt?, pricing?, now?, onSpan? }
//   call: funcao async que retorna a resposta do provedor com { usage, stop_reason, text }
export async function tracedCompletion(opts, call) {
  const {
    route,
    model,
    requiredKeys,
    prompt = '',
    pricing,
    now = () => Date.now(),
    onSpan,
  } = opts;

  const traceId = opts.traceId ?? nextTraceId();
  const start = now();

  try {
    const res = await call();
    const durationMs = now() - start;
    const usage = res.usage ?? {};

    const span = {
      name: 'llm.completion',
      traceId,
      route,
      model,
      status: 'ok',
      durationMs,
      tokens: {
        input: usage.input_tokens ?? 0,
        output: usage.output_tokens ?? 0,
        cacheRead: usage.cache_read_input_tokens ?? 0,
      },
      costUsd: estimateCost(model, usage, pricing),
      finishReason: res.stop_reason ?? null,
      quality: qualitySignals({
        output: res.text,
        finishReason: res.stop_reason,
        requiredKeys,
      }),
      log: buildLogRecord({ traceId, route, model, usage, prompt, output: res.text }),
    };

    if (typeof onSpan === 'function') onSpan(span);
    return { res, span };
  } catch (err) {
    const durationMs = now() - start;
    const span = {
      name: 'llm.completion',
      traceId,
      route,
      model,
      status: 'error',
      durationMs,
      error: err.message,
    };
    if (typeof onSpan === 'function') onSpan(span);
    throw err;
  }
}
