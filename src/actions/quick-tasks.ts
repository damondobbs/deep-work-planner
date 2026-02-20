'use server';

import * as db from '@/db';
import type { QuickTask } from '@/db';

export async function getQuickTasks(): Promise<QuickTask[]> {
  return db.getQuickTasks();
}

export async function createQuickTask(name: string, type: 'deep' | 'shallow' = 'shallow'): Promise<QuickTask> {
  return db.createQuickTask(name, type);
}

export async function completeQuickTask(id: string): Promise<void> {
  return db.completeQuickTask(id);
}

export async function deleteQuickTask(id: string): Promise<void> {
  return db.deleteQuickTask(id);
}
