import { getActiveInitiatives, getProjects } from '@/actions/strategic';
import { StrategicClient } from '@/components/strategic/StrategicClient';

export const dynamic = 'force-dynamic';

export default async function StrategicPage() {
  const initiatives = await getActiveInitiatives();
  const allProjects = await getProjects();

  return (
    <StrategicClient
      initialInitiatives={initiatives}
      initialProjects={allProjects}
    />
  );
}
