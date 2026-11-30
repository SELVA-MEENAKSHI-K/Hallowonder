import { useAmbient } from '@/three/useAmbient';
import { WonderWorldStage } from './village/WonderWorldStage';
import { StatsSection } from './sections/StatsSection';
import { FeaturedSection } from './sections/FeaturedSection';
import { DoorwaysSection } from './sections/DoorwaysSection';
import { BadgesSection } from './sections/BadgesSection';

/**
 * WonderWorld (module 01), the gateway. A scroll-driven walk down a lantern-lit village road at sunset, with a landmark for each of the
 * seven other modules, followed by the explorer's adventure so far, the WonderMap, kindness for today, every doorway as a card, and badges.
 */
export default function Hub() {
  useAmbient('wonder');
  return (
    <div>
      <WonderWorldStage />
      <div className="mx-auto max-w-6xl space-y-12 px-4 pb-28 pt-8 md:pb-16">
        <StatsSection />
        <FeaturedSection />
        <DoorwaysSection />
        <BadgesSection />
      </div>
    </div>
  );
}
