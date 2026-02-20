'use server';

import { getDb, saveDb } from '@/db';
import { quickTasks, type NewQuickTask, type QuickTask } from '@/db/schema';
import { generateId } from '@/lib/utils';
import { eq } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';

export async function getQuickTasks(): Promise<QuickTask[]> {
  const db = await getDb();
  return db.select().from(quickTasks).where(eq(quickTasks.status, 'todo'));
}

export async function createQuickTask(name: string, type: 'deep' | 'shallow' = 'shallow'): Promise<QuickTask> {
  const db = await getDb();
  const newTask: NewQuickTask = {
    id: generateId(),
    name,
    type,
    status: 'todo',
    createdAt: new Date().toISOString(),
  };

  await db.insert(quickTasks).values(newTask);
  await saveDb();
  revalidatePath('/');

  return newTask as QuickTask;
}

export async function completeQuickTask(id: string): Promise<void> {
  const db = await getDb();
  await db.update(quickTasks)
    .set({ status: 'done' })
    .where(eq(quickTasks.id, id));
  await saveDb();
  revalidatePath('/');
}

export async function deleteQuickTask(id: string): Promise<void> {
  const db = await getDb();
  await db.delete(quickTasks).where(eq(quickTasks.id, id));
  await saveDb();
  revalidatePath('/');
}
