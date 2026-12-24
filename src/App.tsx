import { AnimatePresence, motion } from 'framer-motion';
import { Component, type ErrorInfo, lazy, type ReactNode, Suspense } from 'react';
import { BottomNav } from './components/layout/BottomNav';
import { SideNav } from './components/layout/SideNav';
import { TopDisclaimerBar } from './components/layout/TopDisclaimerBar';
import { DebugOverlay } from './components/ui/DebugOverlay';
import { OnboardingTour } from './components/ui/OnboardingTour';
import { VitalTrendModal } from './components/vitals/VitalTrendModal';
import { CarePal3DInsights } from './module/CarePal3DInsights';
import { CaloriesPage } from './pages/CaloriesPage';
import { InsightsPage } from './pages/InsightsPage';
import { ServicesPage } from './pages/ServicesPage';
import { SettingsPage } from './pages/SettingsPage';
import { useAppStore } from './stores/useAppStore';

// Lazy-load 3D pages so initial load stays fast
const OrgansPage = lazy(() =>
  import('./pages/OrgansPage').then((m) => ({ default: m.OrgansPage }))
);
const TreatPage = lazy(() =>
  import('./pages/TreatPage').then((m) => ({ default: m.TreatPage }))
);
const CasesPage = lazy(() =>
  import('./pages/CasesPage').then((m) => ({ default: m.CasesPage }))
);
const SelfTestPage = lazy(() =>
  import('./pages/SelfTestPage').then((m) => ({ default: m.SelfTestPage }))
);
const QaHarnessPage = lazy(() =>
  import('./pages/QaHarnessPage').then((m) => ({ default: m.QaHarnessPage }))
);
const NurseAssessmentPage = lazy(() =>
  import('./pages/NurseAssessmentPage').then((m) => ({ default: m.NurseAssessmentPage }))
);
const PatientRecordsPage = lazy(() =>
  import('./pages/PatientRecordsPage').then((m) => ({ default: m.PatientRecordsPage }))
);
const BmiImpactPanel = lazy(() =>
  import('./components/bmi/BmiImpactPanel').then((m) => ({ default: m.BmiImpactPanel }))
);
const AnatomyCanvas = lazy(() =>
  import('./scene/AnatomyCanvas').then((m) => ({ default: m.AnatomyCanvas }))
);
const ZAnatomyBody = lazy(() =>
  import('./scene/ZAnatomyBody').then((m) => ({ default: m.ZAnatomyBody }))
);

function SceneLoader() {
  return (
    <div className="mx-auto flex min-h-[55vh] max-w-4xl flex-col items-center justify-center px-4 text-center">
      <div className="h-10 w-10 animate-spin rounded-full border-2 border-[#1E88FF] border-t-transparent" />
      <p className="mt-3 text-xs font-medium text-slate-300">
        Loading 3D anatomy &amp; local Draco decoder...
      </p>
    </div>
  );
}

class PageErrorBoundary extends Component<
  { children: ReactNode; onResetHome: () => void },
  { hasError: boolean; message: string }
