import { CheckCircle2, Download, Play, XCircle } from 'lucide-react';
import { useRef, useState } from 'react';
import { BMI_IMPACT_DATA, buildBmiCategoryVisuals, classifyBmiBand } from '../utils/bmiImpact';
import { TREATMENT_SCRIPTS } from '../data/treatments';
import { AnatomyCanvas } from '../scene/AnatomyCanvas';
import { ZAnatomyBody } from '../scene/ZAnatomyBody';
import { TreatScene } from '../scenes/TreatScene';
import { useAppStore } from '../stores/useAppStore';
import { useExplorerStore, type BodyViewMode } from '../stores/useExplorerStore';
import { runCarePalSelfTest, type SelfTestReport } from '../utils/selfTestRunner';
import { buildZipBlob, type ZipEntryInput } from '../utils/zipBuilder';

async function waitFrames(n = 3): Promise<void> {
  for (let i = 0; i < n; i++) {
    await new Promise((r) => requestAnimationFrame(r));
  }
}

async function captureCanvasPng(container: HTMLElement | null): Promise<Uint8Array | null> {
  const canvas = container?.querySelector('canvas');
  if (!canvas) return null;
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) return null;
  return new Uint8Array(await blob.arrayBuffer());
}

async function measureSilhouetteWidths(container: HTMLElement | null): Promise<{
  bellyWidthPx: number;
  headWidthPx: number;
  feetWidthPx: number;
} | null> {
  const canvas = container?.querySelector('canvas');
  if (!canvas) return null;
  const off = document.createElement('canvas');
  off.width = canvas.width;
  off.height = canvas.height;
  const ctx = off.getContext('2d');
  if (!ctx) return null;
  ctx.drawImage(canvas, 0, 0);
  const { data, width, height } = ctx.getImageData(0, 0, off.width, off.height);

  const rowWidth = (yFracFromTop: number): number => {
    const y = Math.max(0, Math.min(height - 1, Math.round(height * yFracFromTop)));
    let minX = width;
    let maxX = -1;
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      // Background is dark #0b1018 (~11,16,24); body pixels are noticeably brighter
      if (data[i] + data[i + 1] + data[i + 2] > 90) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
      }
    }
    return maxX >= minX ? maxX - minX + 1 : 0;
  };

  return {
    headWidthPx: rowWidth(0.18),
    bellyWidthPx: rowWidth(0.45),
    feetWidthPx: rowWidth(0.86),
  };
}

