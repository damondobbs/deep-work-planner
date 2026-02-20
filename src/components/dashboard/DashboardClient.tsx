'use client';

import { useState } from 'react';
import Link from 'next/link';
import { format } from 'date-fns';
import { formatDuration, formatTime12Hour, BLOCK_COLORS, BLOCK_TYPE_LABELS } from '@/lib/utils';
import { Flame, Clock, ArrowRight, CheckCircle2 } from 'lucide-react';
import type { DailyPlan, TimeBlock } from '@/db/schema';

interface DashboardClientProps {
  initialPlan: DailyPlan | null;
  initialBlocks: TimeBlock[];
  stats: {
    plannedDeepHours: number;
    actualDeepMinutes: number;
    plannedShallowHours: number;
    actualShallowMinutes: number;
    shutdownStreak: number;
  };
}

export function DashboardClient({
  initialPlan,
  initialBlocks,
  stats,
}: DashboardClientProps) {
  const [plan] = useState(initialPlan);
  const [blocks] = useState(initialBlocks);

  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  const currentBlock = blocks.find(
    (b) => b.startMinutes <= currentMinutes && b.startMinutes + b.durationMinutes > currentMinutes
  );

  const nextBlock = blocks.find(
    (b) => b.startMinutes > currentMinutes
  );

  const deepMinutes = blocks
    .filter((b) => b.type === 'deep')
    .reduce((sum, b) => sum + b.durationMinutes, 0);

  const shallowMinutes = blocks
    .filter((b) => b.type === 'shallow')
    .reduce((sum, b) => sum + b.durationMinutes, 0);

  const meetingMinutes = blocks
    .filter((b) => b.type === 'meeting')
    .reduce((sum, b) => sum + b.durationMinutes, 0);

  const isAfterWorkHours = currentMinutes > 19 * 60;

  return (
    <div className="min-h-screen pb-24">
      <div className="max-w-4xl mx-auto px-6 py-8">
        {/* Header */}
        <header className="mb-8">
          <h1 className="text-3xl font-serif mb-1">
            {format(now, 'EEEE')}
          </h1>
          <p className="text-stone-500">{format(now, 'MMMM d, yyyy')}</p>
        </header>

        {/* Stats bar */}
        <div className="flex gap-8 mb-8">
          <div className="flex items-center gap-2">
            <Flame size={20} className="text-orange-500" />
            <span className="font-mono text-xl">{stats.shutdownStreak}</span>
            <span className="text-stone-400 text-sm">day streak</span>
          </div>
          <div className="flex items-center gap-2">
            <Clock size={20} className="text-slate-500" />
            <span className="font-mono text-xl">{formatDuration(deepMinutes)}</span>
            <span className="text-stone-400 text-sm">deep work planned</span>
          </div>
        </div>

        {/* Main content */}
        {!plan ? (
          <div className="bg-white rounded-xl border border-stone-200 p-8 text-center">
            <h2 className="text-xl font-serif mb-2">No plan for today yet</h2>
            <p className="text-stone-500 mb-6">
              Start by creating a time-blocked schedule for your day.
            </p>
            <Link
              href="/daily"
              className="inline-flex items-center gap-2 px-6 py-3 bg-stone-800 text-white rounded-lg hover:bg-stone-700 transition"
            >
              Create Today&apos;s Plan
              <ArrowRight size={18} />
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Current block */}
            {currentBlock && (
              <div className="bg-white rounded-xl border border-stone-200 p-6">
                <div className="flex items-center gap-3 mb-3">
                  <div
                    className={`w-3 h-3 rounded-full ${
                      currentBlock.type === 'deep'
                        ? 'bg-slate-500'
                        : currentBlock.type === 'shallow'
                        ? 'bg-amber-500'
                        : currentBlock.type === 'meeting'
                        ? 'bg-gray-400'
                        : 'bg-emerald-500'
                    }`}
                  />
                  <span className="text-sm text-stone-500 font-mono">
                    {formatTime12Hour(currentBlock.startMinutes)} -{' '}
                    {formatTime12Hour(
                      currentBlock.startMinutes + currentBlock.durationMinutes
                    )}
                  </span>
                </div>
                <h2 className="text-2xl font-serif">{currentBlock.label}</h2>
              </div>
            )}

            {/* Next block */}
            {nextBlock && !currentBlock && (
              <div className="bg-stone-50 rounded-xl border border-stone-100 p-6">
                <div className="text-sm text-stone-400 mb-2">Coming up</div>
                <div className="flex items-center gap-3">
                  <div
                    className={`w-3 h-3 rounded-full ${
                      nextBlock.type === 'deep'
                        ? 'bg-slate-500'
                        : nextBlock.type === 'shallow'
                        ? 'bg-amber-500'
                        : nextBlock.type === 'meeting'
                        ? 'bg-gray-400'
                        : 'bg-emerald-500'
                    }`}
                  />
                  <span className="font-mono text-sm text-stone-500">
                    {formatTime12Hour(nextBlock.startMinutes)}
                  </span>
                  <span className="font-serif">{nextBlock.label}</span>
                </div>
              </div>
            )}

            {/* No current or next block */}
            {!currentBlock && !nextBlock && !isAfterWorkHours && (
              <div className="bg-stone-50 rounded-xl border border-stone-100 p-6 text-center">
                <p className="text-stone-500">
                  No blocks scheduled for the rest of today.
                </p>
                <Link
                  href="/daily"
                  className="inline-flex items-center gap-2 mt-4 text-sm text-stone-600 hover:text-stone-900"
                >
                  Edit today&apos;s plan
                  <ArrowRight size={16} />
                </Link>
              </div>
            )}

            {/* Shutdown prompt */}
            {isAfterWorkHours && !plan.shutdownCompleted && (
              <div className="bg-amber-50 rounded-xl border border-amber-200 p-6">
                <h3 className="text-lg font-serif text-amber-800 mb-2">
                  Time for shutdown?
                </h3>
                <p className="text-amber-700 text-sm mb-4">
                  Close your day with a quick review of what&apos;s incomplete.
                </p>
                <Link
                  href="/shutdown"
                  className="inline-flex items-center gap-2 px-4 py-2 bg-amber-200 text-amber-800 rounded-lg hover:bg-amber-300 transition"
                >
                  Start Shutdown Ritual
                  <ArrowRight size={16} />
                </Link>
              </div>
            )}

            {/* Shutdown completed */}
            {plan.shutdownCompleted && (
              <div className="bg-emerald-50 rounded-xl border border-emerald-200 p-6 flex items-center gap-4">
                <CheckCircle2 className="text-emerald-500" size={24} />
                <div>
                  <h3 className="font-medium text-emerald-800">Shutdown complete</h3>
                  <p className="text-emerald-600 text-sm">Your workday is closed. Rest well.</p>
                </div>
              </div>
            )}

            {/* Time breakdown */}
            <div className="bg-white rounded-xl border border-stone-200 p-6">
              <h3 className="text-sm font-medium text-stone-400 mb-4">
                TODAY&apos;S TIME BREAKDOWN
              </h3>
              <div className="grid grid-cols-3 gap-4">
                {([
                  { type: 'deep' as const, minutes: deepMinutes },
                  { type: 'shallow' as const, minutes: shallowMinutes },
                  { type: 'meeting' as const, minutes: meetingMinutes },
                ]).map(({ type, minutes }) => (
                  <div key={type} className="text-center">
                    <div
                      className={`text-2xl font-mono ${BLOCK_COLORS[type].text}`}
                    >
                      {formatDuration(minutes)}
                    </div>
                    <div className="text-xs text-stone-400 mt-1">
                      {BLOCK_TYPE_LABELS[type]}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Quick actions */}
            <div className="flex gap-4">
              <Link
                href="/daily"
                className="flex-1 py-3 text-center rounded-lg border border-stone-200 hover:bg-stone-50 transition text-sm"
              >
                Edit Today&apos;s Plan
              </Link>
              <Link
                href="/weekly"
                className="flex-1 py-3 text-center rounded-lg border border-stone-200 hover:bg-stone-50 transition text-sm"
              >
                Weekly Plan
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
