import { loadSnapshot } from '@/lib/data';
import { isConfigured } from '@/lib/supabase/config';
import { WorkspaceProvider } from '@/components/workspace-provider';
import { Shell } from '@/components/shell';
export const dynamic = 'force-dynamic';
export default async function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  const initial = await loadSnapshot();
  return (
    <WorkspaceProvider initial={initial} demo={!isConfigured()}>
      <Shell>{children}</Shell>
    </WorkspaceProvider>
  );
}
