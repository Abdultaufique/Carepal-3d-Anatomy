import {
  Camera,
  Maximize2,
  Minimize2,
  RotateCcw,
  Video,
} from 'lucide-react';
import { useState } from 'react';
import {
  type BodyRegionId,
  type CameraPresetId,
  useCameraStore,
} from '../../stores/useCameraStore';

export type RenderQuality = 'low' | 'med' | 'high';

interface CanvasStageToolbarProps {
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  quality?: RenderQuality;
  onChangeQuality?: (q: RenderQuality) => void;
  canvasContainerRef?: React.RefObject<HTMLElement | null>;
  orientation?: 'horizontal' | 'vertical';
  showRegions?: boolean;
}

const PRESETS: { id: CameraPresetId; label: string }[] = [
  { id: 'front', label: 'Front' },
  { id: 'back', label: 'Back' },
  { id: 'left', label: 'Left' },
  { id: 'right', label: 'Right' },
  { id: 'top', label: 'Top' },
];

const REGIONS: { id: BodyRegionId; label: string }[] = [
  { id: 'full', label: 'Full' },
  { id: 'head', label: 'Head' },
  { id: 'chest', label: 'Chest' },
  { id: 'abdomen', label: 'Abdomen' },
  { id: 'pelvis', label: 'Pelvis' },
  { id: 'legs', label: 'Legs' },
];

export function CanvasStageToolbar({
  isFullscreen,
  onToggleFullscreen,
  quality,
  onChangeQuality,
  canvasContainerRef,
  orientation = 'horizontal',
  showRegions = true,
}: CanvasStageToolbarProps) {
  const [recording, setRecording] = useState(false);
  const { preset, region, setPreset, flyToRegion, resetView } = useCameraStore();

  const handleRecord15s = () => {
    if (recording || !canvasContainerRef?.current) return;
    const canvas = canvasContainerRef.current.querySelector('canvas');
    if (
      !canvas ||
      typeof canvas.captureStream !== 'function' ||
      typeof MediaRecorder === 'undefined'
    ) {
      return;
    }

    try {
      const stream = canvas.captureStream(30);
      const recorder = new MediaRecorder(stream, {
        mimeType: MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
          ? 'video/webm;codecs=vp9'
          : 'video/webm',
      });
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `carepal-3d-clip-${Date.now()}.webm`;
        a.click();
        URL.revokeObjectURL(url);
        setRecording(false);
      };
      setRecording(true);
      recorder.start();
      window.setTimeout(() => {
        if (recorder.state === 'recording') recorder.stop();
      }, 15000);
    } catch {
      setRecording(false);
    }
  };

  const isVert = orientation === 'vertical';

  return (
    <div
      className={`flex max-w-full min-w-0 items-center gap-1 rounded-2xl border border-white/15 bg-[#081124]/92 p-1.5 text-slate-200 shadow-lg backdrop-blur-md ${
        isVert ? 'flex-col' : 'flex-wrap'
      }`}
    >
      <Camera className="h-3.5 w-3.5 text-[#1E88FF]" aria-hidden="true" />
      {PRESETS.map((p) => (
        <button
          key={p.id}
          type="button"
          onClick={() => setPreset(p.id)}
          title={`${p.label} view`}
          className={`min-h-[30px] rounded-xl px-2 py-1 text-[11px] font-medium transition ${
            preset === p.id && region === 'full'
              ? 'bg-[#1E88FF] text-white'
              : 'text-slate-200 hover:bg-white/10 hover:text-white'
          }`}
        >
          {p.label}
        </button>
      ))}

      <button
        type="button"
        onClick={resetView}
        title="Reset camera to full body"
        aria-label="Reset camera view"
        className="flex min-h-[30px] items-center gap-1 rounded-xl px-2 py-1 text-[11px] font-medium text-slate-200 hover:bg-white/10"
      >
        <RotateCcw className="h-3.5 w-3.5" />
        {!isVert && <span className="hidden md:inline">Reset</span>}
      </button>

      {showRegions && !isVert && (
        <>
          <div className="mx-0.5 h-4 w-px bg-white/15" />
          {REGIONS.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => flyToRegion(r.id)}
              className={`min-h-[28px] rounded-xl px-2 py-0.5 text-[10px] font-semibold transition ${
                region === r.id
                  ? 'bg-[#1E88FF]/25 text-sky-200 border border-[#1E88FF]/45'
                  : 'text-slate-400 hover:bg-white/10 hover:text-white'
              }`}
            >
              {r.label}
            </button>
          ))}
        </>
      )}

      {quality && onChangeQuality && (
        <select
          aria-label="3D Render Quality"
          value={quality}
          onChange={(e) => onChangeQuality(e.target.value as RenderQuality)}
          className="rounded-xl border border-white/10 bg-slate-900/90 px-1.5 py-1 text-[10px] font-semibold uppercase text-slate-200 outline-none"
        >
          <option value="low">Low</option>
          <option value="med">Med</option>
          <option value="high">High</option>
        </select>
      )}

      {canvasContainerRef && (
        <button
          type="button"
          onClick={handleRecord15s}
          disabled={recording}
          title="Record 15s WebM clip"
          className={`flex min-h-[30px] items-center gap-1 rounded-xl px-2 py-1 text-[11px] font-medium transition ${
            recording
              ? 'animate-pulse bg-rose-500/30 text-rose-200'
              : 'text-slate-300 hover:bg-white/10'
          }`}
        >
          <Video className="h-3.5 w-3.5" />
          {!isVert && <span className="hidden sm:inline">{recording ? 'Rec...' : 'Clip'}</span>}
        </button>
      )}

      <button
        type="button"
        onClick={onToggleFullscreen}
        aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
        title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen Focus Mode'}
        className="flex min-h-[30px] items-center gap-1 rounded-xl bg-[#1E88FF]/20 px-2 py-1 text-[11px] font-semibold text-sky-200 hover:bg-[#1E88FF] hover:text-white"
      >
        {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
      </button>
    </div>
  );
}
