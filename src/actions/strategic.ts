'use server';

import { getDb, saveDb } from '@/db';
import { initiatives, projects, tasks, type Initiative, type Project, type Task } from '@/db/schema';
import { generateId } from '@/lib/utils';
import { eq } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';

export async function getInitiatives(): Promise<Initiative[]> {
  const db = await getDb();
  return db.select().from(initiatives);
}

export async function getActiveInitiatives(): Promise<Initiative[]> {
  const db = await getDb();
  return db.select().from(initiatives).where(eq(initiatives.status, 'active'));
}

export async function createInitiative(name: string, description?: string): Promise<Initiative> {
  const db = await getDb();
  const now = new Date().toISOString();

  const initiative = {
    id: generateId(),
    name,
    description: description || null,
    status: 'active' as const,
    createdAt: now,
    updatedAt: now,
  };

  await db.insert(initiatives).values(initiative);
  await saveDb();
  revalidatePath('/');

  return initiative as Initiative;
}

export async function updateInitiative(id: string, updates: Partial<Initiative>): Promise<void> {
  const db = await getDb();
  await db.update(initiatives)
    .set({ ...updates, updatedAt: new Date().toISOString() })
    .where(eq(initiatives.id, id));
  await saveDb();
  revalidatePath('/');
}

export async function deleteInitiative(id: string): Promise<void> {
  const db = await getDb();
  await db.delete(initiatives).where(eq(initiatives.id, id));
  await saveDb();
  revalidatePath('/');
}

export async function getProjects(initiativeId?: string): Promise<Project[]> {
  const db = await getDb();
  if (initiativeId) {
    return db.select().from(projects).where(eq(projects.initiativeId, initiativeId));
  }
  return db.select().from(projects);
}

export async function getOnDeskProjects(): Promise<Project[]> {
  const db = await getDb();
  return db.select().from(projects).where(eq(projects.status, 'on-desk'));
}

export async function createProject(name: string, initiativeId?: string, description?: string): Promise<Project> {
  const db = await getDb();
  const now = new Date().toISOString();

  const project = {
    id: generateId(),
    name,
    initiativeId: initiativeId || null,
    description: description || null,
    status: 'backlog' as const,
    deepWorkHoursEstimated: 0,
    deepWorkHoursLogged: 0,
    createdAt: now,
    updatedAt: now,
  };

  await db.insert(projects).values(project);
  await saveDb();
  revalidatePath('/');

  return project as Project;
}

export async function updateProject(id: string, updates: Partial<Project>): Promise<void> {
  const db = await getDb();
  await db.update(projects)
    .set({ ...updates, updatedAt: new Date().toISOString() })
    .where(eq(projects.id, id));
  await saveDb();
  revalidatePath('/');
}

export async function deleteProject(id: string): Promise<void> {
  const db = await getDb();
  await db.delete(projects).where(eq(projects.id, id));
  await saveDb();
  revalidatePath('/');
}

export async function getTasks(projectId?: string): Promise<Task[]> {
  const db = await getDb();
  if (projectId) {
    return db.select().from(tasks).where(eq(tasks.projectId, projectId));
  }
  return db.select().from(tasks);
}

export async function createTask(name: string, projectId?: string, type: 'deep' | 'shallow' = 'deep'): Promise<Task> {
  const db = await getDb();
  const now = new Date().toISOString();

  const task = {
    id: generateId(),
    name,
    projectId: projectId || null,
    type,
    status: 'todo' as const,
    estimatedMinutes: 0,
    actualMinutes: 0,
    createdAt: now,
    updatedAt: now,
  };

  await db.insert(tasks).values(task);
  await saveDb();
  revalidatePath('/');

  return task as Task;
}

export async function updateTask(id: string, updates: Partial<Task>): Promise<void> {
  const db = await getDb();
  await db.update(tasks)
    .set({ ...updates, updatedAt: new Date().toISOString() })
    .where(eq(tasks.id, id));
  await saveDb();
  revalidatePath('/');
}

export async function deleteTask(id: string): Promise<void> {
  const db = await getDb();
  await db.delete(tasks).where(eq(tasks.id, id));
  await saveDb();
  revalidatePath('/');
}
