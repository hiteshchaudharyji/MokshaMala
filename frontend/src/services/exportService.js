import { formatDuration } from '../utils/formatUtils';
import { toLocalDateKey } from '../utils/dateUtils';
import { STORAGE_VERSION } from './storageService';

function downloadFile(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function escapeCsvCell(value) {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportBackupJson({ settings, sessions }) {
  const payload = {
    app: 'JapaMala',
    version: STORAGE_VERSION,
    exportedAt: new Date().toISOString(),
    settings,
    sessions,
  };
  const dateStamp = toLocalDateKey();
  downloadFile(
    `japamala-backup-${dateStamp}.json`,
    JSON.stringify(payload, null, 2),
    'application/json;charset=utf-8'
  );
}

export function exportSessionsCsv(sessions) {
  const headers = [
    'Session ID',
    'Date',
    'Start Time',
    'End Time',
    'Total Repetitions',
    'Completed Malas',
    'Duration',
    'Duration (ms)',
    'Status',
    'Mantra',
    'Notes',
  ];

  const rows = sessions.map((s) => [
    s.id,
    s.dateKey,
    s.startedAt,
    s.endedAt,
    s.totalRepetitions,
    s.completedMalas,
    formatDuration(s.durationMs),
    s.durationMs,
    s.status,
    s.mantraName || s.mantraId,
    s.notes || '',
  ]);

  const csvLines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ];
  const dateStamp = toLocalDateKey();
  downloadFile(
    `japamala-sessions-${dateStamp}.csv`,
    csvLines.join('\r\n'),
    'text/csv;charset=utf-8'
  );
}
