import { SUBSCRIPTION_PLANS } from '../data/plans';

export type AppRoute =
  | 'landing'
  | 'industries'
  | 'pricing'
  | 'lab'
  | 'support'
  | 'auth'
  | 'workspace'
  | 'not-found';

export const SEO_BASE_URL = 'https://tambeos.netlify.app';
export const DEFAULT_OG_IMAGE = `${SEO_BASE_URL}/src/assets/images/hero_tambeos_workspace_1797421948543.jpg`;
export const SALON_OG_IMAGE = `${SEO_BASE_URL}/src/assets/images/industry_salon_studio_1797421948979.jpg`;

export const ROUTE_PATHS: Record<Exclude<AppRoute, 'not-found'>, string> = {
  landing: '/',
  industries: '/industries',
  pricing: '/pricing',
  lab: '/lab',
  support: '/support',
  auth: '/auth',
  workspace: '/app',
};

export interface RouteSeoMeta {
  route: AppRoute;
  path: string;
  canonicalUrl: string;
  title: string;
  description: string;
  robots: string;
  indexable: boolean;
  ogImage: string;
  ogImageAlt: string;
  breadcrumbName: string;
}

const ROUTE_SEO_CONFIG: Record<AppRoute, Omit<RouteSeoMeta, 'route' | 'canonicalUrl'>> = {
  landing: {
    path: '/',
    title: 'TambeOS – Universal Business Operating System',
    description:
      'Unify CRM, projects, GST invoicing, inventory, appointments, and workflows in one adaptive workspace. Start free at ₹0 with 43+ industry blueprints.',
    robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    indexable: true,
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt: 'TambeOS Bengaluru operations workspace with modular business tools',
    breadcrumbName: 'Platform',
  },
  industries: {
    path: '/industries',
    title: '43+ Industry Blueprints | TambeOS',
    description:
      'Explore TambeOS workspaces adapted for salons, clinics, agencies, retail stores, and factories with tailored terminology and cross-module workflows.',
    robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    indexable: true,
    ogImage: SALON_OG_IMAGE,
    ogImageAlt: 'TambeOS industry workspace templates for salons, clinics, and service operators',
    breadcrumbName: 'Industries',
  },
  pricing: {
    path: '/pricing',
    title: 'Plans & India-First Pricing (₹0–₹2,499) | TambeOS',
    description:
      'Compare TambeOS Free, Basic, Starter, Professional, and Enterprise plans with multi-currency billing and a 30-day free trial with zero auto-charge.',
    robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    indexable: true,
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt: 'TambeOS transparent subscription tiers from ₹0 Forever to Enterprise',
    breadcrumbName: 'Pricing',
  },
  lab: {
    path: '/lab',
    title: 'TambeOS Innovation Lab | Architecture & Prototypes',
    description:
      'Inspect the TambeOS Relationship Graph, Dashboard Builder, Data Portability layer, and strict tenant security architecture.',
    robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    indexable: true,
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt: 'TambeOS Innovation Lab system topology and dashboard composition preview',
    breadcrumbName: 'Innovation Lab',
  },
  support: {
    path: '/support',
    title: 'Security, Continuity & Support Docs | TambeOS',
    description:
      'Review TambeOS multi-tenant data isolation, immutable audit trails, JSON/CSV portability exports, and regulated industry guidance.',
    robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    indexable: true,
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt: 'TambeOS tenant isolation and business continuity documentation',
    breadcrumbName: 'Support & Security',
  },
  auth: {
    path: '/auth',
    title: 'Sign In & Workspace Onboarding | TambeOS',
    description:
      'Sign in with Google or launch an unsaved preview to provision your isolated TambeOS personal or business workspace.',
    robots: 'noindex, nofollow, noarchive',
    indexable: false,
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt: 'TambeOS account sign-in and workspace setup',
    breadcrumbName: 'Onboarding',
  },
  workspace: {
    path: '/app',
    title: 'Workspace Console | TambeOS',
    description:
      'TambeOS multi-tenant operational console for CRM, projects, GST invoicing, inventory, appointments, and workflows.',
    robots: 'noindex, nofollow, noarchive',
    indexable: false,
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt: 'TambeOS interactive workspace console',
    breadcrumbName: 'Workspace',
  },
  'not-found': {
    path: '/404',
    title: 'Page Not Found (404) | TambeOS',
    description:
      'The requested TambeOS page could not be found. Return to the main platform, industry blueprints, or pricing overview.',
    robots: 'noindex, nofollow, noarchive',
    indexable: false,
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt: 'TambeOS page not found notice',
    breadcrumbName: 'Not Found',
  },
};

export function normalizeRoutePath(pathname: string): string {
  const cleaned = pathname.trim().replace(/\/+$/, '');
  if (!cleaned || cleaned === '/index.html') return '/';
  return cleaned.toLowerCase();
}

export function resolveRouteFromLocation(pathname: string, search = ''): AppRoute {
  const params = new URLSearchParams(search);
  if (params.get('autostart') === '1') return 'workspace';

  const normalized = normalizeRoutePath(pathname);
  if (normalized === '/') return 'landing';
  if (normalized === '/industries') return 'industries';
  if (normalized === '/pricing') return 'pricing';
  if (normalized === '/lab') return 'lab';
  if (normalized === '/support') return 'support';
  if (normalized === '/auth') return 'auth';
  if (normalized === '/app') return 'workspace';
  return 'not-found';
}

export function getRouteSeoMeta(route: AppRoute, options?: { isPreviewQuery?: boolean }): RouteSeoMeta {
  const base = ROUTE_SEO_CONFIG[route];
  const isPreviewQuery = Boolean(options?.isPreviewQuery);
  const robots = isPreviewQuery || !base.indexable ? 'noindex, nofollow, noarchive' : base.robots;
  const canonicalUrl = route === 'not-found' ? `${SEO_BASE_URL}/` : `${SEO_BASE_URL}${base.path === '/' ? '/' : base.path}`;
  return {
    route,
    ...base,
    robots,
    canonicalUrl,
  };
}

