import { WonderWorldStage } from '@/modules/wonderworld/village/WonderWorldStage';

/**
 * DEVELOPMENT ONLY. The new WonderWorld journey on its own route, so it can be built and tested while the live `/world` hub keeps working.
 * It is removed from the production build by the same condition as the world kit harness.
 */
export default function VillageDevPage() {
  return <WonderWorldStage />;
}
