import { ArrowRight, X } from 'lucide-react';
import { useAppStore } from '../../stores/useAppStore';

const TOUR_STEPS = [
  {
    title: '1. Drag & Orbit the 3D Body',
    body: 'Drag anywhere on the 3D canvas to rotate, pinch or scroll to zoom, and click any organ (heart, lungs, kidneys, brain) to inspect its linked vitals.',
  },
  {
    title: '2. Peel Anatomy Layers & X-Ray',
    body: 'Use the Layer sliders (Skin → Muscle → Skeleton → Organs → Vascular) or tap X-Ray Mode to look inside the human body.',
  },
  {
    title: '3. Switch Body Positions',
    body: 'Toggle Standing, Sitting (chair), and Lying/Prone (bed) to see animated anatomical posture transitions.',
  },
  {
    title: '4. Medicine Journey & Special Cases',
    body: 'Simulate how pills and injections travel through the body over time, or open Cases to explore the Kidney Stone & 5 clinical scenarios.',
  },
];

export function OnboardingTour() {
  const { tourStep, setTourStep } = useAppStore();

  if (tourStep < 0 || tourStep >= TOUR_STEPS.length) return null;

  const current = TOUR_STEPS[tourStep];
  const isLast = tourStep === TOUR_STEPS.length - 1;

  return (
    <div className="fixed bottom-20 right-4 z-40 w-[calc(100%-2rem)] max-w-sm sm:bottom-24 sm:right-6">
      <div className="glass-card rounded-3xl border border-[#1E88FF]/45 bg-[#081533]/95 p-4 shadow-2xl">
        <div className="flex items-start justify-between gap-2">
          <span className="rounded-full bg-[#1E88FF]/20 px-2.5 py-0.5 text-[10px] font-semibold text-sky-300">
            Quick Tour {tourStep + 1}/{TOUR_STEPS.length}
          </span>
          <button
            type="button"
            onClick={() => setTourStep(-1)}
            aria-label="Dismiss tour"
            className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <h3 className="mt-2 text-sm font-bold text-white">{current.title}</h3>
        <p className="mt-1 text-xs leading-relaxed text-slate-300">{current.body}</p>

        <div className="mt-3 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setTourStep(-1)}
            className="text-xs font-medium text-slate-400 hover:text-white"
          >
            Skip
          </button>
          <button
            type="button"
            onClick={() => setTourStep(isLast ? -1 : tourStep + 1)}
            className="carepal-gradient-btn flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold text-white"
          >
            {isLast ? 'Finish' : 'Next'}
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
