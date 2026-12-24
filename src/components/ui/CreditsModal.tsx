import { ExternalLink, Info, X } from 'lucide-react';

interface CreditsModalProps {
  open: boolean;
  onClose: () => void;
}

export function CreditsModal({ open, onClose }: CreditsModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="credits-title"
    >
      <div className="glass-card max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-white/15 bg-[#08132B]/95 p-5">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2">
            <Info className="h-5 w-5 text-[#1E88FF]" />
            <h2 id="credits-title" className="text-base font-bold text-white">
              3D Assets, Licenses &amp; Attribution
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close credits"
            className="rounded-xl p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-3 text-xs leading-relaxed text-slate-300">
          <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5">
            <div className="font-semibold text-white">
              Z-Anatomy 3D Human Atlas (CC BY-SA 4.0)
            </div>
            <p className="mt-1">
              3D anatomical meshes (<code>skeleton.glb</code>, <code>muscles.glb</code>,{' '}
              <code>organs.glb</code>, <code>vessels.glb</code>, <code>nervous.glb</code>,{' '}
              <code>ear.glb</code>, <code>repro_male.glb</code>, <code>skin.glb</code>) are
              derived from{' '}
              <a
                href="https://www.z-anatomy.com"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-0.5 text-[#60B5FF] hover:underline"
              >
                Z-Anatomy <ExternalLink className="h-3 w-3" />
              </a>{' '}
              (based on BodyParts3D), licensed under{' '}
              <a
                href="https://creativecommons.org/licenses/by-sa/4.0/"
                target="_blank"
                rel="noreferrer"
                className="text-[#60B5FF] hover:underline"
              >
                CC BY-SA 4.0
              </a>
              .
            </p>
            <p className="mt-1.5 text-[11px] text-slate-400">
              <strong>Derived Data Notice:</strong> Models were processed (merged per system,
              decimated, recoloured, Draco-compressed, and an approximate skin shell was
              generated). This derived dataset is also licensed under{' '}
              <a
                href="https://creativecommons.org/licenses/by-sa/4.0/"
                target="_blank"
                rel="noreferrer"
                className="text-[#60B5FF] hover:underline"
              >
                CC BY-SA 4.0
              </a>
              . Reference anatomy is male; profile modes apply proportional scaling only.
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5">
            <div className="font-semibold text-white">Open-Source Libraries</div>
            <ul className="mt-1 list-disc space-y-1 pl-4 text-[11px] text-slate-300">
              <li>Three.js &amp; DRACOLoader — MIT License</li>
              <li>Google Draco Decoder (served locally from <code>/draco/</code>) — Apache 2.0</li>
              <li>React, React Three Fiber, Drei, Zustand, Recharts, Framer Motion — MIT</li>
              <li>Poppins Font (SIL OFL) &amp; Lucide Icons (ISC)</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
