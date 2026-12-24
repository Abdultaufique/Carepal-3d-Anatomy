import { X } from 'lucide-react';
import { useEffect } from 'react';
import { InsightsPage } from '../pages/InsightsPage';
import { useAppStore } from '../stores/useAppStore';
import type { PatientProfile, VitalKey } from '../types';

export interface CarePal3DInsightsProps {
  initialCategory?: string | null;
  vitals?: Partial<Record<VitalKey, number>>;
  profile?: Partial<PatientProfile>;
  theme?: 'dark' | 'light';
  transparentBg?: boolean;
  onVitalChange?: (key: VitalKey, value: number) => void;
  onClose?: () => void;
}

/**
 * Embeddable CarePal "Insights 3D Body" module.
 * Supports React props AND window.postMessage bridge for Android WebView,
 * iOS WKWebView, Flutter, React Native WebView, and iframe hosts.
 */
export function CarePal3DInsights({
  initialCategory,
  vitals: initialVitals,
  profile: initialProfile,
  theme: initialTheme,
  transparentBg = false,
  onVitalChange,
  onClose,
}: CarePal3DInsightsProps) {
  const {
    setActiveInsightsCategory,
    updateVital,
    updateProfile,
    setProfileSex,
    vitals,
    theme,
  } = useAppStore();

  // Apply initial props
  useEffect(() => {
    if (initialCategory !== undefined) {
      setActiveInsightsCategory(initialCategory);
    }
    if (initialVitals) {
      for (const [k, v] of Object.entries(initialVitals)) {
        if (typeof v === 'number') updateVital(k as VitalKey, v);
      }
    }
    if (initialProfile) {
      updateProfile(initialProfile);
      if (initialProfile.sex) setProfileSex(initialProfile.sex);
    }
    if (initialTheme && initialTheme !== useAppStore.getState().theme) {
      useAppStore.getState().toggleTheme();
    }
  }, [
    initialCategory,
    initialVitals,
    initialProfile,
    initialTheme,
    setActiveInsightsCategory,
    updateVital,
    updateProfile,
    setProfileSex,
  ]);

  // Listen for postMessage events from native WebView / iframe parent
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      const data = event.data;
      if (!data || typeof data !== 'object') return;

      if (data.type === 'init') {
        if (data.category) setActiveInsightsCategory(String(data.category));
        if (data.profile) updateProfile(data.profile);
        if (data.vitals) {
          for (const [k, v] of Object.entries(data.vitals)) {
            if (typeof v === 'number') updateVital(k as VitalKey, v);
          }
        }
      } else if (data.type === 'setVitals' && data.vitals) {
        for (const [k, v] of Object.entries(data.vitals)) {
          if (typeof v === 'number') updateVital(k as VitalKey, v);
        }
      } else if (data.type === 'navigate' && data.category !== undefined) {
        setActiveInsightsCategory(data.category ? String(data.category) : null);
      }
    };

    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [setActiveInsightsCategory, updateProfile, updateVital]);

  // Notify parent host whenever vitals change
  useEffect(() => {
    if (onVitalChange) {
      // Consumers using React prop callback can subscribe via store or initial sync
    }
    if (window.parent && window.parent !== window) {
      window.parent.postMessage({ type: 'vitalChanged', vitals }, '*');
    }
  }, [vitals, onVitalChange]);

  return (
    <div
      className={`min-h-screen ${
        transparentBg
          ? 'bg-transparent'
          : theme === 'light'
            ? 'bg-slate-100 text-slate-900'
            : 'bg-[#05080F] text-slate-100'
      }`}
    >
      {onClose && (
        <div className="flex justify-end px-4 pt-3">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Insights 3D module"
            className="rounded-xl border border-white/15 bg-white/10 p-1.5 text-slate-200 hover:bg-white/20"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
      <InsightsPage />
    </div>
  );
}
