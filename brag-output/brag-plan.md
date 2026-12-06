# Brag Plan — DataShadow Flow (60s Full Demo)

- **Duration**: `60.0s` (`1920×1080`, `30fps`, `120 BPM`)
- **Tone**: `polished` (calm, technical walkthrough)

## 7-Scene Storyboard (60s)
1. **0.0s–6.0s · Hook & Problem**: Traditional centralized PII upload vs browser-first zero-trust model.
2. **6.0s–14.5s · 4-Tier Classification & Inline Redaction**: Fictional preset *Priya Sharma*; `classifier.ts` tags `CRITICAL_PII` and redacts phone/email/PAN from notes.
3. **14.5s–23.0s · Local Web Worker & AES-GCM Vault**: Quoted bank CSV parsed locally (`Housing`, `Groceries`, `Travel`), exact DTI & surplus computed, locked in IndexedDB (`AES-GCM`).
4. **23.0s–33.0s · Differential Privacy (`ε`) & Minimization**: `ε` slider moves `1.50` -> `0.50`, Laplace noise + rounding applied, `-68%` payload reduction (`765 B -> 242 B`).
5. **33.0s–42.5s · Live Wire X-Ray & 422 PII Guard**: `X-Ray` tab shows live `422 ZERO_TRUST_VIOLATION` on raw PII test vs `200 OK` on minimized vector.
6. **42.5s–50.5s · Auto Router & Offline Fallback**: `FlowDock` switches `Auto` -> `Strict Local` -> `Offline`; Service Worker cached rules (`LOCAL_FALLBACK`) keep app working offline.
7. **50.5s–60.0s · Local Reconstruction & Outro**: Abstract server offers hydrated locally with exact `$11,500/mo` income, `$761/mo` EMI, and `94%` confidence.
