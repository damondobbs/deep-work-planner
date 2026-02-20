'use client';

import { useState, useCallback } from 'react';
import { format } from 'date-fns';
import { getDailyPlan, createDailyPlan } from '@/actions/daily';
import { createQuickTask, completeQuickTask, deleteQuickTask } from '@/actions/quick-tasks';
import { Timeline } from '@/components/daily/Timeline';
import { formatDuration, BLOCK_COLORS, BLOCK_TYPE_LABELS } from '@/lib/utils';
import { Plus, Check, X, ChevronLeft, ChevronRight, Flame, Clock } from 'lucide-react';
import type { DailyPlan, TimeBlock, QuickTask } from '@/db/schema';

interface DailyPlannerClientProps {
  initialPlan: DailyPlan | null;
  initialBlocks: TimeBlock[];
  initialQuickTasks: QuickTask[];
  stats: {
    plannedDeepHours: number;
    actualDeepMinutes: number;
    plannedShallowHours: number;
    actualShallowMinutes: number;
    shutdownStreak: number;
  };
}

export function DailyPlannerClient({
  initialPlan,
  initialBlocks,
  initialQuickTasks,
  stats,
}: DailyPlannerClientProps) {
  const [plan, setPlan] = useState<DailyPlan | null>(initialPlan);
  const [blocks, setBlocks] = useState<TimeBlock[]>(initialBlocks);
  const [quickTasks, setQuickTasks] = useState<QuickTask[]>(initialQuickTasks);
  const [newTaskName, setNewTaskName] = useState('');
  const [notes, setNotes] = useState(plan?.notes || '');
  const [currentDate, setCurrentDate] = useState(new Date());

  const refreshData = useCallback(async () => {
    const data = await getDailyPlan(currentDate);
    setPlan(data.plan);
    setBlocks(data.blocks);
  }, [currentDate]);

  const handleCreatePlan = async () => {
    const newPlan = await createDailyPlan(currentDate);
    setPlan(newPlan);
  };

  const handleAddQuickTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskName.trim()) return;

    const task = await createQuickTask(newTaskName.trim(), 'shallow');
    setQuickTasks([...quickTasks, task]);
    setNewTaskName('');
  };

  const handleCompleteQuickTask = async (id: string) => {
    await completeQuickTask(id);
    setQuickTasks(quickTasks.filter(t => t.id !== id));
  };

  const handleDeleteQuickTask = async (id: string) => {
    await deleteQuickTask(id);
    setQuickTasks(quickTasks.filter(t => t.id !== id));
  };

  const navigateDate = (direction: 'prev' | 'next') => {
    const newDate = new Date(currentDate);
    newDate.setDate(newDate.getDate() + (direction === 'next' ? 1 : -1));
    setCurrentDate(newDate);
  };

  const isToday = format(currentDate, 'yyyy-MM-dd') === format(new Date(), 'yyyy-MM-dd');

  const deepMinutes = blocks
    .filter(b => b.type === 'deep')
    .reduce((sum, b) => sum + b.durationMinutes, 0);
  const shallowMinutes = blocks
    .filter(b => b.type === 'shallow')
    .reduce((sum, b) => sum + b.durationMinutes, 0);
  const meetingMinutes = blocks
    .filter(b => b.type === 'meeting')
    .reduce((sum, b) => sum + b.durationMinutes, 0);

  if (!plan) {
    return (
      <div className="min-h-screen p-8">
        <div className="max-w-4xl mx-auto">
          <header className="mb-8">
            <h1 className="text-3xl font-serif">{format(currentDate, 'EEEE, MMMM d, yyyy')}</h1>
            <p className="text-stone-500 mt-1">No plan yet for this day</p>
          </header>
          
          <div className="flex gap-4 mb-6">
            <button
              onClick={() => navigateDate('prev')}
              className="p-2 rounded-lg border border-stone-200 hover:bg-stone-50"
            >
              <ChevronLeft size={20} />
            </button>
            <button
              onClick={() => setCurrentDate(new Date())}
              className="px-4 py-2 text-sm rounded-lg border border-stone-200 hover:bg-stone-50"
            >
              Today
            </button>
            <button
              onClick={() => navigateDate('next')}
              className="p-2 rounded-lg border border-stone-200 hover:bg-stone-50"
            >
              <ChevronRight size={20} />
            </button>
          </div>

          <button
            onClick={handleCreatePlan}
            className="px-6 py-3 bg-stone-800 text-white rounded-lg hover:bg-stone-700 transition"
          >
            Create Plan for {format(currentDate, 'MMMM d')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-24">
      <div className="max-w-6xl mx-auto p-6">
        {/* Header */}
        <header className="mb-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-4 mb-1">
                <button
                  onClick={() => navigateDate('prev')}
                  className="p-1.5 rounded hover:bg-stone-100"
                >
                  <ChevronLeft size={18} />
                </button>
                <h1 className="text-2xl font-serif">
                  {isToday ? 'Today' : format(currentDate, 'EEEE')}
                </h1>
                <button
                  onClick={() => navigateDate('next')}
                  className="p-1.5 rounded hover:bg-stone-100"
                >
                  <ChevronRight size={18} />
                </button>
              </div>
              <p className="text-stone-500 text-sm">
                {format(currentDate, 'MMMM d, yyyy')}
              </p>
            </div>

            {/* Stats */}
            <div className="flex gap-6">
              <div className="text-center">
                <div className="flex items-center gap-1.5 text-stone-600">
                  <Flame size={16} className="text-orange-500" />
                  <span className="font-mono text-lg">{stats.shutdownStreak}</span>
                </div>
                <p className="text-xs text-stone-400">day streak</p>
              </div>
              <div className="text-center">
                <div className="flex items-center gap-1.5 text-stone-600">
                  <Clock size={16} className="text-slate-500" />
                  <span className="font-mono text-lg">{formatDuration(deepMinutes)}</span>
                </div>
                <p className="text-xs text-stone-400">deep work</p>
              </div>
            </div>
          </div>
        </header>

        {/* Main content - two column layout like Newport's paper */}
        <div className="grid grid-cols-[1fr,320px] gap-6">
          {/* Left column - Timeline */}
          <div>
            <div className="bg-white rounded-lg border border-stone-200 p-4">
              <h2 className="text-sm font-medium text-stone-500 mb-4">Time Blocks</h2>
              <Timeline
                dailyPlanId={plan.id}
                blocks={blocks}
                onBlockUpdate={refreshData}
              />
            </div>

            {/* Quick shallow tasks */}
            <div className="mt-6 bg-amber-50 border border-amber-200 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-3">
                <span className="text-amber-600">📋</span>
                <h3 className="font-medium text-amber-800">Shallow Work Queue</h3>
                <span className="text-sm text-amber-600 ml-auto">
                  {quickTasks.length} tasks
                </span>
              </div>

              <form onSubmit={handleAddQuickTask} className="mb-3">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newTaskName}
                    onChange={(e) => setNewTaskName(e.target.value)}
                    placeholder="Add shallow task..."
                    className="flex-1 px-3 py-2 text-sm bg-white border border-amber-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-300"
                  />
                  <button
                    type="submit"
                    className="px-3 py-2 bg-amber-200 text-amber-800 rounded-lg hover:bg-amber-300 transition"
                  >
                    <Plus size={18} />
                  </button>
                </div>
              </form>

              <ul className="space-y-2">
                {quickTasks.map((task) => (
                  <li
                    key={task.id}
                    className="flex items-center gap-2 px-3 py-2 bg-white rounded border border-amber-100 group"
                  >
                    <button
                      onClick={() => handleCompleteQuickTask(task.id)}
                      className="p-1 rounded hover:bg-amber-100 text-amber-400 hover:text-amber-600"
                    >
                      <Check size={16} />
                    </button>
                    <span className="flex-1 text-sm text-stone-700">{task.name}</span>
                    <button
                      onClick={() => handleDeleteQuickTask(task.id)}
                      className="p-1 rounded hover:bg-stone-100 text-stone-300 hover:text-stone-500 opacity-0 group-hover:opacity-100 transition"
                    >
                      <X size={14} />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Right column - Notes */}
          <div className="bg-white rounded-lg border border-stone-200 p-4 h-fit sticky top-4">
            <h2 className="text-sm font-medium text-stone-500 mb-3">Notes</h2>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Capture thoughts, context, reminders..."
              className="w-full h-64 text-sm border-0 resize-none focus:outline-none bg-transparent"
            />

            {/* Time summary */}
            <div className="mt-4 pt-4 border-t border-stone-100">
              <h3 className="text-xs font-medium text-stone-400 mb-2">TIME BREAKDOWN</h3>
              <div className="space-y-2">
                {([
                  { type: 'deep' as const, minutes: deepMinutes },
                  { type: 'shallow' as const, minutes: shallowMinutes },
                  { type: 'meeting' as const, minutes: meetingMinutes },
                ]).map(({ type, minutes }) => (
                  <div key={type} className="flex items-center justify-between text-sm">
                    <span className={BLOCK_COLORS[type].text}>
                      {BLOCK_TYPE_LABELS[type]}
                    </span>
                    <span className="font-mono text-stone-600">{formatDuration(minutes)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
