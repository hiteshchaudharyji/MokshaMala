export default function ChartTooltip({ active, payload, label, formatter }) {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div
      className="rounded-xl border px-3.5 py-2.5 text-xs backdrop-blur-md"
      style={{
        backgroundColor: 'var(--surface)',
        borderColor: 'var(--border-gold)',
        boxShadow: 'var(--shadow-card)',
        color: 'var(--text)',
      }}
    >
      <div className="mb-1.5 font-medium" style={{ color: 'var(--text)' }}>
        {label}
      </div>
      <div className="space-y-1">
        {payload.map((entry) => (
          <div key={entry.dataKey || entry.name} className="flex items-center justify-between gap-4">
            <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--text-muted)' }}>
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: entry.color || 'var(--gold)' }}
              />
              {entry.name}
            </span>
            <span className="font-mono font-medium tabular-nums" style={{ color: 'var(--text)' }}>
              {formatter ? formatter(entry.value, entry) : Number(entry.value || 0).toLocaleString()}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
