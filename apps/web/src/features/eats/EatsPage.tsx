import RetroButton from '../../components/RetroButton';
import RetroCard from '../../components/RetroCard';

const EATS_SPOTS = [
  {
    name: 'Night Canteen',
    status: 'open' as const,
    statusLabel: 'OPEN NOW',
    xp: '+15 XP',
    tag: 'Open Late • On Campus • Kulhad chai, Maggi, and parathas until 3 AM.',
  },
  {
    name: 'Jhalwa Food Lane',
    status: 'open' as const,
    statusLabel: 'OPEN NOW',
    xp: '+20 XP',
    tag: 'Budget Picks • 5 min walk • Samosas, rolls, and student-rated snacks.',
  },
  {
    name: 'Academic Block Juice Cart',
    status: 'closed' as const,
    statusLabel: 'CLOSED',
    xp: '+10 XP',
    tag: 'Daytime Only • Reopens 9:00 AM near CC3 courtyard.',
  },
];

export default function EatsPage() {
  return (
    <section className="space-y-6">
      <RetroCard title="FOOD STALLS" variant="gold">
        <div className="flex flex-wrap items-center gap-2">
          <span className="cq-badge cq-badge--route">/eats</span>
          <span className="cq-badge cq-badge--open">2 STALLS OPEN</span>
          <span className="cq-badge cq-badge--closed">1 CLOSED</span>
        </div>
        <h2 className="cq-pixel-title mt-4 text-sm text-cq-ink sm:text-base">
          Campus &amp; Jhalwa Eats
        </h2>
        <p className="mt-2 text-sm text-cq-muted">
          Canteens, late-night maggi points, and budget-friendly spots rated by students.
        </p>
      </RetroCard>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {EATS_SPOTS.map((spot) => (
          <RetroCard key={spot.name} className="flex flex-col justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`cq-badge ${
                    spot.status === 'open' ? 'cq-badge--open' : 'cq-badge--closed'
                  }`}
                >
                  {spot.statusLabel}
                </span>
                <span className="cq-badge cq-badge--xp">{spot.xp}</span>
              </div>
              <h3 className="cq-pixel-title mt-3 text-[11px] text-cq-ink">{spot.name}</h3>
              <p className="mt-2 text-sm text-cq-muted">{spot.tag}</p>
            </div>
            <RetroButton
              variant={spot.status === 'open' ? 'success' : 'error'}
              size="sm"
              disabled={spot.status === 'closed'}
            >
              {spot.status === 'open' ? 'Check In' : 'Opens 9 AM'}
            </RetroButton>
          </RetroCard>
        ))}
      </div>
    </section>
  );
}
