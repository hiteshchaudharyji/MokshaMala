import { useMemo, useState } from 'react';
import { formatFullDate } from '../../utils/dateUtils';
import { formatDuration } from '../../utils/formatUtils';

const MONTH_ABBR = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAY_LABELS = ['Mon', '', 'Wed', '', 'Fri', '', 'Sun'];

function getLevelColor(level) {
  switch (level) {
    case 1:
      return 'var(--heat-1)';
    case 2:
      return 'var(--heat-2)';
    case 3:
      return 'var(--heat-3)';
    case 4:
      return 'var(--heat-4)';
    case 5:
      return 'var(--heat-5)';
    default:
      return 'var(--heat-0)';
  }
}

export default function ConsistencyHeatmap({ columns = [] }) {
  const [selected, setSelected] = useState(null);

  const monthMarkers = useMemo(() => {
    const markers = [];
    let lastMonth = -1;
    let lastCol = -4;
    columns.forEach((week, colIndex) => {
      const firstDay = week[0];
      if (!firstDay) return;
      if (firstDay.monthIndex !== lastMonth && colIndex - lastCol >= 3) {
        markers.push({ colIndex, label: MONTH_ABBR[firstDay.monthIndex] });
        lastMonth = firstDay.monthIndex;
        lastCol = colIndex;
      }
    });
    return markers;
  }, [columns]);

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto pb-2">
        <div className="inline-block min-w-full">
          {/* Month headers */}
          <div className="mb-1.5 flex pl-9">
            {columns.map((_, colIdx) => {
              const marker = monthMarkers.find((m) => m.colIndex === colIdx);
              return (
                <div
                  key={`m-${colIdx}`}
                  className="w-[14px] shrink-0 text-[10px] tabular-nums"
                  style={{
                    marginRight: '4px',
                    color: 'var(--text-muted)',
                  }}
                >
                  {marker ? marker.label : ''}
                </div>
              );
            })}
          </div>

          {/* Weekday rows + week columns */}
          <div className="flex gap-1">
            <div className="mr-1.5 flex flex-col gap-1 pr-1 text-[10px]" style={{ color: 'var(--text-muted)' }}>
              {DAY_LABELS.map((lbl, i) => (
                <div key={`dl-${i}`} className="flex h-[14px] w-6 items-center justify-end">
                  {lbl}
                </div>
              ))}
            </div>

            {columns.map((week, wIdx) => (
              <div key={`w-${wIdx}`} className="flex flex-col gap-1">
                {week.map((cell) => {
                  const isSelected = selected?.dateKey === cell.dateKey;
                  return (
                    <button
                      key={cell.dateKey}
                      type="button"
                      disabled={cell.isFuture}
                      onMouseEnter={() => !cell.isFuture && setSelected(cell)}
                      onFocus={() => !cell.isFuture && setSelected(cell)}
                      onClick={() => !cell.isFuture && setSelected(cell)}
                      aria-label={`${formatFullDate(cell.dateKey)}: ${cell.reps} repetitions, ${cell.malas} malas`}
                      className="h-[14px] w-[14px] rounded-[3px] border transition-transform duration-150 hover:scale-110 disabled:opacity-20"
                      style={{
                        backgroundColor: cell.isFuture ? 'transparent' : getLevelColor(cell.level),
                        borderColor: isSelected
                          ? 'var(--gold-warm)'
                          : cell.isToday
                            ? 'var(--gold)'
                            : cell.level === 0
                              ? 'var(--border)'
                              : 'transparent',
                      }}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom status bar showing hovered/selected day details & intensity legend */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
        <div className="min-h-[20px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
          {selected ? (
            <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="font-medium" style={{ color: 'var(--text)' }}>
                {formatFullDate(selected.dateKey)}
              </span>
              <span>
                {selected.reps.toLocaleString()} {selected.reps === 1 ? 'rep' : 'reps'}
              </span>
              <span>
                {selected.malas} {selected.malas === 1 ? 'mala' : 'malas'}
              </span>
              {selected.durationMs > 0 && <span>{formatDuration(selected.durationMs)}</span>}
              {selected.reps === 0 && <span>Rest day</span>}
            </span>
          ) : (
            <span>Hover or tap any square to inspect that day</span>
          )}
        </div>

        <div className="flex items-center gap-1.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
          <span>Less</span>
          {[0, 1, 2, 3, 4, 5].map((lvl) => (
            <span
              key={`leg-${lvl}`}
              className="h-3 w-3 rounded-[2px] border"
              style={{
                backgroundColor: getLevelColor(lvl),
                borderColor: lvl === 0 ? 'var(--border)' : 'transparent',
              }}
            />
          ))}
          <span>More</span>
        </div>
      </div>
    </div>
  );
}
