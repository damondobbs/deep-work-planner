'use server';

import * as db from '@/db';
import { getWeekStart } from '@/lib/utils';
import type { WeeklyPlan } from '@/db';

export async function getWeeklyPlan(date: Date): Promise<WeeklyPlan | null> {
  const weekStart = getWeekStart(date);
  return db.getWeeklyPlan(weekStart);
}

export async function getWeeklyStats(date: Date): Promise<{
  plannedDeepHours: number;
  actualDeepMinutes: number;
  plannedShallowHours: number;
  actualShallowMinutes: number;
  shutdownStreak: number;
}> {
  const weekStart = new Date(getWeekStart(date));
  return db.getWeeklyStats(weekStart);
}

export async function createOrUpdateWeeklyPlan(
  date: Date,
  data: {
    narrative: string;
    deepWorkTargetHours: number;
    shallowWorkBudgetHours: number;
    meetingHours: number;
    projectIds: string[];
  }
): Promise<WeeklyPlan> {
  const weekStart = getWeekStart(date);
  return db.createOrUpdateWeeklyPlan(weekStart, data);
}
