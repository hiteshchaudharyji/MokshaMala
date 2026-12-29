import { Link } from 'react-router-dom';

export default function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  actionTo,
  onAction,
  compact = false,
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center text-center ${
        compact ? 'px-4 py-8' : 'px-6 py-14'
      }`}
    >
      {Icon && (
        <div
          className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border"
          style={{
            borderColor: 'var(--border-gold)',
            backgroundColor: 'var(--gold-soft)',
            color: 'var(--gold)',
          }}
        >
          <Icon className="h-5 w-5" strokeWidth={1.5} />
        </div>
      )}
      <h3
        className="font-display text-2xl font-medium"
        style={{ color: 'var(--text)' }}
      >
        {title}
      </h3>
      <p
        className="mt-2 max-w-md text-sm leading-relaxed"
        style={{ color: 'var(--text-muted)' }}
      >
        {description}
      </p>
      {actionLabel && actionTo && (
        <Link
          to={actionTo}
          className="mt-6 inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-medium transition-[opacity,transform] hover:opacity-90 active:scale-[0.98]"
          style={{
            backgroundColor: 'var(--gold)',
            color: 'var(--on-gold)',
          }}
        >
          {actionLabel}
        </Link>
      )}
      {actionLabel && !actionTo && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-6 inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-medium transition-[opacity,transform] hover:opacity-90 active:scale-[0.98]"
          style={{
            backgroundColor: 'var(--gold)',
            color: 'var(--on-gold)',
          }}
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
