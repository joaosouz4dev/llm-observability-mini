// Calcula o custo de uma chamada de LLM a partir dos tokens e da tabela de precos.
// Precos sao por milhao de tokens; entrada e saida tem valores distintos.
// Tokens lidos do prompt cache custam uma fracao do preco de entrada.

export const DEFAULT_PRICING = {
  // valores ilustrativos, por milhao de tokens (input, output, cacheRead)
  fast: { input: 0.8, output: 4.0, cacheRead: 0.08 },
  balanced: { input: 3.0, output: 15.0, cacheRead: 0.3 },
};

// Retorna o custo em USD de uma unica chamada.
// usage: { input_tokens, output_tokens, cache_read_input_tokens? }
export function estimateCost(model, usage, pricing = DEFAULT_PRICING) {
  const p = pricing[model];
  if (!p) return 0; // modelo desconhecido: nao chuta, o alerta sinaliza depois

  const input = usage.input_tokens ?? 0;
  const output = usage.output_tokens ?? 0;
  const cached = usage.cache_read_input_tokens ?? 0;

  // Tokens cacheados nao pagam o preco de entrada cheio: contam a parte.
  const billableInput = Math.max(input - cached, 0);

  const usd =
    (billableInput / 1_000_000) * p.input +
    (cached / 1_000_000) * p.cacheRead +
    (output / 1_000_000) * p.output;

  return Number(usd.toFixed(6)); // precisao suficiente para somar milhares
}
