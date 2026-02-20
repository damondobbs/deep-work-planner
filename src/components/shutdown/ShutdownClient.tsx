'use client';

import { useState } from 'react';
import { format } from 'date-fns';
import { useRouter } from 'next/navigation';
import { completeShutdown } from '@/actions/shutdown';
import { Check, ArrowRight, CheckCircle2, SkipForward } from 'lucide-react';
import type { ShutdownEntry } from '@/db/schema';

interface ShutdownClientProps {
  initialEntry: ShutdownEntry | null;
  initialIncompleteTasks: { name: string; id: string | null; type: 'block' | 'quick' }[];
}

export function ShutdownClient({
  initialEntry,
  initialIncompleteTasks,
}: ShutdownClientProps) {
  const router = useRouter();
  const [looseThoughts, setLooseThoughts] = useState(initialEntry?.looseThoughts || '');
  const [tomorrowPriority, setTomorrowPriority] = useState(initialEntry?.tomorrowPriority || '');
  const [tasks, setTasks] = useState(initialIncompleteTasks.map((t) => ({
    ...t,
    action: 'deferred' as 'done' | 'deferred' | 'noted',
    note: '',
  })));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isComplete, setIsComplete] = useState(!!initialEntry?.completedAt);

  const handleTaskAction = (index: number, action: 'done' | 'deferred' | 'noted') => {
    const newTasks = [...tasks];
    newTasks[index] = { ...newTasks[index], action };
    setTasks(newTasks);
  };

  const handleTaskNote = (index: number, note: string) => {
    const newTasks = [...tasks];
    newTasks[index] = { ...newTasks[index], note };
    setTasks(newTasks);
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    
    await completeShutdown(new Date(), {
      looseThoughts,
      tomorrowPriority,
      triagedTasks: tasks.map((t) => ({
        taskName: t.name,
        taskId: t.id,
        action: t.action,
        note: t.note || undefined,
      })),
    });

    setIsComplete(true);
    setIsSubmitting(false);
  };

  const handleSkip = async () => {
    setIsSubmitting(true);
    await completeShutdown(new Date(), {
      looseThoughts: '',
      tomorrowPriority: '',
      triagedTasks: [],
    });
    setIsComplete(true);
    setIsSubmitting(false);
  };

  if (isComplete) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 pb-24">
        <div className="max-w-md w-full text-center">
          <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle2 className="w-10 h-10 text-emerald-600" />
          </div>
          <h1 className="text-3xl font-serif mb-3">Shutdown Complete</h1>
          <p className="text-stone-500 mb-8">
            Your workday is closed. Your mind is free to rest.
          </p>
          <button
            onClick={() => router.push('/')}
            className="px-6 py-3 bg-stone-800 text-white rounded-lg hover:bg-stone-700 transition"
          >
            Return Home
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-24">
      <div className="max-w-2xl mx-auto p-6">
        <header className="mb-8 text-center">
          <h1 className="text-3xl font-serif mb-2">Shutdown Ritual</h1>
          <p className="text-stone-500">{format(new Date(), 'EEEE, MMMM d')}</p>
        </header>

        {/* Incomplete tasks */}
        {tasks.length > 0 && (
          <section className="mb-8">
            <h2 className="text-sm font-medium text-stone-400 mb-4">
              INCOMPLETE TASKS
            </h2>
            <div className="space-y-2">
              {tasks.map((task, index) => (
                <div
                  key={index}
                  className="bg-white rounded-lg border border-stone-200 p-4"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-medium">{task.name}</span>
                    <div className="flex gap-1">
                      <button
                        onClick={() => handleTaskAction(index, 'done')}
                        className={`p-2 rounded-lg transition ${
                          task.action === 'done'
                            ? 'bg-emerald-100 text-emerald-600'
                            : 'hover:bg-stone-100 text-stone-400'
                        }`}
                        title="Mark done"
                      >
                        <Check size={18} />
                      </button>
                      <button
                        onClick={() => handleTaskAction(index, 'deferred')}
                        className={`p-2 rounded-lg transition ${
                          task.action === 'deferred'
                            ? 'bg-amber-100 text-amber-600'
                            : 'hover:bg-stone-100 text-stone-400'
                        }`}
                        title="Defer to tomorrow"
                      >
                        <ArrowRight size={18} />
                      </button>
                      <button
                        onClick={() => handleTaskAction(index, 'noted')}
                        className={`p-2 rounded-lg transition ${
                          task.action === 'noted'
                            ? 'bg-blue-100 text-blue-600'
                            : 'hover:bg-stone-100 text-stone-400'
                        }`}
                        title="Add note"
                      >
                        📝
                      </button>
                    </div>
                  </div>
                  {task.action === 'noted' && (
                    <input
                      type="text"
                      value={task.note}
                      onChange={(e) => handleTaskNote(index, e.target.value)}
                      placeholder="Add a note..."
                      className="w-full px-3 py-2 text-sm border border-stone-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-stone-300"
                    />
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Loose thoughts */}
        <section className="mb-8">
          <h2 className="text-sm font-medium text-stone-400 mb-4">
            LOOSE THOUGHTS
          </h2>
          <textarea
            value={looseThoughts}
            onChange={(e) => setLooseThoughts(e.target.value)}
            placeholder="Anything on your mind? Capture it here..."
            className="w-full h-32 p-4 bg-white border border-stone-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-stone-300 resize-none"
          />
        </section>

        {/* Tomorrow's priority */}
        <section className="mb-8">
          <h2 className="text-sm font-medium text-stone-400 mb-4">
            TOMORROW&apos;S #1 PRIORITY
          </h2>
          <input
            type="text"
            value={tomorrowPriority}
            onChange={(e) => setTomorrowPriority(e.target.value)}
            placeholder="What&apos;s the most important thing to tackle tomorrow?"
            className="w-full px-4 py-3 bg-white border border-stone-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-stone-300"
          />
        </section>

        {/* Actions */}
        <div className="flex gap-4">
          <button
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="flex-1 py-4 bg-stone-800 text-white rounded-lg hover:bg-stone-700 transition font-medium disabled:opacity-50"
          >
            {isSubmitting ? 'Completing...' : 'Complete Shutdown'}
          </button>
          <button
            onClick={handleSkip}
            disabled={isSubmitting}
            className="px-4 py-4 text-stone-400 hover:text-stone-600 transition"
            title="Skip ritual"
          >
            <SkipForward size={24} />
          </button>
        </div>
      </div>
    </div>
  );
}
