'use server';

import * as db from '@/db';
import type { Initiative, Project, Task } from '@/db';

export async function getInitiatives(): Promise<Initiative[]> {
  return db.getInitiatives();
}

export async function getActiveInitiatives(): Promise<Initiative[]> {
  return db.getActiveInitiatives();
}

export async function createInitiative(name: string, description?: string): Promise<Initiative> {
  return db.createInitiative(name, description);
}

export async function updateInitiative(id: string, updates: Partial<Initiative>): Promise<void> {
  return db.updateInitiative(id, updates);
}

export async function deleteInitiative(id: string): Promise<void> {
  return db.deleteInitiative(id);
}

export async function getProjects(initiativeId?: string): Promise<Project[]> {
  return db.getProjects(initiativeId);
}

export async function getOnDeskProjects(): Promise<Project[]> {
  return db.getOnDeskProjects();
}

export async function createProject(name: string, initiativeId?: string, description?: string): Promise<Project> {
  return db.createProject(name, initiativeId, description);
}

export async function updateProject(id: string, updates: Partial<Project>): Promise<void> {
  return db.updateProject(id, updates);
}

export async function deleteProject(id: string): Promise<void> {
  return db.deleteProject(id);
}

export async function getTasks(projectId?: string): Promise<Task[]> {
  return db.getTasks(projectId);
}

export async function createTask(name: string, projectId?: string, type: 'deep' | 'shallow' = 'deep'): Promise<Task> {
  return db.createTask(name, projectId, type);
}

export async function updateTask(id: string, updates: Partial<Task>): Promise<void> {
  return db.updateTask(id, updates);
}

export async function deleteTask(id: string): Promise<void> {
  return db.deleteTask(id);
}
