// Ponto de entrada do middleware de observabilidade de LLM.
// Reune as tres dimensoes: latencia (trace), custo (cost) e qualidade (quality),
// mais log com redacao (redact) e agregacao por rota (aggregate).

export { tracedCompletion } from './trace.js';
export { estimateCost, DEFAULT_PRICING } from './cost.js';
export { redact, buildLogRecord } from './redact.js';
export { validateFormat, looksLikeRefusal, qualitySignals } from './quality.js';
export { aggregateByRoute } from './aggregate.js';
