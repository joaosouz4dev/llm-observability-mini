// Redige dados sensiveis do prompt/resposta ANTES de logar.
// Mantem o texto legivel para depurar, sem persistir PII crua.

const PATTERNS = [
  { name: 'email', re: /[\w.+-]+@[\w-]+\.[\w.-]+/g, tag: '[EMAIL]' },
  { name: 'phone', re: /\b\d{2}[\s-]?\d{4,5}[\s-]?\d{4}\b/g, tag: '[PHONE]' },
  { name: 'cpf', re: /\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g, tag: '[CPF]' },
  { name: 'card', re: /\b(?:\d[ -]?){13,16}\b/g, tag: '[CARD]' },
];

export function redact(text) {
  if (typeof text !== 'string') return text;
  return PATTERNS.reduce((acc, p) => acc.replace(p.re, p.tag), text);
}

// O registro de log guarda metadados sempre, e o conteudo redigido.
// Metadados sao baratos e seguros (retencao longa);
// conteudo bruto e caro e sensivel (retencao curta).
export function buildLogRecord({ traceId, route, model, usage, prompt, output }) {
  return {
    traceId,
    route,
    model,
    tokens: {
      input: usage?.input_tokens ?? 0,
      output: usage?.output_tokens ?? 0,
    },
    prompt: redact(prompt),
    output: redact(output),
  };
}
