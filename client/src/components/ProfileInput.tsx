import { FileSpreadsheet, ShieldAlert, Trash2, Upload } from 'lucide-react';
import type { ChangeEvent } from 'react';
import { PROFILE_PRESETS } from '../data/presets';
import { redactInlinePii } from '../engine/classifier';
import type { GoalType, RawProfile, RoutingPolicy } from '../types/datashadow';

interface ProfileInputProps {
  profile: RawProfile;
  activePresetId: string | null;
  onChange: (next: RawProfile) => void;
  onApplyPreset: (presetId: string, profile: RawProfile, policy: RoutingPolicy) => void;
  onClearVault: () => void;
}

export function ProfileInput({
  profile,
  activePresetId,
  onChange,
  onApplyPreset,
  onClearVault,
}: ProfileInputProps) {
  const noteScan = redactInlinePii(profile.freeTextNotes);

  const updateField = <K extends keyof RawProfile>(key: K, value: RawProfile[K]) => {
    onChange({ ...profile, [key]: value });
  };

  const handleCsvUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    updateField('bankCsv', text);
  };

  return (
    <section className="rounded-2xl border border-[#E6E4DD] bg-white p-5 shadow-[0_2px_12px_rgba(20,20,19,0.03)]">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-serif text-2xl tracking-tight text-[#141413]">
            Personal Vault Input
          </h2>
          <p className="text-xs text-[#6B6A65]">
            Stays in browser memory &amp; AES-GCM IndexedDB. Only minimized bands cross wire.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {PROFILE_PRESETS.map((preset) => {
            const isActive = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => onApplyPreset(preset.id, preset.profile, preset.recommendedPolicy)}
                className={`rounded-full border px-3 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                  isActive
                    ? 'border-[#141413] bg-[#141413] text-[#FAF9F6]'
                    : 'border-[#E6E4DD] bg-[#FAF9F6] text-[#141413] hover:border-[#141413]'
                }`}
                title={preset.subtitle}
              >
                {preset.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={onClearVault}
            title="Wipe encrypted IndexedDB vault and reset"
            className="inline-flex items-center gap-1 rounded-full border border-[#DC2626]/30 bg-white px-2.5 py-1 text-[11px] font-medium text-[#DC2626] hover:bg-[#DC2626]/5 cursor-pointer"
          >
            <Trash2 className="h-3 w-3" />
            Wipe Vault
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label="Full Name" badge="PII · STRIP">
          <input
            type="text"
            value={profile.fullName}
            onChange={(e) => updateField('fullName', e.target.value)}
            className="w-full rounded-lg border border-[#E6E4DD] bg-[#FAF9F6] px-3 py-1.5 text-sm outline-none focus:border-[#141413]"
          />
        </Field>

        <Field label="Gov ID (PAN / SSN)" badge="PII · STRIP">
          <input
            type="text"
            value={profile.govId}
            onChange={(e) => updateField('govId', e.target.value)}
            className="w-full rounded-lg border border-[#E6E4DD] bg-[#FAF9F6] px-3 py-1.5 font-mono text-sm outline-none focus:border-[#141413]"
          />
        </Field>

        <Field label="Email" badge="PII · STRIP">
          <input
            type="email"
            value={profile.email}
            onChange={(e) => updateField('email', e.target.value)}
            className="w-full rounded-lg border border-[#E6E4DD] bg-[#FAF9F6] px-3 py-1.5 text-sm outline-none focus:border-[#141413]"
          />
        </Field>

        <Field label="Phone" badge="PII · STRIP">
          <input
            type="text"
            value={profile.phone}
            onChange={(e) => updateField('phone', e.target.value)}
            className="w-full rounded-lg border border-[#E6E4DD] bg-[#FAF9F6] px-3 py-1.5 text-sm outline-none focus:border-[#141413]"
          />
        </Field>

        <Field label="Date of Birth" badge="RAW · BUCKET">
          <input
            type="date"
            value={profile.dob}
            onChange={(e) => updateField('dob', e.target.value)}
            className="w-full rounded-lg border border-[#E6E4DD] bg-[#FAF9F6] px-3 py-1.5 text-sm outline-none focus:border-[#141413]"
          />
        </Field>

        <Field label="Annual Income ($)" badge="RAW · BUCKET">
          <input
            type="number"
            value={profile.annualIncome}
            onChange={(e) => updateField('annualIncome', Number(e.target.value))}
            className="w-full rounded-lg border border-[#E6E4DD] bg-[#FAF9F6] px-3 py-1.5 font-mono text-sm outline-none focus:border-[#141413]"
          />
        </Field>

        <Field label="Monthly Debt ($)" badge="RAW · DERIVE">
          <input
            type="number"
            value={profile.monthlyDebt}
            onChange={(e) => updateField('monthlyDebt', Number(e.target.value))}
            className="w-full rounded-lg border border-[#E6E4DD] bg-[#FAF9F6] px-3 py-1.5 font-mono text-sm outline-none focus:border-[#141413]"
          />
        </Field>

        <Field label="Credit Score" badge="RAW · BUCKET">
          <input
            type="number"
            min={300}
            max={850}
            value={profile.creditScore}
            onChange={(e) => updateField('creditScore', Number(e.target.value))}
            className="w-full rounded-lg border border-[#E6E4DD] bg-[#FAF9F6] px-3 py-1.5 font-mono text-sm outline-none focus:border-[#141413]"
          />
        </Field>

        <Field label="Liquid Savings ($)" badge="RAW · DERIVE">
          <input
            type="number"
            value={profile.liquidSavings}
            onChange={(e) => updateField('liquidSavings', Number(e.target.value))}
            className="w-full rounded-lg border border-[#E6E4DD] bg-[#FAF9F6] px-3 py-1.5 font-mono text-sm outline-none focus:border-[#141413]"
          />
        </Field>

        <Field label="Goal, Loan ($) & Tenure (mo)" badge="PUBLIC · WIRE">
          <div className="flex gap-1.5">
            <select
              value={profile.goalType}
              onChange={(e) => updateField('goalType', e.target.value as GoalType)}
              className="rounded-lg border border-[#E6E4DD] bg-[#FAF9F6] px-2 py-1.5 text-xs outline-none focus:border-[#141413]"
            >
              <option value="auto-loan">Auto Loan</option>
              <option value="home-loan">Home Loan</option>
              <option value="debt-consolidation">Consolidate</option>
              <option value="personal-credit">Personal</option>
            </select>
            <input
              type="number"
              min={500}
              value={profile.requestedAmount}
              onChange={(e) => updateField('requestedAmount', Math.max(0, Number(e.target.value)))}
              className="w-full rounded-lg border border-[#E6E4DD] bg-[#FAF9F6] px-2 py-1.5 font-mono text-sm outline-none focus:border-[#141413]"
              aria-label="Requested Loan Amount"
            />
            <input
              type="number"
              min={6}
              max={360}
              value={profile.tenureMonths}
              onChange={(e) => updateField('tenureMonths', Math.max(6, Number(e.target.value)))}
              className="w-20 rounded-lg border border-[#E6E4DD] bg-[#FAF9F6] px-2 py-1.5 font-mono text-sm outline-none focus:border-[#141413]"
              aria-label="Tenure Months"
            />
          </div>
        </Field>

        <Field label="Credit Balance / Limit ($)" badge="RAW · DERIVE">
          <div className="flex gap-2">
            <input
              type="number"
              min={0}
              value={profile.creditBalance}
              onChange={(e) => updateField('creditBalance', Math.max(0, Number(e.target.value)))}
              className="w-full rounded-lg border border-[#E6E4DD] bg-[#FAF9F6] px-2.5 py-1.5 font-mono text-sm outline-none focus:border-[#141413]"
              aria-label="Credit Balance"
            />
            <input
              type="number"
              min={0}
              value={profile.creditLimit}
              onChange={(e) => updateField('creditLimit', Math.max(0, Number(e.target.value)))}
              className="w-full rounded-lg border border-[#E6E4DD] bg-[#FAF9F6] px-2.5 py-1.5 font-mono text-sm outline-none focus:border-[#141413]"
              aria-label="Credit Limit"
            />
          </div>
        </Field>
      </div>

      <div className="mt-4 space-y-3">
        <div>
          <div className="mb-1 flex items-center justify-between">
            <span className="text-xs font-medium text-[#141413]">
              Free-Text Notes (Live Inline PII Scanner)
            </span>
            {noteScan.hits.length > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#DC2626]/10 px-2 py-0.5 text-[10px] font-medium text-[#DC2626]">
                <ShieldAlert className="h-3 w-3" />
                Redacted: {noteScan.hits.join(', ')}
              </span>
            )}
          </div>
          <textarea
            rows={2}
            value={profile.freeTextNotes}
            onChange={(e) => updateField('freeTextNotes', e.target.value)}
            className="w-full rounded-lg border border-[#E6E4DD] bg-[#FAF9F6] px-3 py-2 text-xs outline-none focus:border-[#141413]"
          />
          {noteScan.hits.length > 0 && (
            <p className="mt-1 rounded-md bg-[#FAF9F6] px-2.5 py-1 font-mono text-[11px] text-[#6B6A65]">
              Sanitized preview: {noteScan.redacted}
            </p>
          )}
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-medium text-[#141413]">
              <FileSpreadsheet className="h-3.5 w-3.5 text-[#6B6A65]" />
              Bank Transactions CSV (Parsed in Local Web Worker)
            </span>
            <label className="inline-flex items-center gap-1 rounded-full border border-[#E6E4DD] bg-[#FAF9F6] px-2.5 py-0.5 text-[11px] font-medium text-[#141413] hover:border-[#141413] cursor-pointer">
              <Upload className="h-3 w-3" /> Upload CSV
              <input type="file" accept=".csv,.txt" onChange={handleCsvUpload} className="hidden" />
            </label>
          </div>
          <textarea
            rows={3}
            value={profile.bankCsv}
            onChange={(e) => updateField('bankCsv', e.target.value)}
            className="w-full rounded-lg border border-[#E6E4DD] bg-[#FAF9F6] px-3 py-2 font-mono text-[11px] outline-none focus:border-[#141413]"
          />
        </div>
      </div>
    </section>
  );
}

function Field({
  label,
  badge,
  children,
}: {
  label: string;
  badge: string;
  children: React.ReactNode;
}) {
  const isPii = badge.startsWith('PII');
  const isWire = badge.startsWith('PUBLIC');
  return (
    <label className="block">
      <div className="mb-1 flex items-center justify-between">
        <span className="text-xs font-medium text-[#141413]">{label}</span>
        <span
          className={`rounded-full px-1.5 py-0.5 font-mono text-[9px] font-medium ${
            isPii
              ? 'bg-[#DC2626]/10 text-[#DC2626]'
              : isWire
                ? 'bg-[#15803D]/10 text-[#15803D]'
                : 'bg-[#D97706]/10 text-[#D97706]'
          }`}
        >
          {badge}
        </span>
      </div>
      {children}
    </label>
  );
}
