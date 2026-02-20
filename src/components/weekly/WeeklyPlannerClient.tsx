'use client';

import { useState } from 'react';
import { format, startOfWeek, addDays } from 'date-fns';
import { createOrUpdateWeeklyPlan } from '@/actions/weekly';
import { formatDuration } from '@/lib/utils';
import { Flame, Clock, Calendar, Save } from 'lucide-react';
import type { WeeklyPlan } from '@/db/schema';

interface WeeklyPlannerClientProps {
  initialPlan: WeeklyPlan | null;
  stats: {
    plannedDeepHours: number;
    actualDeepMinutes: number;
    plannedShallowHours: number;
    actualShallowMinutes: number;
    shutdownStreak: number;
  };
}

export function WeeklyPlannerClient({
  initialPlan,
  stats,
}: WeeklyPlannerClientProps) {
  const [narrative, setNarrative] = useState(initialPlan?.narrative || '');
  const [deepWorkTarget, setDeepWorkTarget] = useState(initialPlan?.deepWorkTargetHours || 20);
  const [shallowBudget, setShallowBudget] = useState(initialPlan?.shallowWorkBudgetHours || 6);
  const [meetingHours, setMeetingHours] = useState(initialPlan?.meetingHours || 8);
  const [isSaving, setIsSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const weekStart = startOfWeek(new Date(), { weekStartsOn: 1 });
  const weekEnd = addDays(weekStart, 6);

  const totalAvailableHours = 5 * 8 - meetingHours;
  const recommendedDeep = Math.round(totalAvailableHours * 0.75);
  const recommendedShallow = Math.round(totalAvailableHours * 0.25);

  const handleSave = async () => {
    setIsSaving(true);
    await createOrUpdateWeeklyPlan(new Date(), {
      narrative,
      deepWorkTargetHours: deepWorkTarget,
      shallowWorkBudgetHours: shallowBudget,
      meetingHours,
      projectIds: [],
    });
    setIsSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  return (
    <div className="min-h-screen pb-24">
      <div className="max-w-4xl mx-auto p-6">
        {/* Header */}
        <header className="mb-6">
          <h1 className="text-3xl font-serif mb-1">Weekly Plan</h1>
          <p className="text-stone-500">
            {format(weekStart, 'MMMM d')} – {format(weekEnd, 'MMMM d, yyyy')}
          </p>
        </header>

        {/* Stats bar */}
        <div className="grid grid-cols-3 gap-4 mb-8">
          <div className="bg-white rounded-lg border border-stone-200 p-4">
            <div className="flex items-center gap-2 text-stone-400 text-sm mb-1">
              <Flame size={16} className="text-orange-500" />
              Shutdown streak
            </div>
            <div className="text-2xl font-mono">{stats.shutdownStreak}</div>
          </div>
          <div className="bg-white rounded-lg border border-stone-200 p-4">
            <div className="flex items-center gap-2 text-stone-400 text-sm mb-1">
              <Clock size={16} className="text-slate-500" />
              Deep work logged
            </div>
            <div className="text-2xl font-mono">
              {formatDuration(stats.actualDeepMinutes)}
            </div>
          </div>
          <div className="bg-white rounded-lg border border-stone-200 p-4">
            <div className="flex items-center gap-2 text-stone-400 text-sm mb-1">
              <Calendar size={16} />
              Shallow work logged
            </div>
            <div className="text-2xl font-mono">
              {formatDuration(stats.actualShallowMinutes)}
            </div>
          </div>
        </div>

        {/* Time budget calculator */}
        <section className="mb-8">
          <h2 className="text-sm font-medium text-stone-400 mb-4">
            TIME BUDGET
          </h2>
          <div className="bg-white rounded-lg border border-stone-200 p-6">
            <div className="grid grid-cols-4 gap-4 mb-4">
              <div>
                <label className="block text-sm text-stone-500 mb-1">
                  Meeting hours this week
                </label>
                <input
                  type="number"
                  value={meetingHours}
                  onChange={(e) => setMeetingHours(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-stone-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-stone-300"
                  min="0"
                  max="40"
                />
              </div>
              <div>
                <label className="block text-sm text-stone-500 mb-1">
                  Available hours
                </label>
                <div className="px-3 py-2 bg-stone-50 rounded-lg font-mono">
                  {totalAvailableHours}h
                </div>
              </div>
              <div>
                <label className="block text-sm text-stone-500 mb-1">
                  Deep work target
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={deepWorkTarget}
                    onChange={(e) => setDeepWorkTarget(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-stone-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-stone-300"
                    min="0"
                    max="40"
                  />
                  <span className="text-xs text-stone-400">
                    / {recommendedDeep}h
                  </span>
                </div>
              </div>
              <div>
                <label className="block text-sm text-stone-500 mb-1">
                  Shallow budget
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={shallowBudget}
                    onChange={(e) => setShallowBudget(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-stone-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-stone-300"
                    min="0"
                    max="20"
                  />
                  <span className="text-xs text-stone-400">
                    / {recommendedShallow}h
                  </span>
                </div>
              </div>
            </div>
            <p className="text-xs text-stone-400">
              Recommendation: 75% deep work, 25% shallow work based on {totalAvailableHours}h available
            </p>
          </div>
        </section>

        {/* Week at a glance */}
        <section className="mb-8">
          <h2 className="text-sm font-medium text-stone-400 mb-4">
            WEEK AT A GLANCE
          </h2>
          <div className="grid grid-cols-7 gap-2">
            {days.map((day) => (
              <div
                key={day.toISOString()}
                className="bg-white rounded-lg border border-stone-200 p-3 text-center"
              >
                <div className="text-xs text-stone-400 mb-1">
                  {format(day, 'EEE')}
                </div>
                <div className="text-lg font-serif">
                  {format(day, 'd')}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Narrative plan */}
        <section className="mb-8">
          <h2 className="text-sm font-medium text-stone-400 mb-4">
            WEEKLY PLAN (NARRATIVE)
          </h2>
          <p className="text-sm text-stone-500 mb-3">
            Write out your plan for the week in narrative form, like Cal Newport does.
            Match work to available time and think through each day.
          </p>
          <textarea
            value={narrative}
            onChange={(e) => setNarrative(e.target.value)}
            placeholder={`Monday
First thing in the morning, do X. Then...

Tuesday
Today is a research day: head in the office right away to dig into...

Wednesday
I have a training seminar to attend in the morning...

`}
            className="w-full h-96 p-4 bg-white border border-stone-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-stone-300 resize-none font-serif text-sm leading-relaxed"
          />
        </section>

        {/* Save button */}
        <div className="flex items-center gap-4">
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="flex items-center gap-2 px-6 py-3 bg-stone-800 text-white rounded-lg hover:bg-stone-700 transition disabled:opacity-50"
          >
            <Save size={18} />
            {isSaving ? 'Saving...' : saved ? 'Saved!' : 'Save Plan'}
          </button>
          {saved && (
            <span className="text-sm text-emerald-600">Plan saved</span>
          )}
        </div>
      </div>
    </div>
  );
}
