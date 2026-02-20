import { getShutdownEntry, getIncompleteTasks } from '@/actions/shutdown';
import { ShutdownClient } from '@/components/shutdown/ShutdownClient';

export const dynamic = 'force-dynamic';

export default async function ShutdownPage() {
  const today = new Date();
  const entry = await getShutdownEntry(today);
  const incompleteTasks = await getIncompleteTasks(today);

  return (
    <ShutdownClient
      initialEntry={entry}
      initialIncompleteTasks={incompleteTasks}
    />
  );
}
