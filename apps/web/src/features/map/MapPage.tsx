import RetroButton from '../../components/RetroButton';
import RetroCard from '../../components/RetroCard';

export default function MapPage() {
  return (
    <section className="space-y-6">
      <RetroCard title="WORLD MAP" variant="accent">
        <div className="flex flex-wrap items-center gap-2">
          <span className="cq-badge cq-badge--route">/map</span>
          <span className="cq-badge cq-badge--open">GPS SYNC READY</span>
        </div>
        <h2 className="cq-pixel-title mt-4 text-sm text-cq-ink sm:text-base">
          Interactive Campus Map
        </h2>
        <p className="mt-2 text-sm text-cq-muted">
          Pin-drop navigation for IIIT Allahabad hostels, gates, ATMs, and Jhalwa spots.
        </p>
      </RetroCard>

      <RetroCard className="text-center">
        <div className="mx-auto max-w-md space-y-3 py-6">
          <span className="cq-badge cq-badge--xp">TILE LAYER STANDBY</span>
          <p className="cq-pixel-title text-xs text-cq-ink">Map Canvas Ready</p>
          <p className="text-sm text-cq-muted">
            Week 2 map pins, walking routes, and layer filters will mount inside this viewport.
          </p>
          <div className="flex flex-wrap justify-center gap-2 pt-1">
            <RetroButton variant="success" size="sm">
              Food Pins
            </RetroButton>
            <RetroButton variant="primary" size="sm">
              Hostels
            </RetroButton>
          </div>
        </div>
      </RetroCard>
    </section>
  );
}
