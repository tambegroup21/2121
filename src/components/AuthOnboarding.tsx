import { useState } from 'react';
import type { User } from 'firebase/auth';
import { ArrowRight, Check, Lock, Play, ShieldAlert } from 'lucide-react';
import { INDUSTRY_ECOSYSTEM, getIndustryById } from '../data/industries';
import { BUSINESS_MODULES } from '../data/modulesCatalog';
import { SUBSCRIPTION_PLANS } from '../data/plans';
import { getReadableFirestoreError, signInWithGoogle } from '../lib/firebase';
import { createWorkspaceFromOnboarding } from '../lib/firestoreService';
import type { BusinessSize, CurrencyCode, Organization, PlanId, WorkspaceType } from '../types/tambeos';

interface AuthOnboardingProps {
  firebaseUser: User | null;
  initialIndustryId?: string;
  initialPlanId?: PlanId;
  onWorkspaceCreated: (org: Organization) => void;
  onEnterPreview: (industryId: string) => void;
  onBackHome: () => void;
}

const COUNTRY_DEFAULTS: Record<string, { currency: CurrencyCode; timezone: string }> = {
  India: { currency: 'INR', timezone: 'Asia/Kolkata' },
  'United States': { currency: 'USD', timezone: 'America/New_York' },
  'United Kingdom': { currency: 'GBP', timezone: 'Europe/London' },
  'United Arab Emirates': { currency: 'AED', timezone: 'Asia/Dubai' },
  Singapore: { currency: 'SGD', timezone: 'Asia/Singapore' },
  Germany: { currency: 'EUR', timezone: 'Europe/Berlin' },
};