export function buildStructuredDataGraph(meta: RouteSeoMeta): Record<string, unknown> {
  const organizationNode = {
    '@type': 'Organization',
    '@id': `${SEO_BASE_URL}/#organization`,
    name: 'TambeOS',
    url: `${SEO_BASE_URL}/`,
    logo: `${SEO_BASE_URL}/favicon.svg`,
    description:
      'Universal Business Operating System built for individuals, freelancers, small businesses, and enterprises across 43+ verticals.',
  };

  const websiteNode = {
    '@type': 'WebSite',
    '@id': `${SEO_BASE_URL}/#website`,
    name: 'TambeOS',
    url: `${SEO_BASE_URL}/`,
    publisher: { '@id': `${SEO_BASE_URL}/#organization` },
  };

  const softwareNode = {
    '@type': 'SoftwareApplication',
    '@id': `${SEO_BASE_URL}/#software`,
    name: 'TambeOS',
    url: `${SEO_BASE_URL}/`,
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web',
    description:
      'Unified multi-tenant business operating system combining CRM, projects, invoicing, inventory, appointments, workflows, and portable exports.',
    offers: SUBSCRIPTION_PLANS.map((plan) => ({
      '@type': 'Offer',
      name: `${plan.name} Plan`,
      price: String(plan.monthlyInr),
      priceCurrency: 'INR',
      availability: 'https://schema.org/OnlineOnly',
      url: `${SEO_BASE_URL}/pricing`,
    })),
  };

  const breadcrumbItems: Array<Record<string, unknown>> = [
    {
      '@type': 'ListItem',
      position: 1,
      name: 'Platform',
      item: `${SEO_BASE_URL}/`,
    },
  ];

  if (meta.route !== 'landing' && meta.route !== 'not-found') {
    breadcrumbItems.push({
      '@type': 'ListItem',
      position: 2,
      name: meta.breadcrumbName,
      item: meta.canonicalUrl,
    });
  }

  const graph: Array<Record<string, unknown>> = [
    organizationNode,
    websiteNode,
    softwareNode,
    {
      '@type': meta.route === 'industries' ? 'CollectionPage' : 'WebPage',
      '@id': `${meta.canonicalUrl}#webpage`,
      url: meta.canonicalUrl,
      name: meta.title,
      description: meta.description,
      isPartOf: { '@id': `${SEO_BASE_URL}/#website` },
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: breadcrumbItems,
    },
  ];

  if (meta.route === 'pricing' || meta.route === 'support') {
    graph.push({
      '@type': 'FAQPage',
      mainEntity: [
        {
          '@type': 'Question',
          name: 'Does the 30-day free trial automatically charge a credit card?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'No. TambeOS displays exact trial start and expiration dates and never charges without explicit authorization. When a trial ends without upgrading, your workspace smoothly preserves all records on the Free tier.',
          },
        },
        {
          '@type': 'Question',
          name: 'How is tenant data isolated across businesses?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Every organization stores customers, tasks, invoices, inventory, appointments, workflows, tickets, and audit logs beneath an isolated organization path enforced by database security rules.',
          },
        },
        {
          '@type': 'Question',
          name: 'Can I export my business data out of TambeOS?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Yes. Authorized workspace owners can download a versioned JSON portability bundle (tambeos-portability-v1) or CSV exports at any time on any plan.',
          },
        },
      ],
    });
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
}

function upsertMetaTag(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertLinkTag(rel: string, href: string): void {
  let el = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

export function applyRouteSeo(route: AppRoute, options?: { isPreviewQuery?: boolean }): RouteSeoMeta {
  const meta = getRouteSeoMeta(route, options);
  if (typeof document === 'undefined') return meta;

  document.title = meta.title;
  upsertMetaTag('name', 'description', meta.description);
  upsertMetaTag('name', 'robots', meta.robots);

  if (route === 'not-found') {
    const existingCanonical = document.head.querySelector('link[rel="canonical"]');
    if (existingCanonical) existingCanonical.remove();
  } else {
    upsertLinkTag('canonical', meta.canonicalUrl);
  }

  upsertMetaTag('property', 'og:type', 'website');
  upsertMetaTag('property', 'og:site_name', 'TambeOS');
  upsertMetaTag('property', 'og:url', meta.canonicalUrl);
  upsertMetaTag('property', 'og:title', meta.title);
  upsertMetaTag('property', 'og:description', meta.description);
  upsertMetaTag('property', 'og:image', meta.ogImage);
  upsertMetaTag('property', 'og:image:alt', meta.ogImageAlt);

  upsertMetaTag('name', 'twitter:card', 'summary_large_image');
  upsertMetaTag('name', 'twitter:title', meta.title);
  upsertMetaTag('name', 'twitter:description', meta.description);
  upsertMetaTag('name', 'twitter:image', meta.ogImage);

  let jsonLdScript = document.head.querySelector<HTMLScriptElement>('script[data-tambeos-ld="true"]');
  if (!jsonLdScript) {
    const existing = document.head.querySelector<HTMLScriptElement>('script[type="application/ld+json"]');
    jsonLdScript = existing ?? document.createElement('script');
    jsonLdScript.type = 'application/ld+json';
    jsonLdScript.setAttribute('data-tambeos-ld', 'true');
    if (!jsonLdScript.parentElement) {
      document.head.appendChild(jsonLdScript);
    }
  }
  jsonLdScript.textContent = JSON.stringify(buildStructuredDataGraph(meta));

  return meta;
}
