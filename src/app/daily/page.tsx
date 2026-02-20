import { getDailyPlan } from '@/actions/daily';
import { getQuickTasks } from '@/actions/quick-tasks';
import { getWeeklyStats } from '@/actions/weekly';
import { DailyPlannerClient } from '@/components/daily/DailyPlannerClient';

export const dynamic = 'force-dynamic';

export default async function DailyPage() {
  const today = new Date();
  const { plan, blocks } = await getDailyPlan(today);
  const quickTasks = await getQuickTasks();
  const stats = await getWeeklyStats(today);

  return (
    <DailyPlannerClient
      initialPlan={plan}
      initialBlocks={blocks}
      initialQuickTasks={quickTasks}
      stats={stats}
    />
  );
}
