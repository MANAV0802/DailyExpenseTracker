import { useEffectsContext } from '@/contexts/EffectsContext';

export function useEffectsLevel() {
  return useEffectsContext();
}