export function AuthOnboarding({
  firebaseUser,
  initialIndustryId = 'salon-beauty',
  initialPlanId = 'starter',
  onWorkspaceCreated,
  onEnterPreview,
  onBackHome,
}: AuthOnboardingProps) {
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  // Onboarding wizard state
  const [displayName, setDisplayName] = useState(firebaseUser?.displayName ?? '');
  const [workspaceType, setWorkspaceType] = useState<WorkspaceType>('business');
  const [businessName, setBusinessName] = useState('');
  const [country, setCountry] = useState('India');
  const [industryId, setIndustryId] = useState(initialIndustryId);
  const [businessSize, setBusinessSize] = useState<BusinessSize>('small');
  const [selectedModules, setSelectedModules] = useState<string[]>(() => getIndustryById(initialIndustryId).defaultModules);
  const [planId, setPlanId] = useState<PlanId>(initialPlanId);
  const [startTrial, setStartTrial] = useState(initialPlanId !== 'free');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const activeIndustry = getIndustryById(industryId);

  const handleGoogleLogin = async () => {
    setAuthError(null);
    setSigningIn(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(getReadableFirestoreError(err, 'Unable to complete Google sign-in.'));
    } finally {
      setSigningIn(false);
    }
  };

  const handleIndustryChange = (newId: string) => {
    setIndustryId(newId);
    setSelectedModules(getIndustryById(newId).defaultModules);
  };

  const toggleModule = (modId: string) => {
    setSelectedModules((prev) =>
      prev.includes(modId) ? prev.filter((id) => id !== modId) : [...prev, modId],
    );
  };

  const handleProvision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    setFormError(null);

    if (!displayName.trim() || displayName.trim().length > 120) {
      setFormError('Please enter your full name (1–120 characters).');
      return;
    }
    if (workspaceType === 'business' && (!businessName.trim() || businessName.trim().length > 120)) {
      setFormError('Please enter your organization or shop name (1–120 characters).');
      return;
    }
    if (selectedModules.length === 0) {
      setFormError('Select at least one business module to activate.');
      return;
    }

    setSubmitting(true);
    try {
      const geo = COUNTRY_DEFAULTS[country] ?? COUNTRY_DEFAULTS.India;
      const org = await createWorkspaceFromOnboarding({
        user: firebaseUser,
        displayName: displayName.trim(),
        country,
        currency: geo.currency,
        timezone: geo.timezone,
        workspaceType,
        businessName: workspaceType === 'personal' ? `${displayName.trim()} Personal` : businessName.trim(),
        industryId: workspaceType === 'personal' ? 'personal-freelancer' : industryId,
        businessSize: workspaceType === 'personal' ? 'solo' : businessSize,
        selectedModules,
        planId,
        startTrial: planId !== 'free' && startTrial,
      });
      onWorkspaceCreated(org);
    } catch (err) {
      setFormError(getReadableFirestoreError(err, 'Could not provision workspace. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  if (!firebaseUser) {
    return (
      <main className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12">
        <div className="glass-elevated max-w-md w-full rounded-2xl p-8 space-y-6">
          <div className="space-y-2">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Welcome to TambeOS
            </p>
            <h1 className="font-display text-2xl font-bold text-slate-950 dark:text-white">
              Sign in or create your account
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Sign in with Google to persist your isolated organization workspace in the cloud. No duplicate accounts are created on repeat logins.
            </p>
          </div>

          {authError && (
            <div role="alert" className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-xs text-red-800 dark:text-red-200 break-words">
              {authError}
            </div>
          )}

          <div className="space-y-3">
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={signingIn}
              className="w-full py-3 px-4 rounded-xl bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer os-interactive-btn"
            >
              <Lock className="w-4 h-4" aria-hidden="true" />
              <span>{signingIn ? 'Opening Google Sign-In...' : 'Continue with Google (TambeOS)'}</span>
            </button>

            <button
              type="button"
              onClick={() => onEnterPreview(initialIndustryId)}
              className="w-full py-3 px-4 rounded-xl glass-surface text-slate-900 dark:text-slate-100 text-sm font-medium hover:bg-white dark:hover:bg-slate-900 flex items-center justify-center gap-2 cursor-pointer os-interactive-btn"
            >
              <Play className="w-4 h-4 text-blue-700 dark:text-blue-400" aria-hidden="true" />
              <span>Preview Industry Workspace (Unsaved)</span>
            </button>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 space-y-2">
            <p>
              Unsaved preview lets you explore modules immediately in memory without faking cloud persistence. Sign in with Google when ready to save records to your organization.
            </p>
            <button
              type="button"
              onClick={onBackHome}
              className="text-blue-700 dark:text-blue-400 font-medium hover:underline cursor-pointer"
            >
              Return to TambeOS home
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-3xl mx-auto px-4 sm:px-6 py-10 lg:py-14">
      <form onSubmit={handleProvision} className="glass-elevated rounded-2xl p-6 sm:p-10 space-y-8">
        <div className="space-y-2 border-b border-slate-200 dark:border-slate-800 pb-6">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Smart Workspace Provisioning · Signed in as {firebaseUser.email}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-950 dark:text-white">
            Configure your TambeOS workspace
          </h1>
        </div>

        {formError && (
          <div role="alert" className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-sm text-red-800 dark:text-red-200 break-words">
            {formError}
          </div>
        )}

        {/* Step 1: Profile & Workspace Mode */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label htmlFor="onb-name" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Your Full Name
            </label>
            <input
              id="onb-name"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="e.g. Atharv Tambe"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white os-input-control"
            />
          </div>

          <div>
            <label htmlFor="onb-country" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Country & Primary Currency
            </label>
            <select
              id="onb-country"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white os-input-control"
            >
              {Object.keys(COUNTRY_DEFAULTS).map((c) => (
                <option key={c} value={c}>
                  {c} ({COUNTRY_DEFAULTS[c].currency})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-2">
          <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Workspace Type
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setWorkspaceType('personal')}
              className={`p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                workspaceType === 'personal'
                  ? 'border-blue-700 bg-blue-50/70 dark:bg-blue-950/40 dark:border-blue-500'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <p className="font-semibold text-sm text-slate-950 dark:text-white">Personal / Student / Solo</p>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                Tasks, notes, client gigs. You can add a business workspace later without losing personal data.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setWorkspaceType('business')}
              className={`p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                workspaceType === 'business'
                  ? 'border-blue-700 bg-blue-50/70 dark:bg-blue-950/40 dark:border-blue-500'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <p className="font-semibold text-sm text-slate-950 dark:text-white">Business / Organization</p>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                Isolated tenant organization with industry modules, team permissions, and billing.
              </p>
            </button>
          </div>
        </div>

        {workspaceType === 'business' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="onb-biz" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Business Name
              </label>
              <input
                id="onb-biz"
                type="text"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="e.g. Aura Studio Pune"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label htmlFor="onb-ind" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Industry Blueprint
              </label>
              <select
                id="onb-ind"
                value={industryId}
                onChange={(e) => handleIndustryChange(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
              >
                {INDUSTRY_ECOSYSTEM.map((ind) => (
                  <option key={ind.id} value={ind.id}>{ind.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="onb-size" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Business Size
              </label>
              <select
                id="onb-size"
                value={businessSize}
                onChange={(e) => setBusinessSize(e.target.value as BusinessSize)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
              >
                <option value="solo">Solo (1 person)</option>
                <option value="micro">Micro (2–10 people)</option>
                <option value="small">Small (11–50 people)</option>
                <option value="medium">Medium (51–250 people)</option>
                <option value="enterprise">Enterprise (250+)</option>
              </select>
            </div>
          </div>
        )}

        {workspaceType === 'business' && activeIndustry.sensitiveComplianceNote && (
          <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
            <p className="text-xs text-amber-950 dark:text-amber-200 leading-relaxed">
              {activeIndustry.sensitiveComplianceNote}
            </p>
          </div>
        )}

        {/* Modular Business Builder */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Choose Required Modules ({selectedModules.length} active)
            </span>
            <span className="text-xs text-slate-500">Recommended for {activeIndustry.name}</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {BUSINESS_MODULES.slice(0, 9).map((mod) => {
              const active = selectedModules.includes(mod.id);
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => toggleModule(mod.id)}
                  className={`p-3 rounded-xl border text-left flex items-start gap-2.5 transition-colors cursor-pointer ${
                    active
                      ? 'border-blue-700 bg-blue-50/70 dark:bg-blue-950/40 dark:border-blue-500'
                      : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <Check
                    className={`w-4 h-4 shrink-0 mt-0.5 ${active ? 'text-blue-700 dark:text-blue-400' : 'text-slate-300'}`}
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-xs font-semibold text-slate-900 dark:text-white">{mod.name}</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">{mod.category}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Plan & Trial Selection */}
        <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
          <label htmlFor="onb-plan" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Subscription Plan
          </label>
          <select
            id="onb-plan"
            value={planId}
            onChange={(e) => {
              const next = e.target.value as PlanId;
              setPlanId(next);
              setStartTrial(next !== 'free');
            }}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
          >
            {SUBSCRIPTION_PLANS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} — ₹{p.monthlyInr}/mo ({p.maxCustomers.toLocaleString('en-IN')} records, {p.maxMembers} seats)
              </option>
            ))}
          </select>

          {planId !== 'free' && (
            <label className="flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={startTrial}
                onChange={(e) => setStartTrial(e.target.checked)}
                className="mt-0.5"
              />
              <span>
                Start 30-day free trial (Ends in 30 days · Zero automatic billing; explicit authorization required before any charge; reverts safely to Free if not upgraded).
              </span>
            </label>
          )}
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-3.5 px-6 rounded-xl bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer os-interactive-btn"
        >
          <span>{submitting ? 'Provisioning Workspace...' : 'Configure & Open Dashboard'}</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </form>
    </main>
  );
}
