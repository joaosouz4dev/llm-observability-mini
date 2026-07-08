// Agrega spans por rota e por modelo. E aqui que os tres eixos viram numero:
// custo por rota, p95 de latencia por rota, taxa de formato invalido e recusa.

function percentile(sorted, p) {
  if (!sorted.length) return 0;
  const idx = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
  return sorted[idx];
}

// Recebe uma lista de spans (status ok) e devolve metricas por rota.
export function aggregateByRoute(spans) {
  const byRoute = new Map();

  for (const s of spans) {
    if (s.status !== 'ok') continue;
    if (!byRoute.has(s.route)) {
      byRoute.set(s.route, {
        route: s.route,
        calls: 0,
        costUsd: 0,
        latencies: [],
        invalidFormat: 0,
        refusals: 0,
        truncated: 0,
      });
    }
    const acc = byRoute.get(s.route);
    acc.calls += 1;
    acc.costUsd += s.costUsd ?? 0;
    acc.latencies.push(s.durationMs ?? 0);
    if (s.quality && s.quality.formatValid === false) acc.invalidFormat += 1;
    if (s.quality && s.quality.refusal) acc.refusals += 1;
    if (s.quality && s.quality.truncated) acc.truncated += 1;
  }

  return [...byRoute.values()].map((acc) => {
    const sorted = [...acc.latencies].sort((a, b) => a - b);
    return {
      route: acc.route,
      calls: acc.calls,
      costUsd: Number(acc.costUsd.toFixed(6)),
      p95LatencyMs: percentile(sorted, 95),
      invalidFormatRate: acc.calls ? acc.invalidFormat / acc.calls : 0,
      refusalRate: acc.calls ? acc.refusals / acc.calls : 0,
      truncatedRate: acc.calls ? acc.truncated / acc.calls : 0,
    };
  });
}
