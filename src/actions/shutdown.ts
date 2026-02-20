'use server';

import * as db from '@/db';
import { formatDate } from '@/lib/utils';
import type { ShutdownEntry } from '@/db';

export async function getShutdownEntry(date: Date): Promise<ShutdownEntry | null> {
  const dateStr = formatDate(date);
  return db.getShutdownEntry(dateStr);
}

export async function getIncompleteTasks(date: Date): Promise<{ name: string; id: string | null; type: 'block' | 'quick' }[]> {
  const dateStr = formatDate(date);
  return db.getIncompleteTasks(dateStr);
}

export async function completeShutdown(date: Date, data: {
  looseThoughts: string;
  tomorrowPriority: string;
  triagedTasks: { taskName: string; taskId: string | null; action: 'done' | 'deferred' | 'noted'; note?: string }[];
}): Promise<void> {
  const dateStr = formatDate(date);
  return db.completeShutdown(dateStr, data);
}
