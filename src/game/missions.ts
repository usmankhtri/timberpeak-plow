import { DriverBadge, QuestItem, SaveData } from './types';

export const QUEST_TEMPLATES: ReadonlyArray<Omit<QuestItem, 'progress' | 'claimed'>> = [
  { id: 'plow_snow', label: 'Haul 150 m³ of snow', target: 150, rewardCash: 40, rewardXp: 85 },
  { id: 'drift_combo', label: 'Reach a ×3 Drift Combo', target: 3, rewardCash: 50, rewardXp: 95 },
  { id: 'golden_hits', label: 'Collect 3 Golden Drifts', target: 3, rewardCash: 62, rewardXp: 115 },
  { id: 'blizzard_haul', label: 'Plow 50 m³ in storm/squall', target: 50, rewardCash: 75, rewardXp: 130 },
];

export function createInitialQuests(): QuestItem[] {
  return QUEST_TEMPLATES.map((t) => ({ ...t, progress: 0, claimed: false }));
}

export function getTodayKey(now = new Date()): string {
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function refreshDailyQuests(save: Pick<SaveData,'questDay'|'quests'>, now = new Date()) {
  const day = getTodayKey(now);
  if (day === save.questDay) return false;
  save.quests = createInitialQuests();
  save.questDay = day;
  return true;
}

export function getWeeklySeasonInfo(now = new Date()): { seasonId: string; label: string; timeLeftLabel: string } {
  const utc = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const dayNum = utc.getUTCDay() || 7; // Mon=1 .. Sun=7
  utc.setUTCDate(utc.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((utc.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  const seasonId = `${utc.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;

  // Time left until next Monday 00:00 UTC
  const nextMonday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + (8 - dayNum)));
  const msLeft = Math.max(0, nextMonday.getTime() - now.getTime());
  const days = Math.floor(msLeft / 86400000);
  const hours = Math.floor((msLeft % 86400000) / 3600000);
  return {
    seasonId,
    label: `Season ${weekNo}`,
    timeLeftLabel: `${days}d ${hours}h left`,
  };
}

export function computeDriverBadges(stats: {
  lifetimeCash: number;
  rebirths: number;
  level: number;
  totalSnowCleared: number;
  bestScore: number;
}): DriverBadge[] {
  const out: DriverBadge[] = [];
  if (stats.totalSnowCleared >= 100) out.push({ id: 'first_plow', label: 'Trailblazer', tone: 'blue' });
  if (stats.totalSnowCleared >= 2500) out.push({ id: 'snow_boss', label: 'Snow Baron', tone: 'cyan' });
  if (stats.bestScore >= 600) out.push({ id: 'shift_ace', label: 'Shift Ace', tone: 'gold' });
  if (stats.lifetimeCash >= 2500) out.push({ id: 'tycoon', label: 'Depot Tycoon', tone: 'green' });
  if (stats.level >= 5) out.push({ id: 'veteran', label: 'Alpine Pro', tone: 'amber' });
  if (stats.rebirths >= 1) out.push({ id: 'reborn', label: 'Glacier Legend', tone: 'purple' });
  return out;
}

export function getLeaderboardTierBadge(rebirths: number, lifetimeCash: number): { label: string; colorClass: string } {
  if (rebirths >= 3) return { label: 'Glacier King', colorClass: 'bg-[#7c3aed] text-[#f3e8ff]' };
  if (rebirths >= 1) return { label: 'Storm Ace', colorClass: 'bg-[#0284c7] text-[#e0f2fe]' };
  if (lifetimeCash >= 1000) return { label: 'Ridge Pro', colorClass: 'bg-[#d97706] text-[#fffbeb]' };
  return { label: 'Rookie', colorClass: 'bg-[#334155] text-[#cbd5e1]' };
}

export function computeOfflineEarnings(
  save: SaveData,
  nowMs = Date.now(),
): { earned: number; minutesAway: number } {
  if (!save.lastSeenAt || save.lastSeenAt <= 0) return { earned: 0, minutesAway: 0 };
  const elapsedSec = Math.max(0, (nowMs - save.lastSeenAt) / 1000);
  if (elapsedSec < 90) return { earned: 0, minutesAway: 0 }; // require >= 1.5 min away

  const cappedSec = Math.min(4 * 3600, elapsedSec); // cap at 4 hours
  const minutesAway = Math.floor(cappedSec / 60);
  const depotPower = 1 + save.upgrades.silo * 0.6 + save.upgrades.melter * 0.55 + save.rebirths * 0.9;
  const activeBonus = save.siloStored > 0 || save.lifetimeCash > 0 ? 1 : 0;
  if (!activeBonus) return { earned: 0, minutesAway: 0 };
  const earned = Math.min(450, Math.round(minutesAway * 0.38 * depotPower));
  return { earned, minutesAway };
}
