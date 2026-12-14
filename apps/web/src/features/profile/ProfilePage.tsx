import type { ThemeMode, UserRole } from '../../components/Navbar';
import RetroButton from '../../components/RetroButton';
import RetroCard from '../../components/RetroCard';

interface ProfilePageProps {
  role: UserRole;
  theme?: ThemeMode;
  onToggleTheme?: () => void;
}

export default function ProfilePage({ role, theme = 'day', onToggleTheme }: ProfilePageProps) {
  return (
    <section className="space-y-6">
      <RetroCard title="PLAYER CARD" variant="gold">
        <div className="flex flex-wrap items-center gap-2">
          <span className="cq-badge cq-badge--route">/profile</span>
          <span className="cq-badge cq-badge--xp">LVL 3 • 320 XP</span>
        </div>
        <h2 className="cq-pixel-title mt-4 text-sm text-cq-ink sm:text-base">Explorer Profile</h2>
        <p className="mt-2 text-sm text-cq-muted">
          Track earned XP, discovered campus pins, and saved food spots.
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-2 border-2 border-cq-border bg-cq-surface-subtle px-3 py-1.5 text-xs font-semibold text-cq-ink">
            <span>Active Role:</span>
            <span className="capitalize text-cq-accent">{role}</span>
          </div>

          {onToggleTheme ? (
            <RetroButton variant="primary" size="sm" onClick={onToggleTheme}>
              Palette: {theme === 'day' ? 'Day' : 'Night'}
            </RetroButton>
          ) : null}
        </div>
      </RetroCard>
    </section>
  );
}
