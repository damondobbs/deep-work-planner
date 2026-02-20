import * as fs from 'fs';
import * as path from 'path';

const DATA_DIR = process.env.DATA_DIR || '/tmp';
const DB_PATH = path.join(DATA_DIR, 'deepwork-planner.json');

interface DeepWorkData {
  initiatives: Initiative[];
  projects: Project[];
  tasks: Task[];
  weeklyPlans: WeeklyPlan[];
  weeklyPlanProjects: WeeklyPlanProject[];
  dailyPlans: DailyPlan[];
  timeBlocks: TimeBlock[];
  quickTasks: QuickTask[];
  shutdownEntries: ShutdownEntry[];
  shutdownTaskTriage: ShutdownTaskTriage[];
}

const defaultData: DeepWorkData = {
  initiatives: [],
  projects: [],
  tasks: [],
  weeklyPlans: [],
  weeklyPlanProjects: [],
  dailyPlans: [],
  timeBlocks: [],
  quickTasks: [],
  shutdownEntries: [],
  shutdownTaskTriage: [],
};

let cachedData: DeepWorkData | null = null;

function loadData(): DeepWorkData {
  if (cachedData) return cachedData;
  
  try {
    if (fs.existsSync(DB_PATH)) {
      const content = fs.readFileSync(DB_PATH, 'utf-8');
      cachedData = { ...defaultData, ...JSON.parse(content) };
    } else {
      cachedData = { ...defaultData };
    }
  } catch {
    cachedData = { ...defaultData };
  }
  
  return cachedData!;
}

export function saveData(): void {
  const data = loadData();
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2));
}

export function getInitiatives(): Initiative[] {
  return loadData().initiatives;
}

export function getActiveInitiatives(): Initiative[] {
  return loadData().initiatives.filter(i => i.status === 'active');
}

