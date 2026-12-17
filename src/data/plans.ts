import type { BillingCycle, CurrencyCode, PlanId, SubscriptionPlan } from '../types/tambeos';

export const CURRENCY_RATES: Record<CurrencyCode, { symbol: string; multiplierFromInr: number; locale: string }> = {
  INR: { symbol: '₹', multiplierFromInr: 1, locale: 'en-IN' },
  USD: { symbol: '$', multiplierFromInr: 0.012, locale: 'en-US' },
  EUR: { symbol: '€', multiplierFromInr: 0.011, locale: 'en-IE' },
  GBP: { symbol: '£', multiplierFromInr: 0.0095, locale: 'en-GB' },
  AED: { symbol: 'AED ', multiplierFromInr: 0.044, locale: 'en-AE' },
  SGD: { symbol: 'S$', multiplierFromInr: 0.016, locale: 'en-SG' },
};

export const SUBSCRIPTION_PLANS: SubscriptionPlan[] = [
  {
    id: 'free',
    name: 'Free',
    audience: 'For students, individuals, and first-time explorers',
    monthlyInr: 0,
    suggestedRange: '₹0 forever',
    annualDiscountPct: 0,
    maxCustomers: 25,
    maxMembers: 1,
    maxWorkflows: 2,
    storageQuota: '500 MB',
    moduleAccess: 'Core personal & task tools',
    features: [
      '1 personal workspace with basic dashboard',
      'Tasks, notes, and personal calendar',
      'Up to 25 contact records & basic reports',
      'Community support & JSON/CSV export',
    ],
  },
  {
    id: 'basic',
    name: 'Basic',
    audience: 'For freelancers and micro-shops starting operations',
    monthlyInr: 79,
    suggestedRange: '₹49–₹99 / month',
    annualDiscountPct: 20,
    maxCustomers: 150,
    maxMembers: 3,
    maxWorkflows: 5,
    storageQuota: '2 GB',
    moduleAccess: 'Essential business workspace',
    features: [
      'Business workspace with industry terminology',
      'Up to 150 customer records & 3 team members',
      'Basic invoicing, quotations, and project tasks',
      '30-day free trial with zero auto-charge',
    ],
  },
  {
    id: 'starter',
    name: 'Starter',
    audience: 'For growing small businesses and clinics',
    monthlyInr: 249,
    suggestedRange: '₹199–₹299 / month',
    annualDiscountPct: 20,
    maxCustomers: 1000,
    maxMembers: 12,
    maxWorkflows: 20,
    storageQuota: '15 GB',
    moduleAccess: 'Full operational suite + automations',
    recommended: true,
    features: [
      'Up to 1,000 customer records & 12 team members',
      'CRM, Inventory, Appointments & Finance modules',
      'Cross-module workflow automation (20 rules)',
      'Operational timeline & improved reporting',
    ],
  },
  {
    id: 'professional',
    name: 'Professional',
    audience: 'For multi-team agencies and scaling companies',
    monthlyInr: 799,
    suggestedRange: '₹499–₹999 / month',
    annualDiscountPct: 20,
    maxCustomers: 10000,
    maxMembers: 50,
    maxWorkflows: 100,
    storageQuota: '100 GB',
    moduleAccess: 'All modules + custom dashboards & RBAC',
    features: [
      'Up to 10,000 customer records & 50 team members',
      'Role-based permissions & custom dashboard builder',
      'Advanced reporting, integrations & 100 workflows',
      'Priority support & full workspace portability',
    ],
  },
  {
    id: 'enterprise',
    name: 'Business / Enterprise',
    audience: 'For multi-branch organizations with custom governance',
    monthlyInr: 2499,
    suggestedRange: 'Configurable pricing',
    annualDiscountPct: 20,
    maxCustomers: 100000,
    maxMembers: 500,
    maxWorkflows: 500,
    storageQuota: '1 TB+',
    moduleAccess: 'Multi-branch, APIs, webhooks & custom roles',
    features: [
      'Multi-branch tenant isolation & custom roles',
      'API access, webhooks & enterprise integrations',
      'Dedicated onboarding & continuity SLAs',
      'Configurable billing, invoicing & compliance pack',
    ],
  },
];

export function getPlanById(planId: PlanId): SubscriptionPlan {
  return SUBSCRIPTION_PLANS.find((p) => p.id === planId) ?? SUBSCRIPTION_PLANS[0];
}

export function computePlanPrice(
  monthlyInr: number,
  currency: CurrencyCode,
  cycle: BillingCycle,
): number {
  if (monthlyInr === 0) return 0;
  const rate = CURRENCY_RATES[currency]?.multiplierFromInr ?? 1;
  const base = monthlyInr * rate;
  const effectiveMonthly = cycle === 'annual' ? base * 0.8 : base;
  return currency === 'INR' ? Math.round(effectiveMonthly) : Number(effectiveMonthly.toFixed(2));
}
