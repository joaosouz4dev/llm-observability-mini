// Sinais indiretos de qualidade que nao precisam de gabarito.
// Nenhum e definitivo sozinho; juntos desenham um retrato de degradacao.

// Valida se a saida bate com um schema minimo (chaves obrigatorias em JSON).
// Retorna { valid, reason } sem lancar excecao.
export function validateFormat(output, requiredKeys = []) {
  if (typeof output !== 'string') {
    return { valid: false, reason: 'not_a_string' };
  }
  let parsed;
  try {
    parsed = JSON.parse(output);
  } catch {
    return { valid: false, reason: 'invalid_json' };
  }
  const missing = requiredKeys.filter((k) => !(k in parsed));
  if (missing.length) {
    return { valid: false, reason: `missing_keys:${missing.join(',')}` };
  }
  return { valid: true, reason: 'ok' };
}

const REFUSAL_MARKERS = [
  'nao posso ajudar',
  'nao consigo ajudar',
  'i cannot help',
  'i can not help',
  'no puedo ayudar',
];

// Heuristica simples de recusa: presenca de marcadores no inicio da resposta.
export function looksLikeRefusal(output) {
  if (typeof output !== 'string') return false;
  const head = output.trim().toLowerCase().slice(0, 120);
  return REFUSAL_MARKERS.some((m) => head.includes(m));
}

// Extrai os sinais de qualidade de uma unica chamada, para agregar depois.
export function qualitySignals({ output, finishReason, requiredKeys }) {
  const format = requiredKeys ? validateFormat(output, requiredKeys) : { valid: true };
  return {
    formatValid: format.valid,
    formatReason: format.reason,
    refusal: looksLikeRefusal(output),
    truncated: finishReason === 'max_tokens',
  };
}
