import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';

export const initiatives = sqliteTable('initiatives', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  description: text('description'),
  status: text('status', { enum: ['active', 'paused', 'completed'] }).notNull().default('active'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export const projects = sqliteTable('projects', {
  id: text('id').primaryKey(),
  initiativeId: text('initiative_id').references(() => initiatives.id),
  name: text('name').notNull(),
  description: text('description'),
  status: text('status', { enum: ['on-desk', 'backlog', 'completed'] }).notNull().default('backlog'),
  deepWorkHoursEstimated: integer('deep_work_hours_estimated').default(0),
  deepWorkHoursLogged: integer('deep_work_hours_logged').default(0),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export const tasks = sqliteTable('tasks', {
  id: text('id').primaryKey(),
  projectId: text('project_id').references(() => projects.id),
  name: text('name').notNull(),
  type: text('type', { enum: ['deep', 'shallow'] }).notNull().default('deep'),
  status: text('status', { enum: ['todo', 'in-progress', 'done', 'deferred'] }).notNull().default('todo'),
  estimatedMinutes: integer('estimated_minutes').default(0),
  actualMinutes: integer('actual_minutes').default(0),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export const weeklyPlans = sqliteTable('weekly_plans', {
  id: text('id').primaryKey(),
  weekStart: text('week_start').notNull().unique(),
  narrative: text('narrative'),
  deepWorkTargetHours: integer('deep_work_target_hours').default(0),
  shallowWorkBudgetHours: integer('shallow_work_budget_hours').default(0),
  meetingHours: integer('meeting_hours').default(0),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export const weeklyPlanProjects = sqliteTable('weekly_plan_projects', {
  id: text('id').primaryKey(),
  weeklyPlanId: text('weekly_plan_id').references(() => weeklyPlans.id).notNull(),
  projectId: text('project_id').references(() => projects.id).notNull(),
});

export const dailyPlans = sqliteTable('daily_plans', {
  id: text('id').primaryKey(),
  date: text('date').notNull().unique(),
  notes: text('notes'),
  revisionCount: integer('revision_count').default(0),
  deepWorkMinutesLogged: integer('deep_work_minutes_logged').default(0),
  shallowWorkMinutesLogged: integer('shallow_work_minutes_logged').default(0),
  shutdownCompleted: integer('shutdown_completed', { mode: 'boolean' }).default(false),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export const timeBlocks = sqliteTable('time_blocks', {
  id: text('id').primaryKey(),
  dailyPlanId: text('daily_plan_id').references(() => dailyPlans.id).notNull(),
  taskIds: text('task_ids'),
  label: text('label').notNull(),
  type: text('type', { enum: ['deep', 'shallow', 'meeting', 'break'] }).notNull().default('deep'),
  startMinutes: integer('start_minutes').notNull(),
  durationMinutes: integer('duration_minutes').notNull(),
  notes: text('notes'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export const quickTasks = sqliteTable('quick_tasks', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  type: text('type', { enum: ['deep', 'shallow'] }).notNull().default('shallow'),
  status: text('status', { enum: ['todo', 'done', 'deferred'] }).notNull().default('todo'),
  createdAt: text('created_at').notNull(),
});

export const shutdownEntries = sqliteTable('shutdown_entries', {
  id: text('id').primaryKey(),
  date: text('date').notNull().unique(),
  looseThoughts: text('loose_thoughts'),
  tomorrowPriority: text('tomorrow_priority'),
  completedAt: text('completed_at'),
});

export const shutdownTaskTriage = sqliteTable('shutdown_task_triage', {
  id: text('id').primaryKey(),
  shutdownEntryId: text('shutdown_entry_id').references(() => shutdownEntries.id).notNull(),
  taskName: text('task_name').notNull(),
  taskId: text('task_id'),
  action: text('action', { enum: ['done', 'deferred', 'noted'] }).notNull(),
  note: text('note'),
});

export type Initiative = typeof initiatives.$inferSelect;
export type NewInitiative = typeof initiatives.$inferInsert;
export type Project = typeof projects.$inferSelect;
export type NewProject = typeof projects.$inferInsert;
export type Task = typeof tasks.$inferSelect;
export type NewTask = typeof tasks.$inferInsert;
export type WeeklyPlan = typeof weeklyPlans.$inferSelect;
export type NewWeeklyPlan = typeof weeklyPlans.$inferInsert;
export type DailyPlan = typeof dailyPlans.$inferSelect;
export type NewDailyPlan = typeof dailyPlans.$inferInsert;
export type TimeBlock = typeof timeBlocks.$inferSelect;
export type NewTimeBlock = typeof timeBlocks.$inferInsert;
export type QuickTask = typeof quickTasks.$inferSelect;
export type NewQuickTask = typeof quickTasks.$inferInsert;
export type ShutdownEntry = typeof shutdownEntries.$inferSelect;
export type ShutdownTaskTriage = typeof shutdownTaskTriage.$inferSelect;
