import { useAppStore } from '../../stores/useAppStore';

interface AnatomicalReferenceSelectorProps {
  value?: 'male' | 'female';
  onChange?: (sex: 'male' | 'female') => void;
  compact?: boolean;
}

/**
 * Shared Male | Female anatomical reference selector.
 * Reads/writes global patient profile sex unless controlled explicitly (e.g. Nurse Assessment live draft).
 */
export function AnatomicalReferenceSelector({
  value,
  onChange,
  compact = false,
}: AnatomicalReferenceSelectorProps) {
  const { profile, assessments, activeAssessmentId, setProfileSex } = useAppStore();
  const activeAssessment = assessments.find((a) => a.id === activeAssessmentId);
  const effectiveSex = activeAssessment?.sex ?? profile.sex;
  const current: 'male' | 'female' =
    value !== undefined ? value : effectiveSex === 'female' ? 'female' : 'male';

  const handleSelect = (next: 'male' | 'female') => {
    if (onChange) {
      onChange(next);
    } else {
      setProfileSex(next);
    }
  };

  return (
    <div
      role="group"
      aria-label="Anatomical reference selector"
      className={`inline-flex rounded-xl border border-white/15 bg-slate-900/90 p-0.5 ${
        compact ? 'text-[11px]' : 'text-xs'
      }`}
    >
      {(['male', 'female'] as const).map((sexOpt) => (
        <button
          key={sexOpt}
          type="button"
          onClick={() => handleSelect(sexOpt)}
          className={`rounded-lg px-2.5 py-1 font-semibold capitalize transition ${
            current === sexOpt
              ? 'bg-[#1E88FF] text-white'
              : 'text-slate-300 hover:text-white'
          }`}
        >
          {sexOpt}
        </button>
      ))}
    </div>
  );
}
