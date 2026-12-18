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
    title: 'TambeOS (Tambe OS) – Universal Business Operating System',
    description:
      'Discover TambeOS (Tambe OS), an all-in-one business operating system for CRM, invoicing, inventory, projects, and team workflows.',
    keywords:
      'TambeOS, Tambe OS, TambeOS Business Operating System, Tambe OS Business Software, Universal Business Operating System, TambeOS CRM, TambeOS Business Management Software, web OS, GST invoicing, inventory',
    robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    indexable: true,
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt: 'TambeOS (Tambe OS) operations workspace with modular business management tools',
    breadcrumbName: 'Platform',
  },
  industries: {
    path: '/industries',
    title: '43+ Industry Blueprints | TambeOS (Tambe OS)',
    description:
      'Explore TambeOS (Tambe OS) workspaces tailored for salons, clinics, agencies, retail stores, and factories with cross-module workflows.',
    keywords:
      'TambeOS, Tambe OS, Tambe OS Business Software, business management software, salon software, clinic management, agency CRM, retail POS',
    robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    indexable: true,
    ogImage: SALON_OG_IMAGE,
    ogImageAlt: 'TambeOS (Tambe OS) industry workspace templates for salons, clinics, and service operators',
    breadcrumbName: 'Industries',
  },
  pricing: {
    path: '/pricing',
    title: 'Plans & Pricing (₹0–₹2,499) | TambeOS (Tambe OS)',
    description:
      'Compare TambeOS (Tambe OS) Free, Basic, Starter, Professional, and Enterprise plans with multi-currency billing and a 30-day free trial.',
    keywords:
      'TambeOS pricing, Tambe OS plans, TambeOS Business Management Software, free CRM India, GST invoicing pricing, multi-currency SaaS',
    robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    indexable: true,
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt: 'TambeOS (Tambe OS) subscription plans from ₹0 Forever to Enterprise',
    breadcrumbName: 'Pricing',
  },
  lab: {
    path: '/lab',
    title: 'Innovation Lab & Architecture | TambeOS (Tambe OS)',
    description:
      'Inspect the TambeOS (Tambe OS) Relationship Graph, Dashboard Builder, JSON/CSV Data Portability layer, and tenant isolation model.',
    keywords:
      'TambeOS Innovation Lab, Tambe OS architecture, TambeOS Business Operating System, data portability, relationship graph, dashboard builder',
    robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    indexable: true,
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt: 'TambeOS (Tambe OS) Innovation Lab system topology and dashboard composition preview',
    breadcrumbName: 'Innovation Lab',
  },
  support: {
    path: '/support',
    title: 'Security, Continuity & Docs | TambeOS (Tambe OS)',
    description:
      'Review TambeOS (Tambe OS) multi-tenant data isolation, immutable audit logs, JSON/CSV portability exports, and sector privacy guidance.',
    keywords:
      'TambeOS security, Tambe OS support, multi-tenant isolation, audit logs, JSON portability export, TambeOS documentation',
    robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    indexable: true,
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt: 'TambeOS (Tambe OS) tenant isolation and business continuity documentation',
    breadcrumbName: 'Support & Security',
  },
  auth: {
    path: '/auth',
    title: 'Sign In & Workspace Setup | TambeOS (Tambe OS)',
    description:
      'Sign in with Google or launch an unsaved preview to provision your isolated TambeOS (Tambe OS) personal or business workspace.',
    keywords: 'TambeOS login, Tambe OS onboarding, create workspace',
    robots: 'noindex, nofollow, noarchive',
    indexable: false,
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt: 'TambeOS account sign-in and workspace setup',
    breadcrumbName: 'Onboarding',
  },
  workspace: {
    path: '/app',
    title: 'Workspace Console | TambeOS (Tambe OS)',
    description:
      'TambeOS (Tambe OS) multi-tenant operational console for CRM, projects, GST invoicing, inventory, appointments, and workflows.',
    keywords: 'TambeOS workspace, Tambe OS dashboard, business operating system console',
    robots: 'noindex, nofollow, noarchive',
    indexable: false,
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt: 'TambeOS interactive workspace console',
    breadcrumbName: 'Workspace',
  },
  'not-found': {
    path: '/404',
    title: 'Page Not Found (404) | TambeOS (Tambe OS)',
    description:
      'The requested TambeOS (Tambe OS) page could not be found. Return to the main platform, industry blueprints, or pricing overview.',
    keywords: 'TambeOS 404, Tambe OS page not found',
    robots: 'noindex, nofollow, noarchive',
    indexable: false,
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt: 'TambeOS page not found notice',
    breadcrumbName: 'Not Found',
  },
};

