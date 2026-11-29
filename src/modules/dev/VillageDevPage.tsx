import { useMemo, useState } from 'react';
import { SceneFallback } from '@/three/SceneCanvas';
import { WorldStage } from '@/three/world/WorldStage';
import { VillageScene } from '@/modules/wonderworld/village/VillageScene';
import { villageChapters } from '@/modules/wonderworld/village/gatewayData';
import type { CamOverride } from '@/three/world/useRailCamera';

/** DEVELOPMENT ONLY. The new WonderWorld village on its own route, so it can be built and measured while the live `/world` hub keeps working. */
export default function VillageDevPage() {
  const chapters = useMemo(() => villageChapters('en'), []);
  const [override] = useState<CamOverride | null>(null);
  return (
    <WorldStage
      testId="village-stage"
      label="Development view of the WonderWorld village at sunset."
      chapters={chapters}
      trackSvh={[680, 560]}
      fallback={<SceneFallback emojis={['🏡']} text="The 3D village is resting on this device." from="#241a6b" to="#7c4dff" />}
      scene={(ctx) => <VillageScene ctx={ctx} override={override} />}
      hud={({ index, chapters: cs }) => (
        <div className="absolute left-2 top-2 sm:left-3 sm:top-3">
          <div className="glass-dark pointer-events-auto rounded-full px-3 py-1.5 text-xs">
            <span className="font-display font-bold uppercase tracking-wider text-gold">Dev village</span>
            <span aria-hidden="true"> · </span>
            <span className="font-bold" data-testid="village-chapter">{cs[index]?.label}</span>
          </div>
        </div>
      )}
    />
  );
}
