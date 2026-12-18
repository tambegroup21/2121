import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SEO_BASE_URL,
  buildStructuredDataGraph,
  getRouteSeoMeta,
  normalizeRoutePath,
  resolveRouteFromLocation,
} from './seo';

test('normalizeRoutePath strips trailing slashes and case drift cleanly', () => {
  assert.equal(normalizeRoutePath('/'), '/');
  assert.equal(normalizeRoutePath(''), '/');
  assert.equal(normalizeRoutePath('/index.html'), '/');
  assert.equal(normalizeRoutePath('/Pricing/'), '/pricing');
  assert.equal(normalizeRoutePath('/industries///'), '/industries');
});

test('resolveRouteFromLocation maps public, private, preview, and unknown 404 routes accurately', () => {
  assert.equal(resolveRouteFromLocation('/'), 'landing');
  assert.equal(resolveRouteFromLocation('/pricing/'), 'pricing');
  assert.equal(resolveRouteFromLocation('/industries'), 'industries');
  assert.equal(resolveRouteFromLocation('/lab'), 'lab');
  assert.equal(resolveRouteFromLocation('/support'), 'support');
  assert.equal(resolveRouteFromLocation('/auth'), 'auth');
  assert.equal(resolveRouteFromLocation('/app'), 'workspace');
  assert.equal(resolveRouteFromLocation('/', '?autostart=1'), 'workspace');
  assert.equal(resolveRouteFromLocation('/unknown-nonexistent-page'), 'not-found');
});

test('indexable routes produce unique canonicals and non-empty 30-160 metadata; private/404/preview force noindex', () => {
  const publicRoutes = ['landing', 'industries', 'pricing', 'lab', 'support'] as const;
  const seenTitles = new Set<string>();
  const seenDescriptions = new Set<string>();

  for (const r of publicRoutes) {
    const meta = getRouteSeoMeta(r);
    assert.equal(meta.indexable, true);
    assert.match(meta.robots, /^index, follow/);
    assert.ok(meta.canonicalUrl.startsWith(SEO_BASE_URL));
    assert.ok(meta.title.length >= 25 && meta.title.length <= 65, `Title length for ${r}: ${meta.title.length}`);
    assert.ok(meta.description.length >= 100 && meta.description.length <= 165, `Desc length for ${r}: ${meta.description.length}`);
    assert.ok(meta.keywords.includes('Tambe OS'), `Keywords missing Tambe OS for ${r}`);
    assert.equal(seenTitles.has(meta.title), false);
    assert.equal(seenDescriptions.has(meta.description), false);
    seenTitles.add(meta.title);
    seenDescriptions.add(meta.description);
  }

  for (const privateRoute of ['auth', 'workspace', 'not-found'] as const) {
    const meta = getRouteSeoMeta(privateRoute);
    assert.equal(meta.indexable, false);
    assert.match(meta.robots, /noindex, nofollow/);
  }

  const previewLanding = getRouteSeoMeta('landing', { isPreviewQuery: true });
  assert.match(previewLanding.robots, /noindex, nofollow/);
});

test('structured data JSON-LD includes Organization, WebSite, WebApplication named Tambe OS, SoftwareApplication, and accurate INR pricing', () => {
  const pricingMeta = getRouteSeoMeta('pricing');
  const graphDoc = buildStructuredDataGraph(pricingMeta);
  const graph = graphDoc['@graph'] as Array<Record<string, unknown>>;
  const types = graph.map((n) => n['@type']);
  assert.ok(types.includes('Organization'));
  assert.ok(types.includes('WebSite'));
  assert.ok(types.includes('WebApplication'));
  assert.ok(types.includes('SoftwareApplication'));
  assert.ok(types.includes('BreadcrumbList'));
  assert.ok(types.includes('FAQPage'));

  const webApp = graph.find((n) => n['@type'] === 'WebApplication');
  assert.ok(webApp);
  assert.equal(webApp.name, 'Tambe OS');
  assert.equal(webApp.operatingSystem, 'All');

  const sw = graph.find((n) => n['@type'] === 'SoftwareApplication');
  assert.ok(sw);
  const offers = sw.offers as Array<{ price: string; priceCurrency: string }>;
  assert.equal(offers[0].price, '0');
  assert.equal(offers[0].priceCurrency, 'INR');
});
