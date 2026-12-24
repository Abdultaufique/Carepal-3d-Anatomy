import { TREATMENT_SCRIPTS } from './treatments';
import type { TreatmentScript } from '../../types/treatment';

export { TREATMENT_SCRIPTS };

export function getTreatmentById(id: string | null | undefined): TreatmentScript {
  return TREATMENT_SCRIPTS.find((t) => t.id === id) ?? TREATMENT_SCRIPTS[0];
}
