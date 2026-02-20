import { getWeeklyPlan, getWeeklyStats } from '@/actions/weekly';
import { WeeklyPlannerClient } from '@/components/weekly/WeeklyPlannerClient';

export const dynamic = 'force-dynamic';

export default async function WeeklyPage() {
  const today = new Date();
  const plan = await getWeeklyPlan(today);
  const stats = await getWeeklyStats(today);

  return (
    <WeeklyPlannerClient
      initialPlan={plan}
      stats={stats}
    />
  );
}
