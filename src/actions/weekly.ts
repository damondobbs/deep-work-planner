'use server';

import { getDb, saveDb } from '@/db';
import { weeklyPlans, weeklyPlanProjects, dailyPlans, type WeeklyPlan } from '@/db/schema';
import { formatDate, generateId, getWeekStart } from '@/lib/utils';
import { eq } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';

export async function getWeeklyPlan(date: Date): Promise<WeeklyPlan | null> {
  const db = await getDb();
  const weekStart = getWeekStart(date);
  const plans = await db.select().from(weeklyPlans).where(eq(weeklyPlans.weekStart, weekStart));
  return plans[0] || null;
}

export async function getWeeklyStats(weekStart: Date): Promise<{
  plannedDeepHours: number;
  actualDeepMinutes: number;
  plannedShallowHours: number;
  actualShallowMinutes: number;
  shutdownStreak: number;
}> {
  const db = await getDb();
  let actualDeepMinutes = 0;
  let actualShallowMinutes = 0;
  let shutdownStreak = 0;

  for (let i = 0; i < 7; i++) {
    const date = new Date(weekStart);
    date.setDate(date.getDate() + i);
    const dateStr = formatDate(date);

    const plans = await db.select().from(dailyPlans).where(eq(dailyPlans.date, dateStr));
    if (plans[0]) {
      actualDeepMinutes += plans[0].deepWorkMinutesLogged || 0;
      actualShallowMinutes += plans[0].shallowWorkMinutesLogged || 0;
    }
  }

  const today = new Date();
  for (let i = 0; i < 30; i++) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);
    const dateStr = formatDate(date);

    const plans = await db.select().from(dailyPlans).where(eq(dailyPlans.date, dateStr));
    if (plans[0]?.shutdownCompleted) {
      shutdownStreak++;
    } else if (i > 0) {
      break;
    }
  }

  return {
    plannedDeepHours: 0,
    actualDeepMinutes,
    plannedShallowHours: 0,
    actualShallowMinutes,
    shutdownStreak,
  };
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
  const db = await getDb();
  const weekStart = getWeekStart(date);
  const now = new Date().toISOString();

  const existing = await db.select().from(weeklyPlans).where(eq(weeklyPlans.weekStart, weekStart));

  let planId: string;

  if (existing[0]) {
    planId = existing[0].id;
    await db.update(weeklyPlans)
      .set({
        narrative: data.narrative,
        deepWorkTargetHours: data.deepWorkTargetHours,
        shallowWorkBudgetHours: data.shallowWorkBudgetHours,
        meetingHours: data.meetingHours,
        updatedAt: now,
      })
      .where(eq(weeklyPlans.id, planId));
    
    await db.delete(weeklyPlanProjects).where(eq(weeklyPlanProjects.weeklyPlanId, planId));
  } else {
    planId = generateId();
    await db.insert(weeklyPlans).values({
      id: planId,
      weekStart,
      narrative: data.narrative,
      deepWorkTargetHours: data.deepWorkTargetHours,
      shallowWorkBudgetHours: data.shallowWorkBudgetHours,
      meetingHours: data.meetingHours,
      createdAt: now,
      updatedAt: now,
    });
  }

  for (const projectId of data.projectIds) {
    await db.insert(weeklyPlanProjects).values({
      id: generateId(),
      weeklyPlanId: planId,
      projectId,
    });
  }

  await saveDb();
  revalidatePath('/');

  return (await db.select().from(weeklyPlans).where(eq(weeklyPlans.id, planId)))[0] as WeeklyPlan;
}
