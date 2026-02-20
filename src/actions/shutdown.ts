'use server';

import { getDb, saveDb } from '@/db';
import { shutdownEntries, shutdownTaskTriage, dailyPlans, timeBlocks, quickTasks, type ShutdownEntry } from '@/db/schema';
import { formatDate, generateId } from '@/lib/utils';
import { eq } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';

export async function getShutdownEntry(date: Date): Promise<ShutdownEntry | null> {
  const db = await getDb();
  const dateStr = formatDate(date);
  const entries = await db.select().from(shutdownEntries).where(eq(shutdownEntries.date, dateStr));
  return entries[0] || null;
}

export async function getIncompleteTasks(date: Date): Promise<{ name: string; id: string | null; type: 'block' | 'quick' }[]> {
  const db = await getDb();
  const dateStr = formatDate(date);
  
  const incomplete: { name: string; id: string | null; type: 'block' | 'quick' }[] = [];

  const plans = await db.select().from(dailyPlans).where(eq(dailyPlans.date, dateStr));
  if (plans[0]) {
    const blocks = await db.select().from(timeBlocks).where(eq(timeBlocks.dailyPlanId, plans[0].id));
    for (const block of blocks) {
      const endMinutes = block.startMinutes + block.durationMinutes;
      const currentMinutes = new Date().getHours() * 60 + new Date().getMinutes();
      if (endMinutes > currentMinutes) {
        incomplete.push({ name: block.label, id: block.id, type: 'block' });
      }
    }
  }

  const tasks = await db.select().from(quickTasks).where(eq(quickTasks.status, 'todo'));
  for (const task of tasks) {
    incomplete.push({ name: task.name, id: task.id, type: 'quick' });
  }

  return incomplete;
}

export async function completeShutdown(date: Date, data: {
  looseThoughts: string;
  tomorrowPriority: string;
  triagedTasks: { taskName: string; taskId: string | null; action: 'done' | 'deferred' | 'noted'; note?: string }[];
}): Promise<void> {
  const db = await getDb();
  const dateStr = formatDate(date);

  const existingEntries = await db.select().from(shutdownEntries).where(eq(shutdownEntries.date, dateStr));
  
  let shutdownId: string;
  if (existingEntries[0]) {
    shutdownId = existingEntries[0].id;
    await db.update(shutdownEntries)
      .set({
        looseThoughts: data.looseThoughts,
        tomorrowPriority: data.tomorrowPriority,
        completedAt: new Date().toISOString(),
      })
      .where(eq(shutdownEntries.id, shutdownId));
  } else {
    shutdownId = generateId();
    await db.insert(shutdownEntries).values({
      id: shutdownId,
      date: dateStr,
      looseThoughts: data.looseThoughts,
      tomorrowPriority: data.tomorrowPriority,
      completedAt: new Date().toISOString(),
    });
  }

  for (const triage of data.triagedTasks) {
    await db.insert(shutdownTaskTriage).values({
      id: generateId(),
      shutdownEntryId: shutdownId,
      taskName: triage.taskName,
      taskId: triage.taskId,
      action: triage.action,
      note: triage.note,
    });

    if (triage.action === 'done' && triage.taskId) {
      await db.update(quickTasks)
        .set({ status: 'done' })
        .where(eq(quickTasks.id, triage.taskId));
    }
  }

  const plans = await db.select().from(dailyPlans).where(eq(dailyPlans.date, dateStr));
  if (plans[0]) {
    await db.update(dailyPlans)
      .set({ shutdownCompleted: true })
      .where(eq(dailyPlans.id, plans[0].id));
  }

  await saveDb();
  revalidatePath('/');
}
