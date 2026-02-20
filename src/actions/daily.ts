'use server';

import * as db from '@/db';
import { formatDate } from '@/lib/utils';
import type { DailyPlan, TimeBlock } from '@/db';

export async function getDailyPlan(date: Date): Promise<{
  plan: DailyPlan | null;
  blocks: TimeBlock[];
}> {
  const dateStr = formatDate(date);
  return db.getDailyPlan(dateStr);
}

export async function createDailyPlan(date: Date): Promise<DailyPlan> {
  const dateStr = formatDate(date);
  return db.createDailyPlan(dateStr);
}

export async function updateDailyPlan(id: string, updates: Partial<DailyPlan>): Promise<void> {
  return db.updateDailyPlan(id, updates);
}

export async function createTimeBlock(block: { dailyPlanId: string; label: string; type: 'deep' | 'shallow' | 'meeting' | 'break'; startMinutes: number; durationMinutes: number; taskIds?: string | null; notes?: string | null }): Promise<TimeBlock> {
  return db.createTimeBlock(block);
}

export async function updateTimeBlock(id: string, updates: Partial<TimeBlock>): Promise<void> {
  return db.updateTimeBlock(id, updates);
}

export async function deleteTimeBlock(id: string): Promise<void> {
  return db.deleteTimeBlock(id);
}

export async function recalculateDailyPlanStats(dailyPlanId: string): Promise<void> {
  return db.recalculateDailyPlanStats(dailyPlanId);
}
