import { Suspense, lazy, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LandingPage } from './components/LandingPage';
import { PublicFooter } from './components/PublicFooter';
import { TopBar, type PublicRoute } from './components/TopBar';
import { auth, testConnection } from './lib/firebase';
import {
  ensureUserProfile,
  getPublicPlatformConfig,
  listUserOrganizations,
  loadOrganizationWorkspace,
  setActiveOrganization,
} from './lib/firestoreService';
import type { Organization, PlanId, PlatformPublicConfig } from './types/tambeos';
import { createPreviewWorkspaceBundle, type WorkspaceInitialData } from './utils/previewBundle';
import {
  ROUTE_PATHS,
  applyRouteSeo,
  normalizeRoutePath,
  resolveRouteFromLocation,
  type AppRoute,
} from './utils/seo';
import { persistThemePreference, readStoredTheme } from './utils/theme';

const AuthOnboarding = lazy(() =>
  import('./components/AuthOnboarding').then((m) => ({ default: m.AuthOnboarding })),
);
const IndustriesPage = lazy(() =>
  import('./components/IndustriesPage').then((m) => ({ default: m.IndustriesPage })),
);
const InnovationLabPage = lazy(() =>
  import('./components/InnovationLabPage').then((m) => ({ default: m.InnovationLabPage })),
);
const NotFoundPage = lazy(() =>
  import('./components/NotFoundPage').then((m) => ({ default: m.NotFoundPage })),
);
const PricingPage = lazy(() =>
  import('./components/PricingPage').then((m) => ({ default: m.PricingPage })),
);
const SupportCenterPage = lazy(() =>
  import('./components/SupportCenterPage').then((m) => ({ default: m.SupportCenterPage })),
);
const WorkspaceShell = lazy(() =>
  import('./components/WorkspaceShell').then((m) => ({ default: m.WorkspaceShell })),
);

function RouteSkeleton() {
  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-6" aria-busy="true" aria-label="Loading view">
      <div className="h-8 w-64 rounded-lg bg-slate-200/70 dark:bg-slate-800/70 os-skeleton" />
      <div className="glass-surface rounded-2xl p-6 h-56 os-skeleton" />
    </main>
  );
}

