import { useAnatomyAnchorStore } from '../../utils/anatomyAnchors';

export function DebugOverlay() {
  const isDebug =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('debug') === '1';

  const anchors = useAnatomyAnchorStore((s) => s.anchors);
  const loadedSystems = useAnatomyAnchorStore((s) => s.loadedSystems);
  const unresolvedNames = useAnatomyAnchorStore((s) => s.unresolvedNames);

  if (!isDebug) return null;

  return (
    <div className="pointer-events-auto fixed bottom-16 right-3 z-50 max-w-xs rounded-2xl border border-amber-400/40 bg-[#05080F]/92 p-3 text-[11px] text-slate-200 shadow-2xl backdrop-blur-md">
      <div className="font-bold text-amber-300">CarePal ?debug=1</div>
      <div className="mt-1 text-slate-300">
        Systems: {loadedSystems.join(', ') || 'loading...'}
      </div>
      <div>Anchors: {Object.keys(anchors).length}</div>
      {unresolvedNames.length > 0 ? (
        <div className="mt-1 text-rose-300">
          Unresolved ({unresolvedNames.length}): {unresolvedNames.join(', ')}
        </div>
      ) : (
        <div className="mt-1 text-emerald-400">Unresolved: 0</div>
      )}
    </div>
  );
}
