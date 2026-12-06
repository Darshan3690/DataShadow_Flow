import { classifyProfile, extractIntentTags, redactInlinePii } from './classifier';
import type { ClassifiedField, LocalMetrics, RawProfile } from '../types/datashadow';

function computeAge(dob: string): number {
  const parsed = new Date(dob);
  if (Number.isNaN(parsed.getTime())) return 30;
  const now = new Date();
  let age = now.getFullYear() - parsed.getFullYear();
  const m = now.getMonth() - parsed.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < parsed.getDate())) {
    age -= 1;
  }
  return Math.max(18, Math.min(100, age));
}

function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export function parseBankCsv(csv: string): {
  totalOutflow: number;
  categoryTotals: Record<string, number>;
} {
  const categoryTotals: Record<string, number> = {};
  let totalOutflow = 0;

  const lines = csv
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  for (const line of lines) {
    // Expected format: date,description,category,amount (negative = outflow)
    const parts = splitCsvLine(line);
    if (parts.length < 4) continue;
    const rawAmount = parts[parts.length - 1].replace(/[$,\s]/g, '');
    const amount = Number(rawAmount);
    if (!Number.isFinite(amount)) continue;
    if (amount < 0) {
      const cat = parts[parts.length - 2] || 'Other';
      const absAmt = Math.abs(amount);
      totalOutflow += absAmt;
      categoryTotals[cat] = (categoryTotals[cat] ?? 0) + absAmt;
    }
  }

  return { totalOutflow, categoryTotals };
}

export function computeLocalMetrics(profile: RawProfile): {
  classified: ClassifiedField[];
  metrics: LocalMetrics;
} {
  const safeIncome = Number.isFinite(profile.annualIncome) && profile.annualIncome > 0 ? profile.annualIncome : 0;
  const safeDebt = Number.isFinite(profile.monthlyDebt) && profile.monthlyDebt >= 0 ? profile.monthlyDebt : 0;
  const safeSavings = Number.isFinite(profile.liquidSavings) && profile.liquidSavings >= 0 ? profile.liquidSavings : 0;
  const safeLimit = Number.isFinite(profile.creditLimit) && profile.creditLimit > 0 ? profile.creditLimit : 0;
  const safeBalance = Number.isFinite(profile.creditBalance) && profile.creditBalance >= 0 ? profile.creditBalance : 0;

  const classified = classifyProfile(profile);
  const noteScan = redactInlinePii(profile.freeTextNotes);
  const csvScan = redactInlinePii(profile.bankCsv);
  const csvParsed = parseBankCsv(profile.bankCsv);

  const monthlyIncome = safeIncome / 12;
  const dtiPct = monthlyIncome > 0 ? (safeDebt / monthlyIncome) * 100 : safeDebt > 0 ? 100 : 0;
  const creditUtilizationPct = safeLimit > 0 ? (safeBalance / safeLimit) * 100 : 0;

  const estimatedSpend = csvParsed.totalOutflow > 0 ? csvParsed.totalOutflow : monthlyIncome * 0.42;
  const monthlySurplus = monthlyIncome - safeDebt - estimatedSpend;
  const burnBaseline = Math.max(500, safeDebt + estimatedSpend);
  const runwayMonths = safeSavings / burnBaseline;

  const metrics: LocalMetrics = {
    age: computeAge(profile.dob),
    monthlyIncome,
    dtiPct,
    creditUtilizationPct,
    monthlyExpenseFromCsv: estimatedSpend,
    monthlySurplus,
    runwayMonths,
    csvCategoryTotals: csvParsed.categoryTotals,
    redactedNotes: noteScan.redacted,
    redactedIntentTags: extractIntentTags(noteScan.redacted, profile.goalType),
    inlinePiiDetected: [...noteScan.hits, ...csvScan.hits],
  };

  return { classified, metrics };
}