> {
  state = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[CarePal PageErrorBoundary] Uncaught page error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center px-4 text-center">
          <div className="rounded-3xl border border-amber-400/30 bg-[#081124] p-6 shadow-2xl">
            <h2 className="text-base font-bold text-white">Unable to render this view</h2>
            <p className="mt-2 text-xs text-slate-300">
              {this.state.message || 'An unexpected rendering error occurred.'}
            </p>
            <div className="mt-4 flex justify-center gap-2">
              <button
                type="button"
                onClick={() => this.setState({ hasError: false, message: '' })}
                className="rounded-xl bg-[#1E88FF] px-4 py-2 text-xs font-semibold text-white"
              >
                Retry
              </button>
              <button
                type="button"
                onClick={() => {
                  this.setState({ hasError: false, message: '' });
                  this.props.onResetHome();
                }}
                className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-slate-200"
              >
                Return to Patient Data
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export function App() {
  const { activeTab, setActiveTab, reducedMotion, theme, fontScale } = useAppStore();

  const isSelfTest =
    typeof window !== 'undefined' &&
    (window.location.pathname === '/selftest' ||
      new URLSearchParams(window.location.search).get('selftest') === '1');

  if (isSelfTest) {
    return (
      <Suspense fallback={<SceneLoader />}>
        <SelfTestPage />
      </Suspense>
    );
  }

  const isQa =
    typeof window !== 'undefined' &&
    (window.location.pathname === '/qa' ||
      new URLSearchParams(window.location.search).get('qa') === '1');

  if (isQa) {
    return (
      <Suspense fallback={<SceneLoader />}>
        <QaHarnessPage />
      </Suspense>
    );
  }

  // Embeddable /embed mode (no top nav, URL query params ?category=heart&theme=dark&transparent=1)
  const isEmbed =
    typeof window !== 'undefined' &&
    (window.location.pathname === '/embed' ||
      new URLSearchParams(window.location.search).get('embed') === '1');

  if (isEmbed) {
    const params = new URLSearchParams(window.location.search);
    const catParam = params.get('category');
    const themeParam = params.get('theme') as 'dark' | 'light' | null;
    const transparent = params.get('transparent') === '1';

    if (catParam?.toLowerCase() === 'bmi') {
      return (
        <Suspense fallback={<SceneLoader />}>
          <div className="min-h-screen bg-[#05080F] p-4 text-slate-100">
            <div className="mx-auto grid max-w-6xl gap-4 lg:grid-cols-12">
              <div className="h-[420px] overflow-hidden rounded-3xl border border-white/15 bg-[#0b1018] lg:col-span-5">
                <AnatomyCanvas>
                  <ZAnatomyBody nurseMode="external" />
                </AnatomyCanvas>
              </div>
              <div className="lg:col-span-7">
                <BmiImpactPanel heightCm={170} weightKg={75} ageYears={45} sex="male" />
              </div>
            </div>
          </div>
        </Suspense>
      );
    }

    return (
      <>
        <CarePal3DInsights
          initialCategory={
            catParam
              ? catParam.charAt(0).toUpperCase() + catParam.slice(1)
              : undefined
          }
          theme={themeParam || undefined}
          transparentBg={transparent}
        />
        <VitalTrendModal />
      </>
    );
  }

  const isClinicalCasesRoute =
    typeof window !== 'undefined' && window.location.pathname === '/clinical-cases';

  const effectiveTab = isClinicalCasesRoute ? 'cases' : activeTab;

  const renderPage = () => {
    switch (effectiveTab) {
      case 'home':
      case 'body3d':
      case 'nurse':
        return (
          <Suspense fallback={<SceneLoader />}>
            <NurseAssessmentPage />
          </Suspense>
        );
      case 'records':
        return (
          <Suspense fallback={<SceneLoader />}>
            <PatientRecordsPage />
          </Suspense>
        );
      case 'organs':
        return (
          <Suspense fallback={<SceneLoader />}>
            <OrgansPage />
          </Suspense>
        );
      case 'treat':
        return (
          <Suspense fallback={<SceneLoader />}>
            <TreatPage />
          </Suspense>
        );
      case 'cases':
        return (
          <Suspense fallback={<SceneLoader />}>
            <CasesPage />
          </Suspense>
        );
      case 'services':
        return <ServicesPage />;
      case 'calories':
        return <CaloriesPage />;
      case 'insights':
        return <InsightsPage />;
      case 'settings':
        return <SettingsPage />;
      default:
        return (
          <Suspense fallback={<SceneLoader />}>
            <NurseAssessmentPage />
          </Suspense>
        );
    }
  };

  return (
    <div
      className={`flex min-h-dvh overflow-x-clip ${
        theme === 'light'
          ? 'bg-slate-100 text-slate-900'
          : 'bg-[#05080F] text-slate-100'
      } ${reducedMotion ? 'reduced-motion' : ''} ${
        fontScale === 'large' ? 'text-[17px]' : ''
      }`}
    >
      <SideNav />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopDisclaimerBar />

        <main className="min-w-0 flex-1 pb-[calc(4.75rem+env(safe-area-inset-bottom,0px))] lg:pb-0">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={reducedMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reducedMotion ? undefined : { opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
            >
              <PageErrorBoundary key={activeTab} onResetHome={() => setActiveTab('nurse')}>
                {renderPage()}
              </PageErrorBoundary>
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <BottomNav />
      <VitalTrendModal />
      <OnboardingTour />
      <DebugOverlay />
    </div>
  );
}

export default App;
