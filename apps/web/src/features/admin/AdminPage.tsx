import RetroButton from '../../components/RetroButton';
import RetroCard from '../../components/RetroCard';

export default function AdminPage() {
  return (
    <section className="space-y-6">
      <RetroCard title="MOD CONSOLE" variant="accent">
        <div className="flex flex-wrap items-center gap-2">
          <span className="cq-badge cq-badge--route">/admin • MODERATOR</span>
          <span className="cq-badge cq-badge--open">QUEUE ACTIVE</span>
        </div>
        <h2 className="cq-pixel-title mt-4 text-sm text-cq-ink sm:text-base">Moderator Console</h2>
        <p className="mt-2 text-sm text-cq-muted">
          Review community location submissions, verify campus updates, and manage quests.
        </p>
      </RetroCard>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <RetroCard title="APPROVALS">
          <h3 className="cq-pixel-title text-[11px] text-cq-ink">Pending Spot Approvals</h3>
          <p className="mt-2 text-sm text-cq-muted">
            Moderation queue module mounts here for verifying new Jhalwa locations.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <RetroButton variant="success" size="sm">
              Approve
            </RetroButton>
            <RetroButton variant="error" size="sm">
              Reject
            </RetroButton>
          </div>
        </RetroCard>

        <RetroCard title="QUESTS">
          <h3 className="cq-pixel-title text-[11px] text-cq-ink">Quest Management</h3>
          <p className="mt-2 text-sm text-cq-muted">
            Create and schedule weekly campus challenges and XP multipliers.
          </p>
          <div className="mt-4">
            <RetroButton variant="warning" size="sm">
              New Quest
            </RetroButton>
          </div>
        </RetroCard>
      </div>
    </section>
  );
}
