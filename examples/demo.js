// Demo executavel: instrumenta chamadas ficticias de LLM (sem custo de API)
// e imprime o span de cada chamada e as metricas agregadas por rota.
//
//   node examples/demo.js

import { tracedCompletion, aggregateByRoute } from '../src/index.js';

// Fake provider: simula a resposta de um LLM sem chamar API de verdade.
// Devolve o mesmo formato que os provedores usam: usage + stop_reason + text.
function fakeProvider({ text, inputTokens, outputTokens, cached = 0, stop = 'end_turn', delayMs = 0 }) {
  return () =>
    new Promise((resolve) =>
      setTimeout(
        () =>
          resolve({
            text,
            stop_reason: stop,
            usage: {
              input_tokens: inputTokens,
              output_tokens: outputTokens,
              cache_read_input_tokens: cached,
            },
          }),
        delayMs,
      ),
    );
}

const spans = [];
const onSpan = (span) => spans.push(span);

async function main() {
  // Chamada 1: resposta JSON valida, rota /suporte.
  await tracedCompletion(
    {
      route: '/suporte',
      model: 'balanced',
      prompt: 'cliente joao@exemplo.com pergunta o status do pedido',
      requiredKeys: ['status'],
      onSpan,
    },
    fakeProvider({
      text: '{"status":"a caminho"}',
      inputTokens: 1200,
      outputTokens: 40,
      cached: 900,
      delayMs: 15,
    }),
  );

  // Chamada 2: resposta cortada por max_tokens (qualidade degradada).
  await tracedCompletion(
    { route: '/suporte', model: 'balanced', requiredKeys: ['status'], onSpan },
    fakeProvider({
      text: '{"status":"em separ',
      inputTokens: 1500,
      outputTokens: 512,
      stop: 'max_tokens',
      delayMs: 40,
    }),
  );

  // Chamada 3: recusa, rota /vendas, modelo mais barato.
  await tracedCompletion(
    { route: '/vendas', model: 'fast', onSpan },
    fakeProvider({
      text: 'Nao posso ajudar com esse pedido.',
      inputTokens: 300,
      outputTokens: 12,
      delayMs: 8,
    }),
  );

  console.log('=== Spans por chamada ===');
  for (const s of spans) {
    console.log(
      `${s.route} | ${s.model} | ${s.durationMs}ms | US$ ${s.costUsd} | ` +
        `finish=${s.finishReason} | formatValid=${s.quality.formatValid} | ` +
        `refusal=${s.quality.refusal} | truncated=${s.quality.truncated}`,
    );
  }

  console.log('\n=== Log redigido (chamada 1, PII mascarada) ===');
  console.log(spans[0].log);

  console.log('\n=== Metricas agregadas por rota ===');
  console.table(aggregateByRoute(spans));
}

main().catch((err) => {
  console.error('demo falhou:', err);
  process.exit(1);
});
