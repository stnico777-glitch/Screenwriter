/**
 * Client-side writing streak tracking (localStorage).
 * Per client spec: days/weeks/months/years in a row, total pages, session duration.
 */

const STORAGE_KEY_PREFIX = 'screenwriter-streak';

interface WritingSession {
  date: string; // YYYY-MM-DD
  projectId: number;
  pages: number;
  words: number;
  durationMinutes?: number;
}

function getStorageKey(userId: string, projectId: number): string {
  return `${STORAGE_KEY_PREFIX}-${userId}-${projectId}`;
}

function getUserId(): string {
  try {
    const userStr = localStorage.getItem('user');
    if (!userStr) return 'guest';
    const user = JSON.parse(userStr);
    return String(user?.id ?? 'guest');
  } catch {
    return 'guest';
  }
}

export function getStoredSessions(projectId: number): WritingSession[] {
  const userId = getUserId();
  const key = getStorageKey(userId, projectId);
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveSessions(projectId: number, sessions: WritingSession[]): void {
  const userId = getUserId();
  const key = getStorageKey(userId, projectId);
  localStorage.setItem(key, JSON.stringify(sessions));
}

/** Record a writing session for today. Merges with existing today's session if any. */
export function recordSession(
  projectId: number,
  pages: number,
  words: number,
  durationMinutes?: number
): void {
  const today = new Date().toISOString().slice(0, 10);
  const sessions = getStoredSessions(projectId);
  const existing = sessions.find(s => s.date === today);
  if (existing) {
    existing.pages = Math.max(existing.pages, pages);
    existing.words = Math.max(existing.words, words);
    if (durationMinutes != null) {
      existing.durationMinutes = (existing.durationMinutes || 0) + durationMinutes;
    }
  } else {
    sessions.push({
      date: today,
      projectId,
      pages,
      words,
      durationMinutes
    });
  }
  sessions.sort((a, b) => a.date.localeCompare(b.date));
  saveSessions(projectId, sessions);
}

/** Get week string (YYYY-Www) for a date. Week 1 = first 7 days of year. */
function getWeekKey(dateStr: string): string {
  const d = new Date(dateStr + 'T12:00:00Z');
  const startOfYear = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const days = Math.floor((d.getTime() - startOfYear.getTime()) / 864e5);
  const weekNum = Math.min(53, Math.ceil((days + 1) / 7));
  return `${d.getUTCFullYear()}-W${String(weekNum).padStart(2, '0')}`;
}

/** Get month key (YYYY-MM) for a date. */
function getMonthKey(dateStr: string): string {
  return dateStr.slice(0, 7);
}

/** Compute consecutive days streak. If user wrote today, count from today backward; else count from yesterday. */
function computeDaysStreak(sessions: WritingSession[], endDate?: string): number {
  const today = new Date().toISOString().slice(0, 10);
  const dates = new Set(sessions.map(s => s.date));
  const end = endDate ?? (dates.has(today) ? today : new Date(Date.now() - 864e5).toISOString().slice(0, 10));
  let streak = 0;
  const d = new Date(end + 'T12:00:00Z');
  for (let i = 0; i < 366; i++) {
    const day = d.toISOString().slice(0, 10);
    if (dates.has(day)) streak++;
    else break;
    d.setUTCDate(d.getUTCDate() - 1);
  }
  return streak;
}

/** Compute consecutive weeks streak (weeks with at least one write day). */
function computeWeeksStreak(sessions: WritingSession[]): number {
  const weeks = new Set(sessions.map(s => getWeekKey(s.date)));
  if (weeks.size === 0) return 0;
  const sortedWeeks = Array.from(weeks).sort().reverse();
  let streak = 0;
  for (let i = 0; i < sortedWeeks.length; i++) {
    if (i > 0) {
      const curr = sortedWeeks[i];
      const prev = sortedWeeks[i - 1];
      const currParts = curr.match(/(\d{4})-W(\d{2})/);
      const prevParts = prev.match(/(\d{4})-W(\d{2})/);
      if (!currParts || !prevParts) break;
      const currY = parseInt(currParts[1], 10);
      const currW = parseInt(currParts[2], 10);
      const prevY = parseInt(prevParts[1], 10);
      const prevW = parseInt(prevParts[2], 10);
      const currNum = currY * 53 + currW;
      const prevNum = prevY * 53 + prevW;
      if (prevNum - currNum > 1) break;
    }
    streak++;
  }
  return streak;
}

/** Compute consecutive months streak (months with at least one write day). */
function computeMonthsStreak(sessions: WritingSession[]): number {
  const months = new Set(sessions.map(s => getMonthKey(s.date)));
  if (months.size === 0) return 0;
  const sortedMonths = Array.from(months).sort().reverse();
  let streak = 0;
  for (let i = 0; i < sortedMonths.length; i++) {
    if (i > 0) {
      const curr = sortedMonths[i];
      const prev = sortedMonths[i - 1];
      const [currY, currM] = curr.split('-').map(Number);
      const [prevY, prevM] = prev.split('-').map(Number);
      const currNum = currY * 12 + currM;
      const prevNum = prevY * 12 + prevM;
      if (prevNum - currNum > 1) break;
    }
    streak++;
  }
  return streak;
}

/** Check if user has written today (for streak continuity). */
export function hasWrittenToday(projectId: number): boolean {
  const today = new Date().toISOString().slice(0, 10);
  return getStoredSessions(projectId).some(s => s.date === today);
}

/** Get streak at risk: true if current streak would break if user doesn't write today (and it's late enough). */
export function isStreakAtRisk(projectId: number): boolean {
  const sessions = getStoredSessions(projectId);
  const today = new Date().toISOString().slice(0, 10);
  const yesterday = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
  const hasToday = sessions.some(s => s.date === today);
  if (hasToday) return false; // Already wrote today
  const hasYesterday = sessions.some(s => s.date === yesterday);
  if (!hasYesterday) return false; // No active streak
  const streak = computeDaysStreak(sessions, yesterday);
  return streak > 0; // Had a streak, today not written yet
}

export interface StreakStats {
  totalPages: number;
  totalWords: number;
  daysStreak: number;
  weeksStreak: number;
  monthsStreak: number;
  lastWriteDate: string | null;
  sessionsCount: number;
}

export function getStreakStats(projectId: number): StreakStats {
  const sessions = getStoredSessions(projectId);
  const totalPages = sessions.reduce((s, x) => s + x.pages, 0);
  const totalWords = sessions.reduce((s, x) => s + x.words, 0);
  const daysStreak = computeDaysStreak(sessions);
  const weeksStreak = computeWeeksStreak(sessions);
  const monthsStreak = computeMonthsStreak(sessions);
  const dates = Array.from(new Set(sessions.map(s => s.date))).sort();
  const lastWriteDate = dates.length > 0 ? dates[dates.length - 1] : null;
  return {
    totalPages,
    totalWords,
    daysStreak,
    weeksStreak,
    monthsStreak,
    lastWriteDate,
    sessionsCount: sessions.length
  };
}