function WorkspaceLoadingSkeleton() {
  return (
    <div className="min-h-screen flex text-slate-900 dark:text-slate-100" aria-busy="true" aria-label="Loading TambeOS workspace">
      <aside className="hidden lg:flex w-64 glass-surface border-r border-slate-200/70 dark:border-slate-800/70 flex-col p-4 space-y-5">
        <div className="h-7 w-28 rounded-lg bg-slate-200/70 dark:bg-slate-800/70 os-skeleton" />
        <div className="h-14 w-full rounded-xl bg-slate-200/60 dark:bg-slate-800/60 os-skeleton" />
        <div className="space-y-2 pt-2">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div key={idx} className="h-9 w-full rounded-lg bg-slate-200/50 dark:bg-slate-800/50 os-skeleton" />
          ))}
        </div>
      </aside>
      <div className="flex-1 flex flex-col min-w-0">
        <div className="px-3 sm:px-6 pt-2.5 sm:pt-3">
          <header className="h-14 sm:h-16 glass-elevated rounded-2xl px-4 sm:px-6 flex items-center justify-between">
            <div className="h-5 w-48 rounded-md bg-slate-200/70 dark:bg-slate-800/70 os-skeleton" />
            <div className="flex items-center gap-3">
              <div className="h-8 w-52 rounded-lg bg-slate-200/60 dark:bg-slate-800/60 os-skeleton" />
              <div className="h-8 w-24 rounded-lg bg-slate-200/60 dark:bg-slate-800/60 os-skeleton" />
            </div>
          </header>
        </div>
        <div className="p-6 space-y-6">
          <div className="h-8 w-72 rounded-lg bg-slate-200/70 dark:bg-slate-800/70 os-skeleton" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className="glass-surface rounded-2xl p-5 h-28 os-skeleton" />
            ))}
          </div>
          <div className="glass-surface rounded-2xl p-6 h-56 os-skeleton" />
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() =>
    resolveRouteFromLocation(window.location.pathname, window.location.search),
  );

  const [darkMode, setDarkMode] = useState<boolean>(() => readStoredTheme() === 'dark');
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [activeOrg, setActiveOrg] = useState<Organization | null>(null);
  const [workspaceData, setWorkspaceData] = useState<WorkspaceInitialData | null>(null);
  const [previewIndustry, setPreviewIndustry] = useState<string>('salon-beauty');
  const [selectedPlanForAuth, setSelectedPlanForAuth] = useState<PlanId>('starter');
  const [isPreviewMode, setIsPreviewMode] = useState<boolean>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('autostart') === '1';
  });
  const [loadingWorkspace, setLoadingWorkspace] = useState(false);
  const [platformConfig, setPlatformConfig] = useState<PlatformPublicConfig | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    persistThemePreference(darkMode ? 'dark' : 'light');
  }, [darkMode]);

  useEffect(() => {
    const prefersReduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let rafId = 0;
    let nextX = 52;
    let nextY = 18;

    const flushGlow = () => {
      rafId = 0;
      document.documentElement.style.setProperty('--glow-x', `${nextX.toFixed(1)}%`);
      document.documentElement.style.setProperty('--glow-y', `${nextY.toFixed(1)}%`);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (window.innerWidth <= 0 || window.innerHeight <= 0) return;
      nextX = Math.max(8, Math.min(92, (e.clientX / window.innerWidth) * 100));
      nextY = Math.max(6, Math.min(90, (e.clientY / window.innerHeight) * 100));
      if (!rafId) {
        rafId = window.requestAnimationFrame(flushGlow);
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  useEffect(() => {
    testConnection();
    getPublicPlatformConfig()
      .then((cfg) => {
        if (cfg) setPlatformConfig(cfg);
      })
      .catch(() => {
        // Public config optional before admin publishes overrides
      });
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const isPreviewQuery = params.get('autostart') === '1';
    applyRouteSeo(route, { isPreviewQuery: isPreviewQuery || isPreviewMode });
  }, [route, isPreviewMode]);

  useEffect(() => {
    const normalized = normalizeRoutePath(window.location.pathname);
    if (window.location.pathname !== normalized && window.location.pathname !== '/') {
      window.history.replaceState({}, '', `${normalized}${window.location.search}${window.location.hash}`);
    }
    const onPopState = () => {
      const params = new URLSearchParams(window.location.search);
      const autostart = params.get('autostart') === '1';
      setIsPreviewMode(autostart);
      setRoute(resolveRouteFromLocation(window.location.pathname, window.location.search));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setAuthReady(true);
        return;
      }
      setLoadingWorkspace(true);
      try {
        const profile = await ensureUserProfile(user);
        const orgs = await listUserOrganizations(user.uid);
        setOrganizations(orgs);
        if (orgs.length > 0) {
          const chosen = orgs.find((o) => o.id === profile.activeOrgId) ?? orgs[0];
          const loaded = await loadOrganizationWorkspace(chosen.id);
          setActiveOrg(chosen);
          setWorkspaceData(loaded);
          setIsPreviewMode(false);
        }
      } catch (err) {
        console.error('Auth bootstrap error:', err instanceof Error ? err.message : 'Initialization issue');
      } finally {
        setLoadingWorkspace(false);
        setAuthReady(true);
      }
    });
    return unsub;
  }, []);

  const navigate = (next: PublicRoute) => {
    setRoute(next);
    window.history.pushState({}, '', ROUTE_PATHS[next]);
    const prefersReduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' });
  };

  const handleLaunchPreview = (industryId = 'salon-beauty') => {
    const bundle = createPreviewWorkspaceBundle(industryId);
    setPreviewIndustry(industryId);
    setActiveOrg(bundle.org);
    setOrganizations([bundle.org]);
    setWorkspaceData(bundle.data);
    setIsPreviewMode(true);
    navigate('workspace');
  };

  const handleSelectOrg = async (org: Organization) => {
    setActiveOrg(org);
    if (!isPreviewMode && firebaseUser) {
      setLoadingWorkspace(true);
      try {
        await setActiveOrganization(firebaseUser.uid, org.id);
        const loaded = await loadOrganizationWorkspace(org.id);
        setWorkspaceData(loaded);
      } finally {
        setLoadingWorkspace(false);
      }
    }
  };

  const handleWorkspaceCreated = async (org: Organization) => {
    setIsPreviewMode(false);
    setOrganizations((prev) => [org, ...prev.filter((o) => o.id !== org.id)]);
    setActiveOrg(org);
    setLoadingWorkspace(true);
    try {
      const loaded = await loadOrganizationWorkspace(org.id);
      setWorkspaceData(loaded);
      navigate('workspace');
    } finally {
      setLoadingWorkspace(false);
    }
  };

  // Ensure `?autostart=1` preview initializes immediately
  if (route === 'workspace' && isPreviewMode && (!activeOrg || !workspaceData)) {
    const bundle = createPreviewWorkspaceBundle(previewIndustry);
    return (
      <ErrorBoundary>
        <Suspense fallback={<WorkspaceLoadingSkeleton />}>
          <WorkspaceShell
            firebaseUser={firebaseUser}
            isPreviewMode={true}
            organizations={[bundle.org]}
            activeOrg={bundle.org}
            onSelectOrg={handleSelectOrg}
            onOrgUpdated={setActiveOrg}
            onOrgCreated={handleWorkspaceCreated}
            initialData={bundle.data}
            platformConfig={platformConfig}
            onPlatformConfigSaved={setPlatformConfig}
            darkMode={darkMode}
            onToggleDarkMode={() => setDarkMode((d) => !d)}
            onExitToAuth={() => navigate('auth')}
            onExitToLanding={() => navigate('landing')}
          />
        </Suspense>
      </ErrorBoundary>
    );
  }

  if (route === 'workspace') {
    if (!authReady || loadingWorkspace) {
      return <WorkspaceLoadingSkeleton />;
    }
    if (!firebaseUser && !isPreviewMode) {
      return (
        <ErrorBoundary>
          <div className="min-h-screen text-slate-900 dark:text-slate-100">
            <TopBar currentRoute="auth" onNavigate={navigate} isAuthenticated={false} />
            <div className="os-view-enter">
              <Suspense fallback={<RouteSkeleton />}>
                <AuthOnboarding
                  firebaseUser={null}
                  initialIndustryId={previewIndustry}
                  initialPlanId={selectedPlanForAuth}
                  onWorkspaceCreated={handleWorkspaceCreated}
                  onEnterPreview={handleLaunchPreview}
                  onBackHome={() => navigate('landing')}
                />
              </Suspense>
            </div>
          </div>
        </ErrorBoundary>
      );
    }
    if (!activeOrg || !workspaceData) {
      return (
        <ErrorBoundary>
          <div className="min-h-screen text-slate-900 dark:text-slate-100">
            <TopBar currentRoute="auth" onNavigate={navigate} isAuthenticated={Boolean(firebaseUser)} />
            <div className="os-view-enter">
              <Suspense fallback={<RouteSkeleton />}>
                <AuthOnboarding
                  firebaseUser={firebaseUser}
                  initialIndustryId={previewIndustry}
                  initialPlanId={selectedPlanForAuth}
                  onWorkspaceCreated={handleWorkspaceCreated}
                  onEnterPreview={handleLaunchPreview}
                  onBackHome={() => navigate('landing')}
                />
              </Suspense>
            </div>
          </div>
        </ErrorBoundary>
      );
    }

    return (
      <ErrorBoundary>
        <Suspense fallback={<WorkspaceLoadingSkeleton />}>
          <WorkspaceShell
            key={activeOrg.id}
            firebaseUser={firebaseUser}
            isPreviewMode={isPreviewMode}
            organizations={organizations}
            activeOrg={activeOrg}
            onSelectOrg={handleSelectOrg}
            onOrgUpdated={(updated) => {
              setActiveOrg(updated);
              setOrganizations((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
            }}
            onOrgCreated={handleWorkspaceCreated}
            initialData={workspaceData}
            platformConfig={platformConfig}
            onPlatformConfigSaved={setPlatformConfig}
            darkMode={darkMode}
            onToggleDarkMode={() => setDarkMode((d) => !d)}
            onExitToAuth={() => navigate('auth')}
            onExitToLanding={() => navigate('landing')}
          />
        </Suspense>
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col text-slate-900 dark:text-slate-100">
        <TopBar currentRoute={route} onNavigate={navigate} isAuthenticated={Boolean(firebaseUser && activeOrg)} />
        <div key={route} className="os-view-enter flex-1">
          {route === 'landing' && (
            <LandingPage
              onNavigate={navigate}
              onLaunchPreview={handleLaunchPreview}
              announcement={platformConfig?.announcement}
              darkMode={darkMode}
              onToggleDarkMode={() => setDarkMode((d) => !d)}
            />
          )}
          {route !== 'landing' && (
            <Suspense fallback={<RouteSkeleton />}>
              {route === 'pricing' && (
                <PricingPage
                  platformConfig={platformConfig}
                  onNavigate={navigate}
                  onSelectPlan={(planId) => {
                    setSelectedPlanForAuth(planId);
                    navigate('auth');
                  }}
                />
              )}
              {route === 'industries' && (
                <IndustriesPage
                  onLaunchBlueprint={(industryId) => handleLaunchPreview(industryId)}
                />
              )}
              {route === 'lab' && (
                <InnovationLabPage
                  onNavigate={navigate}
                  onLaunchPreview={handleLaunchPreview}
                />
              )}
              {route === 'support' && <SupportCenterPage onNavigate={navigate} />}
              {route === 'auth' && (
                <AuthOnboarding
                  firebaseUser={firebaseUser}
                  initialIndustryId={previewIndustry}
                  initialPlanId={selectedPlanForAuth}
                  onWorkspaceCreated={handleWorkspaceCreated}
                  onEnterPreview={handleLaunchPreview}
                  onBackHome={() => navigate('landing')}
                />
              )}
              {route === 'not-found' && <NotFoundPage onNavigate={navigate} />}
            </Suspense>
          )}
        </div>
        {route !== 'auth' && (
          <PublicFooter
            onNavigate={navigate}
            darkMode={darkMode}
            onToggleDarkMode={() => setDarkMode((d) => !d)}
          />
        )}
      </div>
    </ErrorBoundary>
  );
}
