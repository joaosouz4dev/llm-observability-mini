# llm-observability-mini

Middleware minimo de observabilidade para chamadas de LLM, sem framework nem plataforma dedicada. Envelopa cada chamada e mede as tres dimensoes que importam num sistema com LLM, juntas:

- **Latencia**: duracao por chamada, com span que separa modelo de tools e retrieval, e p95 por rota.
- **Custo**: tokens de entrada e saida convertidos em USD por chamada, descontando tokens lidos do prompt cache, agregado por rota.
- **Qualidade**: sinais indiretos que nao precisam de gabarito (formato invalido, recusa, resposta cortada por `max_tokens`).

Mais log com redacao de dados sensiveis (email, telefone, CPF, cartao) antes de persistir, para depurar sem virar incidente de privacidade.

Este repositorio e o codigo de apoio do artigo [Observabilidade de LLM: tracing, custo e qualidade](https://joaovictorsouza.dev/blog/observabilidade-llm-tracing-custo-qualidade).

## Por que nao basta o APM tradicional

Uma chamada de LLM pode retornar `200 OK`, dentro do SLA de latencia, e ainda assim ter alucinado a resposta, recusado indevidamente ou gasto tres vezes mais tokens que o esperado. O sucesso HTTP nao diz nada sobre o sucesso semantico. Os tres eixos se movem em direcoes opostas: trocar de modelo para baixar custo pode derrubar a qualidade, encurtar o prompt para baixar latencia pode aumentar o retrabalho. Por isso eles precisam ser observados em conjunto.

## Instalacao

```bash
git clone https://github.com/joaosouz4dev/llm-observability-mini.git
cd llm-observability-mini
```

Sem dependencias de runtime: usa apenas Node.js (ESM). Testado no Node 18+.

## Uso

```js
import { tracedCompletion, aggregateByRoute } from './src/index.js';

const spans = [];

const { res, span } = await tracedCompletion(
  {
    route: '/suporte',
    model: 'balanced',
    prompt: 'cliente pergunta o status do pedido',
    requiredKeys: ['status'], // valida o formato da resposta
    onSpan: (s) => spans.push(s),
  },
  // sua chamada real ao provedor (Anthropic, OpenAI, etc.)
  () => client.messages.create({ /* ... */ }),
);

console.log(span.costUsd, span.durationMs, span.quality);

// Depois, agregue por rota para o dashboard:
console.table(aggregateByRoute(spans));
```

A funcao `tracedCompletion` espera que a resposta do provedor tenha o formato `{ usage: { input_tokens, output_tokens, cache_read_input_tokens }, stop_reason, text }`, que e o padrao dos principais provedores. Adapte o `call` ao SDK que voce usa.

## Demo

```bash
npm run example
```

Instrumenta chamadas ficticias (sem custo de API) e imprime o span de cada chamada, um log redigido e as metricas agregadas por rota.

## Testes

```bash
npm test
```

## Modulos

| Arquivo | Responsabilidade |
| --- | --- |
| `src/trace.js` | Envelopa a chamada e produz o span com latencia, custo e qualidade |
| `src/cost.js` | Calcula custo por tokens a partir da tabela de precos |
| `src/quality.js` | Sinais de qualidade sem gabarito (formato, recusa, truncamento) |
| `src/redact.js` | Redacao de PII e montagem do registro de log |
| `src/aggregate.js` | Agrega spans por rota: custo, p95 de latencia e taxas |

## Licenca

MIT. Veja [LICENSE](LICENSE).
