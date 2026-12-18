import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const sitemap = fs.readFileSync(path.resolve(rootDir, 'public/sitemap.xml'), 'utf8');
const robots = fs.readFileSync(path.resolve(rootDir, 'public/robots.txt'), 'utf8');
const headers = fs.readFileSync(path.resolve(rootDir, 'public/_headers'), 'utf8');
const netlifyToml = fs.readFileSync(path.resolve(rootDir, 'netlify.toml'), 'utf8');

test('sitemap.xml contains valid XML structure and only public canonical indexable URLs', () => {
  assert.match(sitemap, /^<\?xml version="1\.0" encoding="UTF-8"\?>/);
  assert.match(sitemap, /<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/);

  const locs = Array.from(sitemap.matchAll(/<loc>(.*?)<\/loc>/g)).map((m) => m[1]);
  assert.deepEqual(locs, [
    'https://tambeos.netlify.app/',
    'https://tambeos.netlify.app/industries',
    'https://tambeos.netlify.app/pricing',
    'https://tambeos.netlify.app/lab',
    'https://tambeos.netlify.app/support',
  ]);

  // Never include private routes or parameter URLs
  for (const url of locs) {
    assert.doesNotMatch(url, /\/app|\/auth|\/admin|\?autostart/);
    assert.match(url, /^https:\/\/tambeos\.netlify\.app\//);
  }
});

test('robots.txt allows public routes/assets, disallows private routes, and links sitemap', () => {
  assert.match(robots, /User-agent:\s*\*/);
  assert.match(robots, /Allow:\s*\/assets\//);
  assert.match(robots, /Allow:\s*\/og\//);
  assert.match(robots, /Disallow:\s*\/app/);
  assert.match(robots, /Disallow:\s*\/auth/);
  assert.match(robots, /Disallow:\s*\/admin/);
  assert.match(robots, /Sitemap:\s*https:\/\/tambeos\.netlify\.app\/sitemap\.xml/);
  assert.ok(fs.existsSync(path.resolve(rootDir, 'public/og/tambeos-hero.jpg')));
});

test('Netlify security headers and netlify.toml enforce CSP, HSTS, frame protection, COOP popup allowance, and noindex on private paths', () => {
  for (const doc of [headers, netlifyToml]) {
    assert.match(doc, /Content-Security-Policy/);
    assert.match(doc, /frame-ancestors 'none'/);
    assert.match(doc, /Strict-Transport-Security/);
    assert.match(doc, /Cross-Origin-Opener-Policy:\s*same-origin-allow-popups|Cross-Origin-Opener-Policy\s*=\s*"same-origin-allow-popups"/);
    assert.match(doc, /X-Robots-Tag/);
    assert.match(doc, /noindex, nofollow/);
  }
});
