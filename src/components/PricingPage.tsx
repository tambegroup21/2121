import { useState } from 'react';
import { Check, ShieldCheck } from 'lucide-react';
import { CURRENCY_RATES, SUBSCRIPTION_PLANS, computePlanPrice } from '../data/plans';
import type { BillingCycle, CurrencyCode, PlanId, PlatformPublicConfig } from '../types/tambeos';
import type { PublicRoute } from './TopBar';

interface PricingPageProps {
  onSelectPlan: (planId: PlanId) => void;
  onNavigate: (route: PublicRoute) => void;
  platformConfig?: PlatformPublicConfig | null;
}

export function PricingPage({ onSelectPlan, onNavigate, platformConfig }: PricingPageProps) {
  const [cycle, setCycle] = useState<BillingCycle>('monthly');
  const [currency, setCurrency] = useState<CurrencyCode>('INR');

  const currencies: CurrencyCode[] = ['INR', 'USD', 'EUR', 'GBP', 'AED', 'SGD'];

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-12 lg:py-16 space-y-14">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="max-w-2xl space-y-3">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Transparent India-First Pricing · Configurable Multi-Currency
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-950 dark:text-white [text-wrap:balance]">
            Built for students, freelancers, neighborhood shops, and global enterprises
          </h1>
          <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            Every eligible paid plan includes a 30-day free trial with transparent start/end dates, zero surprise charges, and automatic preservation of your data on Free if you choose not to upgrade.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80">
            <button
              type="button"
              onClick={() => setCycle('monthly')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                cycle === 'monthly'
                  ? 'bg-white text-slate-950 shadow-sm dark:bg-slate-900 dark:text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setCycle('annual')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                cycle === 'annual'
                  ? 'bg-white text-slate-950 shadow-sm dark:bg-slate-900 dark:text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Annual (Save 20%)
            </button>
          </div>

          <label className="sr-only" htmlFor="pricing-currency">Display currency</label>
          <select
            id="pricing-currency"
            value={currency}
            onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
            className="px-3 py-2 rounded-lg glass-surface text-xs font-medium text-slate-800 dark:text-slate-200 cursor-pointer os-input-control"
          >
            {currencies.map((code) => (
              <option key={code} value={code}>
                {code} ({CURRENCY_RATES[code].symbol.trim()})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 5 Subscription Plan Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-5">
        {SUBSCRIPTION_PLANS.map((plan) => {
          const override = platformConfig?.planOverrides?.[plan.id];
          const baseInr = override?.monthlyInr ?? plan.monthlyInr;
          const displayPrice = computePlanPrice(baseInr, currency, cycle);
          const symbol = CURRENCY_RATES[currency].symbol;
          const maxCust = override?.maxCustomers ?? plan.maxCustomers;
          const maxUsers = override?.maxMembers ?? plan.maxMembers;

          return (
            <section
              key={plan.id}
              className={`rounded-2xl p-6 flex flex-col justify-between space-y-6 os-interactive-card ${
                plan.recommended
                  ? 'glass-elevated ring-2 ring-blue-700 dark:ring-blue-500'
                  : 'glass-surface'
              }`}
            >
              <div className="space-y-4">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {plan.recommended ? 'Most Popular · ' : ''}
                    {plan.suggestedRange}
                  </p>
                  <h2 className="mt-1 font-display text-xl font-bold text-slate-950 dark:text-white">
                    {plan.name}
                  </h2>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {plan.audience}
                  </p>
                </div>

                <div className="pt-2 border-t border-slate-200/80 dark:border-slate-800">
                  {plan.id === 'enterprise' ? (
                    <p className="font-display text-2xl font-bold text-slate-950 dark:text-white tabular-nums">
                      Custom / {symbol}{displayPrice}+
                    </p>
                  ) : (
                    <p className="font-display text-3xl font-bold text-slate-950 dark:text-white tabular-nums">
                      {symbol}{displayPrice}
                      <span className="text-xs font-sans font-normal text-slate-500 dark:text-slate-400">
                        {' '}/ month
                      </span>
                    </p>
                  )}
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {maxCust.toLocaleString('en-IN')} records · {maxUsers} {maxUsers === 1 ? 'seat' : 'seats'}
                  </p>
                </div>

                <ul className="space-y-2.5 text-xs text-slate-700 dark:text-slate-300">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => onSelectPlan(plan.id)}
                className={`w-full py-2.5 px-4 rounded-xl text-sm font-semibold cursor-pointer whitespace-nowrap os-interactive-btn ${
                  plan.recommended
                    ? 'bg-blue-700 text-white hover:bg-blue-800'
                    : 'bg-slate-900 text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-950 dark:hover:bg-white'
                }`}
              >
                {plan.id === 'free' ? 'Start Free' : plan.id === 'enterprise' ? 'Configure Enterprise' : 'Start 30-Day Trial'}
              </button>
            </section>
          );
        })}
      </div>

      {/* Concrete Limit Comparison Matrix */}
      <section className="glass-surface rounded-2xl p-6 sm:p-8 overflow-x-auto">
        <h2 className="font-display text-xl font-bold text-slate-950 dark:text-white mb-4">
          Plan Entitlements & Limits
        </h2>
        <table className="w-full text-left border-collapse text-sm min-w-[680px]">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
              <th className="py-3 pr-4 font-medium">Capability</th>
              {SUBSCRIPTION_PLANS.map((p) => (
                <th key={p.id} className="py-3 px-3 font-medium text-right">{p.name}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/70 text-slate-700 dark:text-slate-300">
            <tr>
              <td className="py-3 pr-4 font-medium">Customer / Contact Records</td>
              {SUBSCRIPTION_PLANS.map((p) => (
                <td key={p.id} className="py-3 px-3 text-right font-mono tabular-nums">
                  {(platformConfig?.planOverrides?.[p.id]?.maxCustomers ?? p.maxCustomers).toLocaleString('en-IN')}
                </td>
              ))}
            </tr>
            <tr>
              <td className="py-3 pr-4 font-medium">Team Seats</td>
              {SUBSCRIPTION_PLANS.map((p) => (
                <td key={p.id} className="py-3 px-3 text-right font-mono tabular-nums">
                  {platformConfig?.planOverrides?.[p.id]?.maxMembers ?? p.maxMembers}
                </td>
              ))}
            </tr>
            <tr>
              <td className="py-3 pr-4 font-medium">Cross-Module Workflows</td>
              {SUBSCRIPTION_PLANS.map((p) => (
                <td key={p.id} className="py-3 px-3 text-right font-mono tabular-nums">{p.maxWorkflows}</td>
              ))}
            </tr>
            <tr>
              <td className="py-3 pr-4 font-medium">Cloud Storage</td>
              {SUBSCRIPTION_PLANS.map((p) => (
                <td key={p.id} className="py-3 px-3 text-right font-mono tabular-nums">{p.storageQuota}</td>
              ))}
            </tr>
            <tr>
              <td className="py-3 pr-4 font-medium">JSON & CSV Data Export</td>
              {SUBSCRIPTION_PLANS.map((p) => (
                <td key={p.id} className="py-3 px-3 text-right">Included</td>
              ))}
            </tr>
          </tbody>
        </table>
      </section>

      {/* Transparent 30-Day Trial Guarantee */}
      <section className="glass-surface rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="flex items-center gap-2 text-slate-950 dark:text-white">
            <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            <h2 className="font-display text-lg font-bold">Ethical 30-Day Free Trial Guarantee</h2>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Your workspace clearly displays exact trial start and expiration dates. Tambe OS (TambeOS) never charges a card without explicit authorization. If your trial ends without selecting a paid plan, your account smoothly continues on the Free tier with all existing records preserved.
          </p>
        </div>
        <a
          href="/support"
          onClick={(e) => {
            if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
              e.preventDefault();
              onNavigate('support');
            }
          }}
          className="px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
        >
          Read Billing & Refund Policy
        </a>
      </section>
    </main>
  );
}
