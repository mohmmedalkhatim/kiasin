import { Outlet, useLocation } from "react-router-dom";
import "./App.css";
import WindowControls from "./components/window_controller";
import Navbar from "./components/navbar";
import GlobalSearch from "./components/global-search";
import { Suspense, useEffect, useLayoutEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { listen } from "@tauri-apps/api/event";
import { lenis } from "./lib/lenis";
import { bumpRevision } from "./contexts/sheets";
import { retrieve } from "./contexts/dashboard/functions/retrieve";
import type { AppDispatch, RootState } from "./contexts/store";

function ScrollToTop() {
  const location = useLocation();

  useLayoutEffect(() => {
    lenis.scrollTo(0, { immediate: true, force: true });
    window.scrollTo(0, 0);
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
    document.querySelector<HTMLElement>(".app_container")?.scrollTo(0, 0);
  }, [location.key]);

  return null;
}

function SyncListener() {
  const dispatch = useDispatch<AppDispatch>();
  const activeDashboardId = useSelector((s: RootState) => s.dashboard.active.dashboard?.id);

  useEffect(() => {
    const unlisten = listen("sync:changes-applied", () => {
      dispatch(bumpRevision());
      if (activeDashboardId) {
        dispatch(retrieve(activeDashboardId));
      }
    });
    return () => { unlisten.then(u => u()) };
  }, [dispatch, activeDashboardId]);

  return null;
}

function App() {
  return (
    <main className="min-h-screen bg-dark-900">
      <WindowControls title="kiasin" />
      <SyncListener />
      <div className="app_container relative">
        <ScrollToTop />
        <Suspense
          fallback={
            <div className="flex h-screen items-center justify-center text-sm text-support-500">
              Loading…
            </div>
          }
        >
          <Outlet />
        </Suspense>
      </div>
      <Navbar />
      <GlobalSearch />
    </main>
  );
}

export default App;
