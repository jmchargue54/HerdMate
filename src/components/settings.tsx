'use client';
import { useState } from 'react';
import { Download, RotateCcw, Database, ShieldCheck, Mail } from 'lucide-react';
import { useWorkspace } from './workspace-provider';
import { Button } from './ui/button';
import { Dialog } from './ui/dialog';
import { PageHeading } from './common';
export function Settings() {
  const { data, demo, reset } = useWorkspace();
  const [confirm, setConfirm] = useState(false);
  return (
    <>
      <PageHeading
        eyebrow="MAKE YOURSELF AT HOME"
        title="Workspace settings"
        description="Your farm, your records, and the way you work."
      />
      <div className="settings-grid">
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Farm & profile</h2>
              <p>The essentials for this workspace.</p>
            </div>
          </div>
          <div className="detail-list">
            {Object.entries({
              Name: data.display_name,
              Workspace: data.organization?.name || 'Exhibitor',
              Role: data.role,
              'Time zone': data.time_zone,
              Connection: demo ? 'Browser demo' : 'Supabase',
            }).map(([k, v]) => (
              <div key={k}>
                <span>{k}</span>
                <strong>{v}</strong>
              </div>
            ))}
          </div>
        </section>
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Data & recovery</h2>
              <p>Keep your own copy of your records.</p>
            </div>
            <Database size={20} />
          </div>
          <div className="settings-body">
            <p>
              Export the records currently loaded in your workspace. This export follows your
              account permissions and is limited to the loaded page of each collection.
            </p>
            <Button
              variant="outline"
              onClick={() => {
                const blob = new Blob(
                  [JSON.stringify({ ...data, exported_at: new Date().toISOString() }, null, 2)],
                  { type: 'application/json' },
                );
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = 'breed-show-pro-records.json';
                a.click();
                URL.revokeObjectURL(url);
              }}
            >
              <Download size={16} />
              Export loaded records
            </Button>
            {demo && (
              <Button variant="ghost" onClick={() => setConfirm(true)}>
                <RotateCcw size={15} />
                Reset demo data
              </Button>
            )}
            <p className="text-xs muted">
              Full database backups and photo exports are an operator responsibility. See README for
              recovery steps.
            </p>
          </div>
        </section>
        <section className="panel">
          <div className="panel-heading">
            <h2>Connect your own farm</h2>
          </div>
          <div className="settings-body">
            <ol>
              <li>Copy .env.example to .env.local.</li>
              <li>Add your Supabase URL and public anon key.</li>
              <li>Apply migrations and species seed data.</li>
              <li>Restart the app and create an account.</li>
            </ol>
            <p className="text-xs muted">
              Full local and hosted setup instructions are included in README.md. No service-role
              key is needed by the app.
            </p>
          </div>
        </section>
        <section className="panel">
          <div className="panel-heading">
            <h2>Built with clear boundaries</h2>
            <ShieldCheck size={20} />
          </div>
          <div className="settings-body">
            <p>
              Breeders manage official records. Exhibitors record growth and preparation for
              assigned animals. Private journal entries stay with their author.
            </p>
            <p className="flex gap-2">
              <Mail size={18} className="shrink-0" />
              Messaging is disabled during the adult pilot. Guardian visibility, moderation, and
              youth consent are pending product decisions.
            </p>
            <p className="text-xs muted">
              Loaded records: up to 1,000 animals and 1,000 records per animal collection; up to 200
              shows and tasks. Use operator exports for complete datasets.
            </p>
          </div>
        </section>
      </div>
      <Dialog
        open={confirm}
        onOpenChange={setConfirm}
        title="Reset the sample farm?"
        description="This removes browser demo changes, including uploaded demo photos, and restores fresh sample records."
      >
        <Button
          variant="destructive"
          onClick={() => {
            reset();
            setConfirm(false);
          }}
        >
          Reset demo
        </Button>
      </Dialog>
    </>
  );
}
