import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import gsap from 'gsap';
import * as THREE from 'three';
import type { MotionValue } from 'framer-motion';
import { PORTAL, pathX, terrainHeight } from '@/lib/terrain';
import { homeMotion } from './motion';

const ease = (t: number) => t * t * (3 - 2 * t);
const lerp = THREE.MathUtils.lerp;

/** Camera pose along the rail that follows the path towards the portal. e: 0 (start) → 1 (at the portal). */
export function railPose(e: number, pos: THREE.Vector3, look: THREE.Vector3) {
  const z = lerp(17, -5.5, e);
  const px = pathX(z);
  const ground = terrainHeight(px, z);
  pos.set(px * 0.7, ground + lerp(4.6, 2.2, e), z);
  look.set(lerp(0, PORTAL.x, e), lerp(2.6, PORTAL.y, e), lerp(-14, PORTAL.z, e));
}

const INTRO_POS = new THREE.Vector3(-18, 17, 40);
const INTRO_LOOK = new THREE.Vector3(0, 1, -8);

interface Props {
  progress: MotionValue<number>;
  diving: boolean;
  onDiveDone: () => void;
  skipIntro: boolean;
}

/**
 * All camera work for the homepage, in one place:
 *  1. intro fly-in (GSAP tween of one number),
 *  2. scroll-linked walk down the path (damped, so it glides),
 *  3. mouse parallax + a slow idle drift (so touch screens feel alive too),
 *  4. the dive through the portal when "Enter" is pressed,
 *  5. an off-axis view offset so the scene sits to the right of the text on wide screens
 *     and above the text on tall screens (the camera never aims at the text).
 */
export function CameraRig({ progress, diving, onDiveDone, skipIntro }: Props) {
  const { camera, size } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  const s = useRef({ intro: skipIntro ? 1 : 0, dive: 0, sp: 0, px: 0, py: 0, tx: 0, ty: 0, view: '' });
  const v = useMemo(() => ({ pos: new THREE.Vector3(), look: new THREE.Vector3(), a: new THREE.Vector3(), b: new THREE.Vector3() }), []);
  const doneRef = useRef(onDiveDone);
  doneRef.current = onDiveDone;

  useEffect(() => {
    const on = (e: PointerEvent) => {
      s.current.tx = (e.clientX / window.innerWidth) * 2 - 1;
      s.current.ty = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener('pointermove', on, { passive: true });
    return () => window.removeEventListener('pointermove', on);
  }, []);

  useEffect(() => {
    if (skipIntro) return;
    const tw = gsap.to(s.current, { intro: 1, duration: 5.4, delay: 0.2, ease: 'power3.inOut' });
    return () => {
      tw.kill();
    };
  }, [skipIntro]);

  const dived = useRef(false);
  useEffect(() => {
    if (!diving || dived.current) return;
    dived.current = true;
    gsap.to(s.current, { dive: 1, duration: 2.1, ease: 'power2.inOut', onComplete: () => doneRef.current() });
  }, [diving]);

  useFrame(({ clock }, rawDt) => {
    const st = s.current;
    const dt = Math.min(rawDt, 0.05);
    const t = clock.elapsedTime;
    const m = homeMotion();
    const par = m >= 1 ? 1 : 0.35; // gentler parallax for calm-motion users, but never zero

    st.sp += (THREE.MathUtils.clamp(progress.get(), 0, 1) - st.sp) * (1 - Math.exp(-dt * 4.5));
    st.px += (st.tx - st.px) * (1 - Math.exp(-dt * 3));
    st.py += (st.ty - st.py) * (1 - Math.exp(-dt * 3));

    railPose(ease(st.sp), v.pos, v.look);

    if (st.intro < 1) {
      const arc = Math.sin(st.intro * Math.PI);
      v.a.copy(v.pos);
      v.pos.lerpVectors(INTRO_POS, v.a, st.intro);
      v.pos.x += arc * 7;
      v.pos.y += arc * 2.5;
      v.a.copy(v.look);
      v.look.lerpVectors(INTRO_LOOK, v.a, st.intro);
    }

    v.pos.x += st.px * 1.5 * par + Math.sin(t * 0.23) * 0.45 * m;
    v.pos.y += -st.py * 0.55 * par + Math.sin(t * 0.31) * 0.22 * m;
    v.look.x += st.px * 1.0 * par;
    v.look.y += -st.py * 0.35 * par;

    if (st.dive > 0) {
      v.a.set(PORTAL.x, PORTAL.y, PORTAL.z + 4.2);
      v.b.set(PORTAL.x, PORTAL.y, PORTAL.z);
      v.pos.lerp(v.a, st.dive);
      v.look.lerp(v.b, st.dive);
    }

    cam.position.copy(v.pos);
    cam.lookAt(v.look);
    cam.rotateZ(st.px * 0.012 * par);

    const aspect = size.width / size.height;
    const baseFov = aspect < 0.75 ? 66 : aspect < 1.15 ? 58 : 50;
    const fov = lerp(baseFov, 88, st.dive);
    if (Math.abs(cam.fov - fov) > 0.01) {
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }

    const key = `${size.width}x${size.height}`;
    if (st.view !== key) {
      st.view = key;
      const wide = aspect > 1.15;
      cam.setViewOffset(size.width, size.height, wide ? -size.width * 0.17 : 0, wide ? 0 : size.height * 0.09, size.width, size.height);
    }
  });

  return null;
}
