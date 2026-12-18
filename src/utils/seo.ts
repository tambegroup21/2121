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
export const DEFAULT_OG_IMAGE = `${SEO_BASE_URL}/og/tambeos-hero.jpg`;
export const SALON_OG_IMAGE = `${SEO_BASE_URL}/og/tambeos-salon.jpg`;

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
  keywords: string;
  robots: string;
  indexable: boolean;
  ogImage: string;
  ogImageAlt: string;
  breadcrumbName: string;
}

const ROUTE_SEO_CONFIG: Record<AppRoute, Omit<RouteSeoMeta, 'route' | 'canonicalUrl'>> = {
  landing: {
    path: '/',
    title: 'Tambe OS (TambeOS) – Universal Web Operating System',
    description:
      'Tambe OS (TambeOS) is a web-based operating system unifying CRM, projects, GST invoicing, inventory, appointments, and workflows—start free at ₹0.',
    keywords:
      'Tambe OS, TambeOS, web OS, web-based operating system, universal business operating system, cloud workspace, CRM, invoicing, inventory, project management',
    robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    indexable: true,
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt: 'Tambe OS operations workspace with modular business tools',
    breadcrumbName: 'Platform',
  },
  industries: {
    path: '/industries',
    title: '43+ Industry Blueprints | Tambe OS',
    description:
      'Explore Tambe OS workspaces adapted for salons, clinics, agencies, retail stores, and factories with tailored terminology and cross-module workflows.',
    keywords: 'Tambe OS industries, business OS templates, salon software, clinic management, agency CRM, retail POS, India SMB software',
    robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    indexable: true,
    ogImage: SALON_OG_IMAGE,
    ogImageAlt: 'Tambe OS industry workspace templates for salons, clinics, and service operators',
    breadcrumbName: 'Industries',
  },
  pricing: {
    path: '/pricing',
    title: 'Plans & India-First Pricing (₹0–₹2,499) | Tambe OS',
    description:
      'Compare Tambe OS Free, Basic, Starter, Professional, and Enterprise plans with multi-currency billing and a 30-day free trial with zero auto-charge.',
    keywords: 'Tambe OS pricing, TambeOS plans, free business software India, GST invoicing pricing, multi-currency SaaS plans',
    robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    indexable: true,
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt: 'Tambe OS transparent subscription tiers from ₹0 Forever to Enterprise',
    breadcrumbName: 'Pricing',
  },
  lab: {
    path: '/lab',
    title: 'Tambe OS Innovation Lab | Architecture & Prototypes',
    description:
      'Inspect the Tambe OS Relationship Graph, Dashboard Builder, Data Portability layer, and strict tenant security architecture.',
    keywords: 'Tambe OS Innovation Lab, web OS architecture, data portability, relationship graph, dashboard builder',
    robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    indexable: true,
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt: 'Tambe OS Innovation Lab system topology and dashboard composition preview',
    breadcrumbName: 'Innovation Lab',
  },
  support: {
    path: '/support',
    title: 'Security, Continuity & Support Docs | Tambe OS',
    description:
      'Review Tambe OS multi-tenant data isolation, immutable audit trails, JSON/CSV portability exports, and regulated industry guidance.',
    keywords: 'Tambe OS security, multi-tenant isolation, audit logs, JSON portability export, TambeOS documentation',
    robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    indexable: true,
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt: 'Tambe OS tenant isolation and business continuity documentation',
    breadcrumbName: 'Support & Security',
  },
  auth: {
    path: '/auth',
    title: 'Sign In & Workspace Onboarding | Tambe OS',
    description:
      'Sign in with Google or launch an unsaved preview to provision your isolated Tambe OS personal or business workspace.',
    keywords: 'Tambe OS login, TambeOS onboarding, create workspace',
    robots: 'noindex, nofollow, noarchive',
    indexable: false,
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt: 'Tambe OS account sign-in and workspace setup',
    breadcrumbName: 'Onboarding',
  },
  workspace: {
    path: '/app',
    title: 'Workspace Console | Tambe OS',
    description:
      'Tambe OS multi-tenant operational console for CRM, projects, GST invoicing, inventory, appointments, and workflows.',
    keywords: 'Tambe OS workspace, TambeOS dashboard, web operating system console',
    robots: 'noindex, nofollow, noarchive',
    indexable: false,
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt: 'Tambe OS interactive workspace console',
    breadcrumbName: 'Workspace',
  },
  'not-found': {
    path: '/404',
    title: 'Page Not Found (404) | Tambe OS',
    description:
      'The requested Tambe OS page could not be found. Return to the main platform, industry blueprints, or pricing overview.',
    keywords: 'Tambe OS 404, page not found',
    robots: 'noindex, nofollow, noarchive',
    indexable: false,
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt: 'Tambe OS page not found notice',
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
    name: 'Tambe OS',
    alternateName: 'TambeOS',
    url: `${SEO_BASE_URL}/`,
    logo: `${SEO_BASE_URL}/favicon.svg`,
    description:
      'Web-based universal business operating system built for individuals, freelancers, small businesses, and enterprises across 43+ verticals.',
  };

  const websiteNode = {
    '@type': 'WebSite',
    '@id': `${SEO_BASE_URL}/#website`,
    name: 'Tambe OS',
    alternateName: 'TambeOS',
    url: `${SEO_BASE_URL}/`,
    publisher: { '@id': `${SEO_BASE_URL}/#organization` },
  };

  const webAppNode = {
    '@type': 'WebApplication',
    '@id': `${SEO_BASE_URL}/#webapp`,
    name: 'Tambe OS',
    alternateName: 'TambeOS',
    url: `${SEO_BASE_URL}/`,
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'All',
    browserRequirements: 'Requires JavaScript. Requires HTML5.',
    screenshot: DEFAULT_OG_IMAGE,
    description:
      'Tambe OS is a web-based operating system unifying CRM, project tracking, GST invoicing, inventory, appointments, workflows, and portable exports.',
    offers: {
      '@type': 'Offer',
      name: 'Free Plan',
      price: '0',
      priceCurrency: 'INR',
      availability: 'https://schema.org/OnlineOnly',
      url: `${SEO_BASE_URL}/pricing`,
    },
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
    webAppNode,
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
  upsertMetaTag('name', 'keywords', meta.keywords);
  upsertMetaTag('name', 'robots', meta.robots);

  if (route === 'not-found') {
    const existingCanonical = document.head.querySelector('link[rel="canonical"]');
    if (existingCanonical) existingCanonical.remove();
  } else {
    upsertLinkTag('canonical', meta.canonicalUrl);
  }

  upsertMetaTag('property', 'og:type', 'website');
  upsertMetaTag('property', 'og:site_name', 'Tambe OS');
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
