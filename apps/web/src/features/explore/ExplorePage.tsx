import type { TabId } from '../../components/Navbar';
import RetroButton from '../../components/RetroButton';
import RetroCard from '../../components/RetroCard';

interface ExplorePageProps {
  onNavigate?: (path: `/${TabId}`) => void;
}

const QUEST_MODULES = [
  {
    title: 'Campus Landmarks',
    status: 'open' as const,
    statusLabel: 'OPEN',
    xp: '+40 XP',
    desc: 'Unlock CC3, Library, SAC, and academic blocks across the Jhalwa campus.',
  },
  {
    title: 'Active Quests',
    status: 'open' as const,
    statusLabel: 'LIVE',
    xp: '+75 XP',
    desc: 'Weekly scavenger challenges built for freshers and seniors alike.',
  },
  {
    title: 'Student Tips',
    status: 'open' as const,
    statusLabel: 'VERIFIED',
    xp: '+25 XP',
    desc: 'Shortcut routes, Wi-Fi zones, and hostel essentials contributed by students.',
  },
];

export default function ExplorePage({ onNavigate }: ExplorePageProps) {
  return (
    <section className="space-y-6">
      <RetroCard title="QUEST LOG" variant="accent">
        <div className="flex flex-wrap items-center gap-2">
          <span className="cq-badge cq-badge--route">/explore</span>
          <span className="cq-badge cq-badge--open">SEASON 1 OPEN</span>
          <span className="cq-badge cq-badge--xp">140 XP READY</span>
        </div>
        <h2 className="cq-pixel-title mt-4 text-sm text-cq-ink sm:text-base">
          Explore Jhalwa &amp; IIITA
        </h2>
        <p className="mt-2 max-w-2xl text-sm text-cq-muted">
          Discover campus quests, hidden study corners, and verified local guides in 8-bit retro
          style.
        </p>
        <div className="mt-4 flex flex-wrap gap-2.5">
          <RetroButton variant="primary" size="sm" onClick={() => onNavigate?.('/map')}>
            Open Map
          </RetroButton>
          <RetroButton variant="warning" size="sm" onClick={() => onNavigate?.('/eats')}>
            Find Eats
          </RetroButton>
        </div>
      </RetroCard>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {QUEST_MODULES.map((card) => (
          <RetroCard key={card.title} className="flex flex-col justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="cq-badge cq-badge--open">{card.statusLabel}</span>
                <span className="cq-badge cq-badge--xp">{card.xp}</span>
              </div>
              <h3 className="cq-pixel-title mt-3 text-[11px] text-cq-ink">{card.title}</h3>
              <p className="mt-2 text-sm text-cq-muted">{card.desc}</p>
            </div>
          </RetroCard>
        ))}
      </div>
    </section>
  );
}
