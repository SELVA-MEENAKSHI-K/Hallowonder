import { lazy, Suspense, useEffect } from 'react';
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { Loader } from '@/components/ui/Loader';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';
import { Toasts } from '@/components/ui/Toasts';
import { useApp } from '@/store/useApp';
import { useSettings } from '@/store/useSettings';

const Welcome = lazy(() => import('@/modules/wonderworld/Welcome'));
const Hello = lazy(() => import('@/modules/wonderworld/Hello'));
const Hub = lazy(() => import('@/modules/wonderworld/Hub'));
const HappyHaunts = lazy(() => import('@/modules/happyhaunts/HappyHaunts'));
const Families = lazy(() => import('@/modules/families/Families'));
const Dreamland = lazy(() => import('@/modules/dreamland/Dreamland'));
const FantasyPlace = lazy(() => import('@/modules/dreamland/FantasyPlace'));
const DestinationPage = lazy(() => import('@/modules/dreamland/DestinationPage'));
const Kindness = lazy(() => import('@/modules/kindness/Kindness'));
const Studio = lazy(() => import('@/modules/studio/Studio'));
const MemoryGarden = lazy(() => import('@/modules/memory/MemoryGarden'));
const WonderFest = lazy(() => import('@/modules/wonderfest/WonderFest'));
const Grownups = lazy(() => import('@/modules/wonderworld/Grownups'));
const NotFound = lazy(() => import('@/modules/wonderworld/NotFound'));

/**
 * The development harness for the world kit. It exists on the dev server and in a separate harness build
 * (VITE_HARNESS=1), and is removed from the production build because this condition is false there.
 */
const WorldKitHarness = import.meta.env.DEV || import.meta.env.VITE_HARNESS === '1' ? lazy(() => import('@/modules/dev/WorldKitHarness')) : null;
const RigLab = import.meta.env.DEV || import.meta.env.VITE_HARNESS === '1' ? lazy(() => import('@/modules/dev/RigLab')) : null;
const FestivalHarness = import.meta.env.DEV || import.meta.env.VITE_HARNESS === '1' ? lazy(() => import('@/modules/dev/FestivalHarness')) : null;

function RequireProfile() {
  const ready = useApp((s) => s.ready);
  const profile = useApp((s) => s.profile);
  const loc = useLocation();
  if (!ready) return <Loader fullscreen />;
  if (!profile) return <Navigate to="/hello" replace state={{ from: loc.pathname + loc.search }} />;
  return <Outlet />;
}

function GateLayout() {
  return (
    <>
      <ErrorBoundary>
        <Suspense fallback={<Loader />}>
          <Outlet />
        </Suspense>
      </ErrorBoundary>
      <Toasts />
    </>
  );
}

export default function App() {
  const init = useApp((s) => s.init);
  const locale = useSettings((s) => s.locale);
  const calm = useSettings((s) => s.calmMotion);
  useEffect(() => {
    void init();
  }, [init]);
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);
  useEffect(() => {
    document.documentElement.classList.toggle('calm', calm);
  }, [calm]);

  return (
    <Routes>
      <Route element={<GateLayout />}>
        <Route path="/" element={<Welcome />} />
        <Route path="/hello" element={<Hello />} />
      </Route>
      <Route element={<RequireProfile />}>
        <Route element={<AppLayout />}>
          <Route path="/world" element={<Hub />} />
          <Route path="/happyhaunts" element={<HappyHaunts />} />
          <Route path="/families" element={<Families />} />
          <Route path="/dreamland" element={<Dreamland />} />
          <Route path="/dreamland/place/:placeId" element={<FantasyPlace />} />
          <Route path="/dreamland/world/:destinationId" element={<DestinationPage />} />
          <Route path="/kindness" element={<Kindness />} />
          <Route path="/studio" element={<Studio />} />
          <Route path="/memory" element={<MemoryGarden />} />
          <Route path="/wonderfest" element={<WonderFest />} />
          <Route path="/grownups" element={<Grownups />} />
          {WorldKitHarness && <Route path="/dev/world-kit" element={<WorldKitHarness />} />}
          {RigLab && <Route path="/dev/rig" element={<RigLab />} />}
          {FestivalHarness && <Route path="/dev/festival" element={<FestivalHarness />} />}
          <Route path="*" element={<NotFound />} />
        </Route>
      </Route>
    </Routes>
  );
}