export function createInitiative(name: string, description?: string): Initiative {
  const data = loadData();
  const initiative: Initiative = {
    id: generateId(),
    name,
    description: description || null,
    status: 'active',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  data.initiatives.push(initiative);
  saveData();
  return initiative;
}

export function updateInitiative(id: string, updates: Partial<Initiative>): void {
  const data = loadData();
  const index = data.initiatives.findIndex(i => i.id === id);
  if (index !== -1) {
    data.initiatives[index] = { ...data.initiatives[index], ...updates, updatedAt: new Date().toISOString() };
    saveData();
  }
}

export function deleteInitiative(id: string): void {
  const data = loadData();
  data.initiatives = data.initiatives.filter(i => i.id !== id);
  data.projects = data.projects.filter(p => p.initiativeId !== id);
  saveData();
}

export function getProjects(initiativeId?: string): Project[] {
  const data = loadData();
  if (initiativeId) {
    return data.projects.filter(p => p.initiativeId === initiativeId);
  }
  return data.projects;
}

export function getOnDeskProjects(): Project[] {
  return loadData().projects.filter(p => p.status === 'on-desk');
}

export function createProject(name: string, initiativeId?: string, description?: string): Project {
  const data = loadData();
  const project: Project = {
    id: generateId(),
    name,
    initiativeId: initiativeId || null,
    description: description || null,
    status: 'backlog',
    deepWorkHoursEstimated: 0,
    deepWorkHoursLogged: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  data.projects.push(project);
  saveData();
  return project;
}

export function updateProject(id: string, updates: Partial<Project>): void {
  const data = loadData();
  const index = data.projects.findIndex(p => p.id === id);
  if (index !== -1) {
    data.projects[index] = { ...data.projects[index], ...updates, updatedAt: new Date().toISOString() };
    saveData();
  }
}

export function deleteProject(id: string): void {
  const data = loadData();
  data.projects = data.projects.filter(p => p.id !== id);
  saveData();
}

export function getTasks(projectId?: string): Task[] {
  const data = loadData();
  if (projectId) {
    return data.tasks.filter(t => t.projectId === projectId);
  }
  return data.tasks;
}

export function createTask(name: string, projectId?: string, type: 'deep' | 'shallow' = 'deep'): Task {
  const data = loadData();
  const task: Task = {
    id: generateId(),
    name,
    projectId: projectId || null,
    type,
    status: 'todo',
    estimatedMinutes: 0,
    actualMinutes: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  data.tasks.push(task);
  saveData();
  return task;
}

export function updateTask(id: string, updates: Partial<Task>): void {
  const data = loadData();
  const index = data.tasks.findIndex(t => t.id === id);
  if (index !== -1) {
    data.tasks[index] = { ...data.tasks[index], ...updates, updatedAt: new Date().toISOString() };
    saveData();
  }
}

export function deleteTask(id: string): void {
  const data = loadData();
  data.tasks = data.tasks.filter(t => t.id !== id);
  saveData();
}

export function getWeeklyPlan(weekStart: string): WeeklyPlan | null {
  return loadData().weeklyPlans.find(w => w.weekStart === weekStart) || null;
}

export function createOrUpdateWeeklyPlan(
  weekStart: string,
  data: {
    narrative: string;
    deepWorkTargetHours: number;
    shallowWorkBudgetHours: number;
    meetingHours: number;
    projectIds: string[];
  }
): WeeklyPlan {
  const dbData = loadData();
  const existingIndex = dbData.weeklyPlans.findIndex(w => w.weekStart === weekStart);
  
  let plan: WeeklyPlan;
  if (existingIndex !== -1) {
    plan = {
      ...dbData.weeklyPlans[existingIndex],
      ...data,
      updatedAt: new Date().toISOString(),
    };
    dbData.weeklyPlans[existingIndex] = plan;
  } else {
    plan = {
      id: generateId(),
      weekStart,
      ...data,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    dbData.weeklyPlans.push(plan);
  }
  
  // Update project associations
  dbData.weeklyPlanProjects = dbData.weeklyPlanProjects.filter(w => w.weeklyPlanId !== plan.id);
  for (const projectId of data.projectIds) {
    dbData.weeklyPlanProjects.push({
      id: generateId(),
      weeklyPlanId: plan.id,
      projectId,
    });
  }
  
  saveData();
  return plan;
}

export function getDailyPlan(date: string): { plan: DailyPlan | null; blocks: TimeBlock[] } {
  const data = loadData();
  const plan = data.dailyPlans.find(d => d.date === date) || null;
  const blocks = plan ? data.timeBlocks.filter(b => b.dailyPlanId === plan.id) : [];
  return { plan, blocks };
}

export function createDailyPlan(date: string): DailyPlan {
  const data = loadData();
  const plan: DailyPlan = {
    id: generateId(),
    date,
    notes: '',
    revisionCount: 0,
    deepWorkMinutesLogged: 0,
    shallowWorkMinutesLogged: 0,
    shutdownCompleted: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  data.dailyPlans.push(plan);
  saveData();
  return plan;
}

export function updateDailyPlan(id: string, updates: Partial<DailyPlan>): void {
  const data = loadData();
  const index = data.dailyPlans.findIndex(d => d.id === id);
  if (index !== -1) {
    data.dailyPlans[index] = { ...data.dailyPlans[index], ...updates, updatedAt: new Date().toISOString() };
    saveData();
  }
}

export function createTimeBlock(block: { dailyPlanId: string; label: string; type: 'deep' | 'shallow' | 'meeting' | 'break'; startMinutes: number; durationMinutes: number; taskIds?: string | null; notes?: string | null }): TimeBlock {
  const data = loadData();
  const newBlock: TimeBlock = {
    taskIds: null,
    notes: null,
    ...block,
    id: generateId(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  data.timeBlocks.push(newBlock);
  saveData();
  return newBlock;
}

export function updateTimeBlock(id: string, updates: Partial<TimeBlock>): void {
  const data = loadData();
  const index = data.timeBlocks.findIndex(b => b.id === id);
  if (index !== -1) {
    data.timeBlocks[index] = { ...data.timeBlocks[index], ...updates, updatedAt: new Date().toISOString() };
    saveData();
  }
}

export function deleteTimeBlock(id: string): void {
  const data = loadData();
  data.timeBlocks = data.timeBlocks.filter(b => b.id !== id);
  saveData();
}

export function recalculateDailyPlanStats(dailyPlanId: string): void {
  const data = loadData();
  const blocks = data.timeBlocks.filter(b => b.dailyPlanId === dailyPlanId);
  
  const deepWorkMinutes = blocks
    .filter(b => b.type === 'deep')
    .reduce((sum, b) => sum + b.durationMinutes, 0);
  
  const shallowWorkMinutes = blocks
    .filter(b => b.type === 'shallow')
    .reduce((sum, b) => sum + b.durationMinutes, 0);
  
  const planIndex = data.dailyPlans.findIndex(d => d.id === dailyPlanId);
  if (planIndex !== -1) {
    data.dailyPlans[planIndex].deepWorkMinutesLogged = deepWorkMinutes;
    data.dailyPlans[planIndex].shallowWorkMinutesLogged = shallowWorkMinutes;
    data.dailyPlans[planIndex].updatedAt = new Date().toISOString();
    saveData();
  }
}

export function getQuickTasks(): QuickTask[] {
  return loadData().quickTasks.filter(t => t.status === 'todo');
}

export function createQuickTask(name: string, type: 'deep' | 'shallow' = 'shallow'): QuickTask {
  const data = loadData();
  const task: QuickTask = {
    id: generateId(),
    name,
    type,
    status: 'todo',
    createdAt: new Date().toISOString(),
  };
  data.quickTasks.push(task);
  saveData();
  return task;
}

export function completeQuickTask(id: string): void {
  const data = loadData();
  const index = data.quickTasks.findIndex(t => t.id === id);
  if (index !== -1) {
    data.quickTasks[index].status = 'done';
    saveData();
  }
}

export function deleteQuickTask(id: string): void {
  const data = loadData();
  data.quickTasks = data.quickTasks.filter(t => t.id !== id);
  saveData();
}

export function getShutdownEntry(date: string): ShutdownEntry | null {
  return loadData().shutdownEntries.find(s => s.date === date) || null;
}

export function getIncompleteTasks(date: string): { name: string; id: string | null; type: 'block' | 'quick' }[] {
  const data = loadData();
  const incomplete: { name: string; id: string | null; type: 'block' | 'quick' }[] = [];
  
  const plan = data.dailyPlans.find(d => d.date === date);
  if (plan) {
    const blocks = data.timeBlocks.filter(b => b.dailyPlanId === plan.id);
    const currentMinutes = new Date().getHours() * 60 + new Date().getMinutes();
    for (const block of blocks) {
      const endMinutes = block.startMinutes + block.durationMinutes;
      if (endMinutes > currentMinutes) {
        incomplete.push({ name: block.label, id: block.id, type: 'block' });
      }
    }
  }
  
  const tasks = data.quickTasks.filter(t => t.status === 'todo');
  for (const task of tasks) {
    incomplete.push({ name: task.name, id: task.id, type: 'quick' });
  }
  
  return incomplete;
}

export function completeShutdown(date: string, data: {
  looseThoughts: string;
  tomorrowPriority: string;
  triagedTasks: { taskName: string; taskId: string | null; action: 'done' | 'deferred' | 'noted'; note?: string }[];
}): void {
  const dbData = loadData();
  
  let shutdownId: string;
  const existingIndex = dbData.shutdownEntries.findIndex(s => s.date === date);
  
  if (existingIndex !== -1) {
    shutdownId = dbData.shutdownEntries[existingIndex].id;
    dbData.shutdownEntries[existingIndex] = {
      ...dbData.shutdownEntries[existingIndex],
      looseThoughts: data.looseThoughts,
      tomorrowPriority: data.tomorrowPriority,
      completedAt: new Date().toISOString(),
    };
  } else {
    shutdownId = generateId();
    dbData.shutdownEntries.push({
      id: shutdownId,
      date,
      looseThoughts: data.looseThoughts,
      tomorrowPriority: data.tomorrowPriority,
      completedAt: new Date().toISOString(),
    });
  }
  
  for (const triage of data.triagedTasks) {
    dbData.shutdownTaskTriage.push({
      id: generateId(),
      shutdownEntryId: shutdownId,
      taskName: triage.taskName,
      taskId: triage.taskId,
      action: triage.action,
      note: triage.note || null,
    });
    
    if (triage.action === 'done' && triage.taskId) {
      const taskIndex = dbData.quickTasks.findIndex(t => t.id === triage.taskId);
      if (taskIndex !== -1) {
        dbData.quickTasks[taskIndex].status = 'done';
      }
    }
  }
  
  const planIndex = dbData.dailyPlans.findIndex(d => d.date === date);
  if (planIndex !== -1) {
    dbData.dailyPlans[planIndex].shutdownCompleted = true;
  }
  
  saveData();
}

export function getWeeklyStats(weekStart: Date): {
  plannedDeepHours: number;
  actualDeepMinutes: number;
  plannedShallowHours: number;
  actualShallowMinutes: number;
  shutdownStreak: number;
} {
  const data = loadData();
  let actualDeepMinutes = 0;
  let actualShallowMinutes = 0;
  let shutdownStreak = 0;
  
  for (let i = 0; i < 7; i++) {
    const date = new Date(weekStart);
    date.setDate(date.getDate() + i);
    const dateStr = formatDate(date);
    
    const plan = data.dailyPlans.find(d => d.date === dateStr);
    if (plan) {
      actualDeepMinutes += plan.deepWorkMinutesLogged || 0;
      actualShallowMinutes += plan.shallowWorkMinutesLogged || 0;
    }
  }
  
  const today = new Date();
  for (let i = 0; i < 30; i++) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);
    const dateStr = formatDate(date);
    
    const plan = data.dailyPlans.find(d => d.date === dateStr);
    if (plan?.shutdownCompleted) {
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

function generateId(): string {
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
}

function formatDate(date: Date): string {
  return date.toISOString().split('T')[0];
}

// Types
export interface Initiative {
  id: string;
  name: string;
  description: string | null;
  status: 'active' | 'paused' | 'completed';
  createdAt: string;
  updatedAt: string;
}

export interface Project {
  id: string;
  initiativeId: string | null;
  name: string;
  description: string | null;
  status: 'on-desk' | 'backlog' | 'completed';
  deepWorkHoursEstimated: number;
  deepWorkHoursLogged: number;
  createdAt: string;
  updatedAt: string;
}

export interface Task {
  id: string;
  projectId: string | null;
  name: string;
  type: 'deep' | 'shallow';
  status: 'todo' | 'in-progress' | 'done' | 'deferred';
  estimatedMinutes: number;
  actualMinutes: number;
  createdAt: string;
  updatedAt: string;
}

export interface WeeklyPlan {
  id: string;
  weekStart: string;
  narrative: string | null;
  deepWorkTargetHours: number;
  shallowWorkBudgetHours: number;
  meetingHours: number;
  createdAt: string;
  updatedAt: string;
}

export interface WeeklyPlanProject {
  id: string;
  weeklyPlanId: string;
  projectId: string;
}

export interface DailyPlan {
  id: string;
  date: string;
  notes: string | null;
  revisionCount: number;
  deepWorkMinutesLogged: number;
  shallowWorkMinutesLogged: number;
  shutdownCompleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TimeBlock {
  id: string;
  dailyPlanId: string;
  taskIds: string | null;
  label: string;
  type: 'deep' | 'shallow' | 'meeting' | 'break';
  startMinutes: number;
  durationMinutes: number;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface QuickTask {
  id: string;
  name: string;
  type: 'deep' | 'shallow';
  status: 'todo' | 'done' | 'deferred';
  createdAt: string;
}

export interface ShutdownEntry {
  id: string;
  date: string;
  looseThoughts: string | null;
  tomorrowPriority: string | null;
  completedAt: string | null;
}

export interface ShutdownTaskTriage {
  id: string;
  shutdownEntryId: string;
  taskName: string;
  taskId: string | null;
  action: 'done' | 'deferred' | 'noted';
  note: string | null;
}
