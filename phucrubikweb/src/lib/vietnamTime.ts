/**
 * Vietnam Timezone (Asia/Ho_Chi_Minh, UTC+7) & Authoritative Server Clock Sync
 * Ensures device clock manipulation cannot spoof membership durations or log timestamps.
 */

let serverOffsetMs = 0;
let lastSyncAt = 0;

export async function syncServerTime(): Promise<number> {
  try {
    const t0 = performance.now();
    const res = await fetch('/api/time', { cache: 'no-store' });
    if (!res.ok) return Date.now() + serverOffsetMs;
    const data = (await res.json()) as { serverTimeMs?: number };
    const t1 = performance.now();
    if (typeof data.serverTimeMs === 'number') {
      const rttHalf = (t1 - t0) / 2;
      serverOffsetMs = data.serverTimeMs + rttHalf - Date.now();
      lastSyncAt = Date.now();
    }
  } catch {
    // Keep existing offset if offline
  }
  return getAuthoritativeNowMs();
}

export function getAuthoritativeNowMs(): number {
  return Date.now() + serverOffsetMs;
}

export function isServerTimeSynced(): boolean {
  return lastSyncAt > 0;
}

/**
 * Formats a timestamp in Asia/Ho_Chi_Minh as DD/MM/YYYY – HH:mm:ss
 */
export function formatVietnamDateTime(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return '—';
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
  const parts = formatter.formatToParts(new Date(ms));
  const get = (t: string) => parts.find((p) => p.type === t)?.value || '00';
  return `${get('day')}/${get('month')}/${get('year')} – ${get('hour')}:${get('minute')}:${get('second')}`;
}

export function formatVietnamDate(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return '—';
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  const parts = formatter.formatToParts(new Date(ms));
  const get = (t: string) => parts.find((p) => p.type === t)?.value || '00';
  return `${get('day')}/${get('month')}/${get('year')}`;
}

export function formatVietnamTimeOnly(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return '—';
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
  const parts = formatter.formatToParts(new Date(ms));
  const get = (t: string) => parts.find((p) => p.type === t)?.value || '00';
  return `${get('hour')}:${get('minute')}:${get('second')}`;
}

export function getVietnamDateKey(ms: number): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(new Date(ms)); // YYYY-MM-DD in UTC+7
}

export function getVietnamMonthKey(ms: number): string {
  return getVietnamDateKey(ms).slice(0, 7); // YYYY-MM
}

export function formatVnd(amount: number): string {
  return new Intl.NumberFormat('vi-VN').format(Math.round(amount)) + ' VNĐ';
}

export function getDaysRemaining(endDateMs: number, nowMs = getAuthoritativeNowMs()): number {
  if (!endDateMs || endDateMs <= nowMs) return 0;
  return Math.ceil((endDateMs - nowMs) / 86400000);
}
