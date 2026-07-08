import { test } from 'node:test';
import assert from 'node:assert/strict';
import { estimateCost } from './cost.js';
import { redact } from './redact.js';
import { validateFormat, looksLikeRefusal } from './quality.js';
import { aggregateByRoute } from './aggregate.js';

test('estimateCost soma entrada, saida e desconta cache', () => {
  const usd = estimateCost('balanced', {
    input_tokens: 1_000_000,
    output_tokens: 1_000_000,
    cache_read_input_tokens: 0,
  });
  // 3.0 (input) + 15.0 (output)
  assert.equal(usd, 18);
});

test('estimateCost cobra tokens cacheados a preco de cache', () => {
  const usd = estimateCost('balanced', {
    input_tokens: 1_000_000,
    output_tokens: 0,
    cache_read_input_tokens: 1_000_000,
  });
  // toda a entrada veio do cache: 0.30, nao 3.0
  assert.equal(usd, 0.3);
});

test('estimateCost devolve 0 para modelo desconhecido', () => {
  assert.equal(estimateCost('inexistente', { input_tokens: 100 }), 0);
});

test('redact mascara email e telefone', () => {
  const out = redact('contato joao@exemplo.com e 11 91234 5678');
  assert.ok(out.includes('[EMAIL]'));
  assert.ok(out.includes('[PHONE]'));
  assert.ok(!out.includes('joao@exemplo.com'));
});

test('validateFormat detecta chave faltante', () => {
  assert.equal(validateFormat('{"a":1}', ['status']).valid, false);
  assert.equal(validateFormat('{"status":"ok"}', ['status']).valid, true);
});

test('looksLikeRefusal reconhece recusa', () => {
  assert.equal(looksLikeRefusal('Nao posso ajudar com isso.'), true);
  assert.equal(looksLikeRefusal('Claro, aqui esta.'), false);
});

test('aggregateByRoute calcula custo e taxas por rota', () => {
  const spans = [
    {
      status: 'ok',
      route: '/a',
      costUsd: 0.01,
      durationMs: 100,
      quality: { formatValid: true, refusal: false, truncated: false },
    },
    {
      status: 'ok',
      route: '/a',
      costUsd: 0.02,
      durationMs: 200,
      quality: { formatValid: false, refusal: false, truncated: true },
    },
  ];
  const [a] = aggregateByRoute(spans);
  assert.equal(a.calls, 2);
  assert.equal(a.costUsd, 0.03);
  assert.equal(a.invalidFormatRate, 0.5);
  assert.equal(a.truncatedRate, 0.5);
});
