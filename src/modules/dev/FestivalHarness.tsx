import { useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { festivalAudio } from '@/services/audio/festivalEngine';
import { useFestivalStore } from '@/modules/happyhaunts/festival/store';
import type { AreaId } from '@/modules/happyhaunts/festival/layout';
import { FestivalCameraDirector } from '@/modules/happyhaunts/festival/FestivalCameraDirector';
import { MusicGarden } from '@/modules/happyhaunts/festival/areas/MusicGarden';
import { DanceParty } from '@/modules/happyhaunts/festival/areas/DanceParty';
import { SingingShow } from '@/modules/happyhaunts/festival/areas/SingingShow';
import { ArrivalPlaza } from '@/modules/happyhaunts/festival/areas/ArrivalPlaza';
import { GrandFinale } from '@/modules/happyhaunts/festival/areas/GrandFinale';
import { LyricsPanel } from '@/modules/happyhaunts/festival/HUD/LyricsPanel';
import { Fireworks, Notes } from '@/modules/happyhaunts/festival/world/Effects';
import { FestivalWorld } from '@/modules/happyhaunts/festival/world/World';
import { PerfProbe } from '@/three/world/PerfProbe';
import { useQuality } from '@/three/SceneCanvas';

/**
 * DEVELOPMENT ONLY. A harness for looking at each festival area in isolation while it's being built,
 * before the real swap (T12) wires everything into the live /happyhaunts route. Not part of the
 * production build — registered the same way RigLab/WorldKitHarness are (DEV or VITE_HARNESS=1 only).
 */
export default function FestivalHarness() {
  const params = new URLSearchParams(window.location.search);
  const areaParam = params.get('area') ?? 'garden';
  const area: AreaId = (['festival', 'dance', 'singing', 'garden', 'finale'] as const).includes(areaParam as AreaId) ? (areaParam as AreaId) : 'garden';
  const [started, setStarted] = useState(false);
  const q = useQuality();
  const low = q.quality === 'low';
  const go = useFestivalStore((s) => s.go);
  const toggleMute = useFestivalStore((s) => s.toggleMute);
  const muted = useFestivalStore((s) => s.muted);

  const start = () => {
    festivalAudio.init();
    go(area);
    setStarted(true);
  };

  return (
    <div style={{ width: '100vw', height: '100vh', background: '#0b0826', position: 'relative' }} data-testid="festival-harness" data-area={area}>
      {!started && (
        <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', zIndex: 10 }}>
          <button onClick={start} style={{ padding: '12px 24px', fontSize: 18 }}>
            Start ({area})
          </button>
        </div>
      )}
      <button onClick={toggleMute} style={{ position: 'absolute', top: 12, right: 12, zIndex: 10 }}>
        {muted ? 'Unmute' : 'Mute'}
      </button>
      {started && (
        <Canvas camera={{ position: [0, 10, 24], fov: 48 }} gl={{ antialias: true }}>
          <color attach="background" args={['#0b0826']} />
          <fog attach="fog" args={['#1f0f47', 55, 175]} />
          <hemisphereLight args={['#a6a0ff', '#3a1650', 1.15]} />
          <directionalLight position={[16, 30, 18]} intensity={1.4} />
          <PerfProbe />
          <FestivalCameraDirector reduced={false} paused={false} />
          <FestivalWorld low={low} />
          <MusicGarden active={area === 'garden'} />
          <DanceParty active={area === 'dance'} low={low} />
          <SingingShow active={area === 'singing'} />
          <ArrivalPlaza active={area === 'festival'} />
          {area === 'finale' && <GrandFinale />}
          <Fireworks />
          <Notes />
        </Canvas>
      )}
      {started && area === 'singing' && (
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 24, zIndex: 5 }}>
          <LyricsPanel active />
        </div>
      )}
    </div>
  );
}
