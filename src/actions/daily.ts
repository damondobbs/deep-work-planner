'use server';

import { getDb, saveDb } from '@/db';
import { dailyPlans, timeBlocks, type NewDailyPlan, type NewTimeBlock, type DailyPlan, type TimeBlock } from '@/db/schema';
import { formatDate, generateId } from '@/lib/utils';
import { eq } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';

export async function getDailyPlan(date: Date): Promise<{
  plan: DailyPlan | null;
  blocks: TimeBlock[];
}> {
  const db = await getDb();
  const dateStr = formatDate(date);

  const plans = await db.select().from(dailyPlans).where(eq(dailyPlans.date, dateStr));
  const plan = plans[0] || null;

  let blocks: TimeBlock[] = [];
  if (plan) {
    blocks = await db.select().from(timeBlocks).where(eq(timeBlocks.dailyPlanId, plan.id));
  }

  return { plan, blocks };
}

export async function createDailyPlan(date: Date): Promise<DailyPlan> {
  const db = await getDb();
  const dateStr = formatDate(date);
  const now = new Date().toISOString();

  const newPlan: NewDailyPlan = {
    id: generateId(),
    date: dateStr,
    notes: '',
    revisionCount: 0,
    deepWorkMinutesLogged: 0,
    shallowWorkMinutesLogged: 0,
    shutdownCompleted: false,
    createdAt: now,
    updatedAt: now,
  };

  await db.insert(dailyPlans).values(newPlan);
  await saveDb();
  revalidatePath('/');

  return newPlan as DailyPlan;
}

export async function updateDailyPlan(id: string, updates: Partial<DailyPlan>): Promise<void> {
  const db = await getDb();
  await db.update(dailyPlans)
    .set({ ...updates, updatedAt: new Date().toISOString() })
    .where(eq(dailyPlans.id, id));
  await saveDb();
  revalidatePath('/');
}

export async function createTimeBlock(block: Omit<NewTimeBlock, 'id' | 'createdAt' | 'updatedAt'>): Promise<TimeBlock> {
  const db = await getDb();
  const now = new Date().toISOString();

  const newBlock: NewTimeBlock = {
    ...block,
    id: generateId(),
    createdAt: now,
    updatedAt: now,
  };

  await db.insert(timeBlocks).values(newBlock);
  await saveDb();
  revalidatePath('/');

  return newBlock as TimeBlock;
}

export async function updateTimeBlock(id: string, updates: Partial<TimeBlock>): Promise<void> {
  const db = await getDb();
  await db.update(timeBlocks)
    .set({ ...updates, updatedAt: new Date().toISOString() })
    .where(eq(timeBlocks.id, id));
  await saveDb();
  revalidatePath('/');
}

export async function deleteTimeBlock(id: string): Promise<void> {
  const db = await getDb();
  await db.delete(timeBlocks).where(eq(timeBlocks.id, id));
  await saveDb();
  revalidatePath('/');
}

export async function recalculateDailyPlanStats(dailyPlanId: string): Promise<void> {
  const db = await getDb();
  const blocks = await db.select().from(timeBlocks).where(eq(timeBlocks.dailyPlanId, dailyPlanId));

  const deepWorkMinutes = blocks
    .filter(b => b.type === 'deep')
    .reduce((sum, b) => sum + b.durationMinutes, 0);

  const shallowWorkMinutes = blocks
    .filter(b => b.type === 'shallow')
    .reduce((sum, b) => sum + b.durationMinutes, 0);

  await db.update(dailyPlans)
    .set({
      deepWorkMinutesLogged: deepWorkMinutes,
      shallowWorkMinutesLogged: shallowWorkMinutes,
      updatedAt: new Date().toISOString(),
    })
    .where(eq(dailyPlans.id, dailyPlanId));
  
  await saveDb();
}
