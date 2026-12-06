import { computeLocalMetrics } from '../engine/localCompute';
import type { RawProfile } from '../types/datashadow';

self.onmessage = (event: MessageEvent<{ id: number; profile: RawProfile }>) => {
  const { id, profile } = event.data;
  const result = computeLocalMetrics(profile);
  self.postMessage({ id, ...result });
};