export const PUBLIC_INDEXABLE_ROUTES: ReadonlyArray<Exclude<AppRoute, 'auth' | 'workspace' | 'not-found'>> = [
  'landing',
  'industries',
  'pricing',
  'lab',
  'support',
];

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
    alternateName: 'Tambe OS',
    url: `${SEO_BASE_URL}/`,
    logo: `${SEO_BASE_URL}/favicon.svg`,
    description:
      'Universal Business Operating System unifying CRM, projects, GST invoicing, inventory, appointments, and cross-module workflows across 43+ industries.',
  };

  const websiteNode = {
    '@type': 'WebSite',
    '@id': `${SEO_BASE_URL}/#website`,
    name: 'TambeOS',
    alternateName: 'Tambe OS',
    url: `${SEO_BASE_URL}/`,
    publisher: { '@id': `${SEO_BASE_URL}/#organization` },
  };

  const webAppNode = {
    '@type': 'WebApplication',
    '@id': `${SEO_BASE_URL}/#webapp`,
    name: 'TambeOS',
    alternateName: 'Tambe OS',
    url: `${SEO_BASE_URL}/`,
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'All',
    browserRequirements: 'Requires JavaScript. Requires HTML5.',
    screenshot: DEFAULT_OG_IMAGE,
    publisher: { '@id': `${SEO_BASE_URL}/#organization` },
    description:
      'TambeOS (Tambe OS) is a universal business operating system unifying CRM, project tracking, GST invoicing, inventory, appointments, workflows, and portable exports.',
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
    alternateName: 'Tambe OS',
    url: `${SEO_BASE_URL}/`,
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web',
    publisher: { '@id': `${SEO_BASE_URL}/#organization` },
    description:
      'Unified multi-tenant business management software combining TambeOS CRM, projects, invoicing, inventory, appointments, workflows, and JSON/CSV portability.',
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
            text: 'No. TambeOS (Tambe OS) displays exact trial start and expiration dates and never charges without explicit authorization. When a trial ends without upgrading, your workspace smoothly preserves all records on the Free tier.',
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

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeHtmlText(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * Generates route-specific static HTML from built Vite index.html so non-JS
 * crawlers visiting /industries, /pricing, /lab, or /support receive exact
 * route metadata, canonicals, JSON-LD, and semantic noscript fallback while
 * preserving the single Google verification meta tag and hashed assets.
 */
export function injectRouteSeoIntoHtml(baseHtml: string, route: AppRoute): string {
  const meta = getRouteSeoMeta(route);
  const ldJson = JSON.stringify(buildStructuredDataGraph(meta)).replace(/<\/script/gi, '<\\/script');

  let html = baseHtml;
  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtmlText(meta.title)}</title>`);
  html = html.replace(
    /<meta\s+name="description"[\s\S]*?\/>/i,
    `<meta name="description" content="${escapeHtmlAttr(meta.description)}" />`,
  );
  html = html.replace(
    /<meta\s+name="keywords"[\s\S]*?\/>/i,
    `<meta name="keywords" content="${escapeHtmlAttr(meta.keywords)}" />`,
  );
  html = html.replace(
    /<meta\s+name="robots"[\s\S]*?\/>/i,
    `<meta name="robots" content="${escapeHtmlAttr(meta.robots)}" />`,
  );
  html = html.replace(
    /<link\s+rel="canonical"[\s\S]*?\/>/i,
    `<link rel="canonical" href="${escapeHtmlAttr(meta.canonicalUrl)}" />`,
  );
  html = html.replace(
    /<meta\s+property="og:url"[\s\S]*?\/>/i,
    `<meta property="og:url" content="${escapeHtmlAttr(meta.canonicalUrl)}" />`,
  );
  html = html.replace(
    /<meta\s+property="og:title"[\s\S]*?\/>/i,
    `<meta property="og:title" content="${escapeHtmlAttr(meta.title)}" />`,
  );
  html = html.replace(
    /<meta\s+property="og:description"[\s\S]*?\/>/i,
    `<meta property="og:description" content="${escapeHtmlAttr(meta.description)}" />`,
  );
  html = html.replace(
    /<meta\s+property="og:image"[\s\S]*?\/>/i,
    `<meta property="og:image" content="${escapeHtmlAttr(meta.ogImage)}" />`,
  );
  html = html.replace(
    /<meta\s+property="og:image:alt"[\s\S]*?\/>/i,
    `<meta property="og:image:alt" content="${escapeHtmlAttr(meta.ogImageAlt)}" />`,
  );
  html = html.replace(
    /<meta\s+name="twitter:title"[\s\S]*?\/>/i,
    `<meta name="twitter:title" content="${escapeHtmlAttr(meta.title)}" />`,
  );
  html = html.replace(
    /<meta\s+name="twitter:description"[\s\S]*?\/>/i,
    `<meta name="twitter:description" content="${escapeHtmlAttr(meta.description)}" />`,
  );
  html = html.replace(
    /<meta\s+name="twitter:image"[\s\S]*?\/>/i,
    `<meta name="twitter:image" content="${escapeHtmlAttr(meta.ogImage)}" />`,
  );
  html = html.replace(
    /<script\s+type="application\/ld\+json"\s+data-tambeos-ld="true">[\s\S]*?<\/script>/i,
    `<script type="application/ld+json" data-tambeos-ld="true">${ldJson}</script>`,
  );
  html = html.replace(
    /<noscript>[\s\S]*?<\/noscript>/i,
    `<noscript>
      <main style="max-width:720px;margin:2rem auto;padding:1.5rem;font-family:system-ui,sans-serif;line-height:1.6">
        <h1>${escapeHtmlText(meta.title)}</h1>
        <p>${escapeHtmlText(meta.description)}</p>
        <p>TambeOS (Tambe OS) is a universal business operating system unifying CRM, projects, GST invoicing, inventory, appointments, HR, and cross-module workflows across 43+ industry blueprints—with multi-tenant isolation and JSON/CSV portability exports.</p>
        <nav aria-label="Primary links">
          <a href="/">Platform</a> ·
          <a href="/industries">43+ Industry Blueprints</a> ·
          <a href="/pricing">Pricing (₹0–₹2,499/mo)</a> ·
          <a href="/lab">Innovation Lab</a> ·
          <a href="/support">Security &amp; Support</a>
        </nav>
      </main>
    </noscript>`,
  );

  return html;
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