export function QaHarnessPage() {
  const stageRef = useRef<HTMLDivElement>(null);
  const [running, setRunning] = useState(false);
  const [statusText, setStatusText] = useState('Ready to run full visual & mesh QA suite');
  const [mode, setMode] = useState<'body' | 'treat'>('body');
  const [qaNurseMode, setQaNurseMode] = useState<'external' | 'internal' | undefined>(undefined);
  const [treatIdx, setTreatIdx] = useState(0);
  const [treatProgress, setTreatProgress] = useState(0);
  const [selfReport, setSelfReport] = useState<SelfTestReport | null>(null);
  const [zipUrl, setZipUrl] = useState<string | null>(null);
  const [capturedCount, setCapturedCount] = useState(0);

  const { setViewMode } = useExplorerStore();
  const { setActiveInsightsCategory, updateVital, updateProfile } = useAppStore();

  const handleRunAll = async () => {
    setRunning(true);
    setZipUrl(null);
    const entries: ZipEntryInput[] = [];
    const consoleErrors: string[] = [];
    const origErr = console.error;
    console.error = (...args: unknown[]) => {
      consoleErrors.push(args.map(String).join(' '));
      origErr(...args);
    };

    try {
      setStatusText('Running GLB / Anchor / IK / 25-Treatment self-test...');
      const report = await runCarePalSelfTest();
      setSelfReport(report);

      // 1. Body 3D modes
      setMode('body');
      for (const vm of ['internal', 'muscles', 'skeleton'] as BodyViewMode[]) {
        setStatusText(`Capturing Body 3D (${vm})...`);
        setViewMode(vm);
        await waitFrames(4);
        const png = await captureCanvasPng(stageRef.current);
        if (png) {
          entries.push({ name: `body3d_${vm}.png`, data: png });
          setCapturedCount(entries.length);
        }
      }

      // 1b. Prompt v10 Weight Morph Sweep (55, 70, 90, 120, 164 kg at 170 cm)
      const weightMorphResults: Array<{
        weightKg: number;
        mode: 'external' | 'internal';
        bellyWidthPx: number;
        headWidthPx: number;
        feetWidthPx: number;
      }> = [];
      for (const wKg of [55, 70, 90, 120, 164]) {
        updateProfile({ heightCm: 170, weightKg: wKg, sex: 'male', age: 55 });
        for (const vm of ['external', 'internal'] as const) {
          setQaNurseMode(vm);
          setStatusText(`Capturing Weight Morph ${wKg}kg (${vm})...`);
          await waitFrames(8);
          const png = await captureCanvasPng(stageRef.current);
          if (png) {
            entries.push({ name: `body_${wKg}_${vm}.png`, data: png });
            setCapturedCount(entries.length);
          }
          const metrics = await measureSilhouetteWidths(stageRef.current);
          if (metrics) {
            weightMorphResults.push({ weightKg: wKg, mode: vm, ...metrics });
          }
        }
      }
      setQaNurseMode(undefined);

      // 1c. Prompt v11 BMI Impact 5-Category Clips (BMI 17, 22, 32, 41 at 0/50/100%)
      const bmiClipResults: Array<{
        bmi: number;
        category: string;
        progress: number;
        status: 'CAPTURED' | 'UNVERIFIED';
      }> = [];
      for (const bmiVal of [17, 22, 32, 41]) {
        const wKg = Number((bmiVal * 1.7 * 1.7).toFixed(1));
        updateProfile({ heightCm: 170, weightKg: wKg, sex: 'male', age: 45 });
        const cls = classifyBmiBand(bmiVal);
        const bandId = cls.band?.id ?? 'normal';
        for (const cat of BMI_IMPACT_DATA.categories) {
          for (const p of [0, 0.5, 1]) {
            const vis = buildBmiCategoryVisuals(cat, bandId, p);
            setQaNurseMode(vis.nurseMode === 'internal' ? 'internal' : 'external');
            setStatusText(`Capturing BMI ${bmiVal} ${cat.id} @ ${p * 100}%...`);
            await waitFrames(4);
            const png = await captureCanvasPng(stageRef.current);
            if (png) {
              entries.push({ name: `bmi_${bmiVal}_${cat.id}_${Math.round(p * 100)}.png`, data: png });
              setCapturedCount(entries.length);
              bmiClipResults.push({ bmi: bmiVal, category: cat.id, progress: p, status: 'CAPTURED' });
            } else {
              bmiClipResults.push({ bmi: bmiVal, category: cat.id, progress: p, status: 'UNVERIFIED' });
            }
          }
        }
      }
      setQaNurseMode(undefined);

      // 2. Insights extremes
      setActiveInsightsCategory('Heart');
      for (const [label, hr] of [['min', 42], ['normal', 72], ['max', 142]] as const) {
        setStatusText(`Capturing Insights Heart (${label})...`);
        updateVital('heartRate', hr);
        await waitFrames(4);
        const png = await captureCanvasPng(stageRef.current);
        if (png) {
          entries.push({ name: `insights_heart_${label}.png`, data: png });
          setCapturedCount(entries.length);
        }
      }
      setActiveInsightsCategory(null);

      // 3. Treatments at t = 0, 20, 40, 60, 80, 100%
      setMode('treat');
      const steps = [0, 0.2, 0.4, 0.6, 0.8, 1.0];
      for (let i = 0; i < TREATMENT_SCRIPTS.length; i++) {
        const script = TREATMENT_SCRIPTS[i];
        setTreatIdx(i);
        for (const p of steps) {
          setStatusText(`Capturing ${script.id} @ ${Math.round(p * 100)}%...`);
          setTreatProgress(p);
          await waitFrames(3);
          const png = await captureCanvasPng(stageRef.current);
          if (png) {
            entries.push({
              name: `treat_${script.id}_${Math.round(p * 100)}.png`,
              data: png,
            });
            setCapturedCount(entries.length);
          }
        }
      }

      const fullReport = {
        ...report,
        weightMorphResults,
        bmiClipResults,
        consoleErrors,
        capturedPngs: entries.map((e) => e.name),
      };
      entries.push({
        name: 'report.json',
        data: new TextEncoder().encode(JSON.stringify(fullReport, null, 2)),
      });

      const blob = buildZipBlob(entries);
      setZipUrl(URL.createObjectURL(blob));
      setStatusText(`Done! Captured ${entries.length - 1} PNGs + report.json`);
    } finally {
      console.error = origErr;
      setRunning(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#05080F] p-5 text-slate-100">
      <div className="mx-auto max-w-6xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-white">CarePal 3D — Visual QA Harness (/qa)</h1>
            <p className="text-xs text-slate-400">{statusText} • PNGs: {capturedCount}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleRunAll}
              disabled={running}
              className="carepal-gradient-btn flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white"
            >
              <Play className="h-3.5 w-3.5" />
              {running ? 'Running QA...' : 'Run all'}
            </button>
            {zipUrl && (
              <a
                href={zipUrl}
                download="carepal_qa_screenshots.zip"
                className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
              >
                <Download className="h-3.5 w-3.5" />
                Download ZIP
              </a>
            )}
          </div>
        </div>

        <div
          ref={stageRef}
          className="h-[440px] w-full overflow-hidden rounded-3xl border border-white/15 bg-[#0b1018]"
        >
          {mode === 'body' ? (
            <AnatomyCanvas applyProfileScale>
              <ZAnatomyBody nurseMode={qaNurseMode} />
            </AnatomyCanvas>
          ) : (
            <TreatScene
              treatment={TREATMENT_SCRIPTS[treatIdx]}
              progress={treatProgress}
              beforeAfterRatio={0}
              followCamera={false}
              reducedMotion={true}
              quality="med"
            />
          )}
        </div>

        {selfReport && (
          <div
            className={`flex items-center gap-3 rounded-2xl border p-3.5 text-xs ${
              selfReport.allPass
                ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                : 'border-rose-400/40 bg-rose-500/15 text-rose-200'
            }`}
          >
            {selfReport.allPass ? (
              <CheckCircle2 className="h-5 w-5 text-emerald-400" />
            ) : (
              <XCircle className="h-5 w-5 text-rose-400" />
            )}
            <span>
              {selfReport.allPass ? 'ALL PASS' : 'FAIL'} — Anchors: {selfReport.totalAnchors} • IK error:{' '}
              {(selfReport.armIkReachErrorMeters * 100).toFixed(2)} cm • Treatments:{' '}
              {selfReport.treatments.filter((t) => t.pass).length}/{selfReport.treatments.length}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
