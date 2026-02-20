import { getDailyPlan } from '@/actions/daily';
import { getWeeklyStats } from '@/actions/weekly';
import { DashboardClient } from '@/components/dashboard/DashboardClient';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const today = new Date();
  const { plan, blocks } = await getDailyPlan(today);
  const stats = await getWeeklyStats(today);

  return (
    <DashboardClient
      initialPlan={plan}
      initialBlocks={blocks}
      stats={stats}
    />
  );
}
