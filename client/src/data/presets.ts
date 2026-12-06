import type { RawProfile } from '../types/datashadow';

export interface ProfilePreset {
  id: string;
  label: string;
  subtitle: string;
  recommendedPolicy: 'auto' | 'strict-local' | 'simulated-offline';
  profile: RawProfile;
}

export const PROFILE_PRESETS: ProfilePreset[] = [
  {
    id: 'salaried-auto',
    label: 'Priya · Salaried EV Loan',
    subtitle: 'Auto Router + inline PII redaction',
    recommendedPolicy: 'auto',
    profile: {
      fullName: 'Priya Sharma',
      email: 'priya.sharma@example.com',
      phone: '+1 (415) 555-0194',
      govId: 'ABCDE1234F',
      dob: '1994-05-12',
      annualIncome: 138000,
      monthlyDebt: 1450,
      creditScore: 778,
      creditLimit: 24000,
      creditBalance: 3200,
      liquidSavings: 42000,
      requestedAmount: 32000,
      tenureMonths: 48,
      goalType: 'auto-loan',
      freeTextNotes:
        'Looking for EV upgrade loan. Call me at 415-555-0194 or email priya.sharma@example.com. PAN ABCDE1234F.',
      bankCsv: [
        '2026-11-01,Rent Apartment,Housing,-2350',
        '2026-11-03,Whole Foods Market,Groceries,-480',
        '2026-11-07,Pacific Gas & Electric,Utilities,-165',
        '2026-11-12,Delta Air Lines,Travel,-410',
        '2026-11-18,Salary Payroll,Income,11500',
      ].join('\n'),
    },
  },
  {
    id: 'freelancer-consolidation',
    label: 'Marcus · Freelance Consolidate',
    subtitle: 'Elevated DTI + variable cashflow',
    recommendedPolicy: 'auto',
    profile: {
      fullName: 'Marcus Vance',
      email: 'marcus.vance@studio.io',
      phone: '212-555-0148',
      govId: '123-45-6789',
      dob: '1988-11-23',
      annualIncome: 92000,
      monthlyDebt: 2750,
      creditScore: 685,
      creditLimit: 18000,
      creditBalance: 9800,
      liquidSavings: 11000,
      requestedAmount: 22000,
      tenureMonths: 36,
      goalType: 'debt-consolidation',
      freeTextNotes:
        'Freelance design income varies monthly; want to consolidate high-interest card debt.',
      bankCsv: [
        '2026-11-02,Studio Rent,Housing,-1850',
        '2026-11-05,AWS Cloud,Software,-240',
        '2026-11-09,Trader Joes,Groceries,-390',
        '2026-11-15,Client Retainer,Income,7666',
      ].join('\n'),
    },
  },
  {
    id: 'offline-edge',
    label: 'Elena · Offline Edge Vault',
    subtitle: 'Restricted connectivity fallback',
    recommendedPolicy: 'simulated-offline',
    profile: {
      fullName: 'Elena Rostova',
      email: 'elena.r@proton.me',
      phone: '650-555-0182',
      govId: '987-65-4321',
      dob: '1991-03-04',
      annualIncome: 164000,
      monthlyDebt: 1800,
      creditScore: 745,
      creditLimit: 35000,
      creditBalance: 4100,
      liquidSavings: 58000,
      requestedAmount: 280000,
      tenureMonths: 180,
      goalType: 'home-loan',
      freeTextNotes:
        'Home renovation + solar installation. Keep SSN 987-65-4321 strictly on device.',
      bankCsv: [
        '2026-11-01,Mortgage Escrow,Housing,-2600',
        '2026-11-06,Local Coop,Groceries,-520',
        '2026-11-14,Tech Corp Payroll,Income,13666',
      ].join('\n'),
    },
  },
];
