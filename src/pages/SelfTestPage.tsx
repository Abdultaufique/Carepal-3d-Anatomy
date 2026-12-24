import { CheckCircle2, Copy, RefreshCw, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { runCarePalSelfTest, type SelfTestReport } from '../utils/selfTestRunner';

export function SelfTestPage() {
  const [report, setReport] = useState<SelfTestReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  const run = () => {
    setLoading(true);
    setCopied(false);
    runCarePalSelfTest()
      .then((res) => setReport(res))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    let active = true;
    runCarePalSelfTest()
      .then((res) => {
        if (active) setReport(res);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleCopy = async () => {
    if (!report) return;
    await navigator.clipboard.writeText(JSON.stringify(report, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-[#05080F] p-6 text-slate-100">
      <div className="mx-auto max-w-5xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-white">CarePal 3D — Browser Runtime Self-Test</h1>
            <p className="text-xs text-slate-400">
              Loads every GLB via GLTFLoader + DRACOLoader, runs restoreNames(), builds anchors, and checks all 25 treatments + Insights + IK + Mandible.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={run}
              disabled={loading}
              className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-xs font-semibold hover:bg-white/15"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Re-run
            </button>
            <button
              type="button"
              onClick={handleCopy}
              disabled={!report}
              className="flex items-center gap-1.5 rounded-xl bg-[#1E88FF] px-3.5 py-2 text-xs font-semibold text-white hover:brightness-110"
            >
              <Copy className="h-3.5 w-3.5" />
              {copied ? 'Copied!' : 'Copy JSON'}
            </button>
          </div>
        </div>

        {loading && (
          <div className="rounded-2xl border border-white/10 bg-white/5 p-6 text-center text-sm text-slate-300">
            Loading 9 body GLBs + 8 prop GLBs with Draco decoder...
          </div>
        )}

        {report && (
          <>
            <div
              className={`flex items-center gap-3 rounded-2xl border p-4 ${
                report.allPass
                  ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                  : 'border-rose-400/40 bg-rose-500/15 text-rose-200'
              }`}
            >
              {report.allPass ? (
                <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-400" />
              ) : (
                <XCircle className="h-6 w-6 shrink-0 text-rose-400" />
              )}
              <div>
                <div className="text-base font-bold">
                  {report.allPass ? 'ALL RUNTIME CHECKS PASSED' : 'SOME RUNTIME CHECKS FAILED'}
                </div>
                <div className="text-xs opacity-85">
                  Anchors: {report.totalAnchors} • Arm IK wrist→mouth error:{' '}
                  {(report.armIkReachErrorMeters * 100).toFixed(2)} cm • Mandible TMJ:{' '}
                  {report.mandibleFound ? JSON.stringify(report.mandibleTmjPivot) : 'MISSING'}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <h2 className="mb-2 text-xs font-bold uppercase tracking-wider text-sky-300">
                  Centerline Point Counts
                </h2>
                <div className="space-y-1 text-xs">
                  {Object.entries(report.centerlines).map(([name, cnt]) => (
                    <div key={name} className="flex justify-between">
                      <span>{name}</span>
                      <span className={cnt >= 3 ? 'text-emerald-400' : 'text-rose-400'}>
                        {cnt} pts
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <h2 className="mb-2 text-xs font-bold uppercase tracking-wider text-sky-300">
                  Insights EFFECTS_MAP ({report.effectsMap.filter((e) => e.pass).length}/
                  {report.effectsMap.length})
                </h2>
                <div className="space-y-1 text-xs">
                  {report.effectsMap.map((e) => (
                    <div key={e.metric} className="flex justify-between">
                      <span>{e.metric}</span>
                      <span className={e.pass ? 'text-emerald-400' : 'text-rose-400'}>
                        {e.pass ? 'PASS' : `MISSING: ${e.missingMeshes.join(', ')}`}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
              <h2 className="mb-2 text-xs font-bold uppercase tracking-wider text-sky-300">
                25 Treatment Scripts ({report.treatments.filter((t) => t.pass).length}/
                {report.treatments.length})
              </h2>
              <div className="grid grid-cols-1 gap-1.5 text-xs sm:grid-cols-2 lg:grid-cols-3">
                {report.treatments.map((t) => (
                  <div
                    key={t.id}
                    className={`flex items-center justify-between rounded-xl border px-2.5 py-1.5 ${
                      t.pass ? 'border-emerald-400/20 bg-emerald-500/5' : 'border-rose-400/40 bg-rose-500/15'
                    }`}
                  >
                    <span className="truncate font-medium">{t.id}</span>
                    <span className={t.pass ? 'text-emerald-400' : 'text-rose-300'}>
                      {t.pass ? 'PASS' : t.missingMeshes.join(', ')}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
