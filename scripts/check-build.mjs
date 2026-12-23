import { access, readFile, readdir, mkdir, writeFile } from 'node:fs/promises';
import { resolve, relative, sep } from 'node:path';
import assert from 'node:assert/strict';
import { parseDocument } from 'htmlparser2';
import {exportContent} from './content-export.mjs';
import {REVIEWED_REDIRECTS} from '../src/content/routes.mjs';
import { operations } from '../src/data/digital-operations.ts';
const root = resolve('.vercel/output/static');
async function walk(dir) {
  const files = [];
  for (const item of await readdir(dir, { withFileTypes: true })) {
    const path = resolve(dir, item.name);
    if (item.isDirectory()) files.push(...await walk(path));
    else if (item.name.endsWith('.html')) files.push(path);
  }
  return files;
}
function elements(node) { return [node, ...(node.children ?? []).flatMap(elements)]; }
function text(node) { return node.type === 'text' ? node.data : node.name === 'br' ? ' ' : (node.children ?? []).map(text).join(''); }
const pages = new Map();
const expectedRobots = process.env.PUBLIC_SITE_INDEXABLE === 'true' ? 'index,follow' : 'noindex,nofollow';
for (const file of await walk(root)) {
  const path = '/' + relative(root, file).split(sep).join('/').replace(/index\.html$/, '').replace(/\/$/, '');
  pages.set(path, elements(parseDocument(await readFile(file, 'utf8'))));
}
const titles = new Set(), descriptions = new Set(), canonicals = new Set();
for (const [path, nodes] of pages) {
  const tag = name => nodes.filter(n => n.name === name);
  const meta = name => tag('meta').find(n => n.attribs.name === name)?.attribs.content;
  assert.equal(tag('h1').length, 1, `${path}: one H1`);
  assert.equal(meta('robots'), path === '/404.html' ? 'noindex,nofollow' : expectedRobots, `${path}: robots mode`);
  const title = text(tag('title')[0]);
  assert.ok(title && !titles.has(title), `${path}: unique title`); titles.add(title);
  const description = meta('description');
  assert.ok(description && !descriptions.has(description), `${path}: unique description`); descriptions.add(description);
  const canonical = tag('link').find(n => n.attribs.rel === 'canonical')?.attribs.href;
  // Astro's static 404 uses /404 internally, served as /404.html.
  assert.equal(canonical, 'https://www.islahwebservice.com' + (path === '/404.html' ? '/404' : path), `${path}: canonical`);
  assert.ok(!canonicals.has(canonical), `${path}: duplicate canonical ${canonical}`); canonicals.add(canonical);
  assert.ok(tag('script').some(n => n.attribs.type === 'application/ld+json'), `${path}: schema`);
  for (const script of tag('script').filter(n => n.attribs.type === 'application/ld+json')) {
    const schema = JSON.parse(text(script)); assert.equal(schema['@context'], 'https://schema.org');
    if (schema['@graph']) {
      const graph = schema['@graph'];
      assert.ok(graph.some(node => node['@type'] === 'Organization'), `${path}: organization schema`);
      assert.ok(graph.some(node => node['@type'] === 'WebSite'), `${path}: website schema`);
      assert.ok(graph.some(node => node['@type'] === 'WebPage' && node.url === canonical), `${path}: webpage schema canonical`);
      if (['/b2b-prospect-research', '/contact-enrichment', '/email-infrastructure', '/cold-email-marketing', '/campaign-management', '/appointment-setting', ...operations.map(item => '/' + item.id)].includes(path)) {
        assert.ok(graph.some(node => node['@type'] === 'Service' && node.url === canonical), `${path}: service schema`);
      }
    }
  }
  for (const anchor of tag('a')) {
    const href = anchor.attribs.href;
    if (!href?.startsWith('/')) continue;
    const url = new URL(href, 'https://www.islahwebservice.com');
    assert.ok(pages.has(url.pathname), `${path}: broken link ${href}`);
    if (url.hash) assert.ok(pages.get(url.pathname).some(n => n.attribs?.id === url.hash.slice(1)), `${path}: missing fragment ${href}`);
  }
  for (const image of tag('img')) assert.ok(Object.hasOwn(image.attribs, 'alt'), `${path}: missing alt`);
}
const home = pages.get('/');
assert.equal(text(home.find(n => n.name === 'h1')).replace(/\s+/g, ' ').trim(), 'Fix your WordPress website. Build what’s missing.');
const hero = elements(home.find(n => n.attribs?.['aria-labelledby'] === 'ops-title'));
for (const [label, href] of [
  ['Request a repair quote', '/wordpress-technical-support#service-enquiry'],
  ['Explore services', '/services'],
]) {
  assert.ok(hero.some(n => n.name === 'a' && n.attribs.href === href && text(n).startsWith(label)), `Missing homepage CTA: ${label}`);
}
const selectedWork = home.find(n => n.attribs?.class?.includes('ops-project-grid'));
assert.ok(selectedWork, 'Homepage must feature selected public projects');
assert.ok(home.some(n => n.name === 'a' && n.attribs.href === '/b2b-prospect-research'), 'Secondary research service must remain accessible');
assert.ok(home.some(n => n.name === 'a' && n.attribs.href === '/cold-email-marketing'), 'Secondary cold email service must remain accessible');
for (const service of operations) {
  const nodes = pages.get('/' + service.id);
  assert.ok(nodes, 'Missing operations route ' + service.id);
  assert.equal(text(nodes.find(n => n.name === 'h1')).replace(/\s+/g, ' ').trim(), service.headline, 'Incorrect service-specific headline: ' + service.id);
}
for (const path of ['/contact', '/request-sample', '/free-consultation']) {
  const nodes = pages.get(path);
  assert.ok(nodes.some(node => node.name === "form"), `${path}: functional form must render in builds`);
  assert.ok(nodes.some(node => node.name === 'a' && node.attribs.href?.startsWith('mailto:hello@islahwebservice.com')), `${path}: verified email contact missing`);
}
assert.ok(home.some(n => n.attribs?.['aria-label'] === 'Illustrative support workflow'), 'Illustrative workflow must be labelled');
const sitemap = await readFile(resolve(root, 'sitemap.xml'), 'utf8');
const sitemapPaths = [...sitemap.matchAll(/<loc>https:\/\/www\.islahwebservice\.com([^<]*)<\/loc>/g)].map(match => match[1] || '/');
assert.equal(new Set(sitemapPaths).size, sitemapPaths.length, 'duplicate sitemap routes');
const expectedSitemapPaths = [...pages.keys()].filter(path => path !== '/404.html').sort();
assert.deepEqual([...sitemapPaths].sort(), expectedSitemapPaths, 'sitemap must contain every and only public HTML route');

const rss = await readFile(resolve(root, 'blog/rss.xml'), 'utf8');
const rssPaths = [...rss.matchAll(/<guid isPermaLink="true">https:\/\/www\.islahwebservice\.com([^<]+)<\/guid>/g)].map(match => match[1]);
const {manifest} = await exportContent();
const publishedBlogs = manifest.records.filter(record => record.type === 'blogPost' && record.sourceStatus === 'published');
const draftBlogs = manifest.records.filter(record => record.type === 'blogPost' && record.sourceStatus === 'draft');
assert.equal(publishedBlogs.length, 39, 'confirmed published blog count changed; reconcile before build');
for (const slug of ['account-based-research-guide','how-to-define-prospect-research-criteria','professional-services-lead-generation-guide']) assert.ok(publishedBlogs.some(record=>record.slug===slug), `Restored article missing: ${slug}`);
for (const slug of ["fix-wordpress-critical-error","diagnose-wordpress-plugin-theme-conflicts","wordpress-website-broken-after-update","woocommerce-checkout-not-working","wordpress-contact-form-not-sending-emails","wordpress-contact-form-shortcode-showing-text","wordpress-mobile-menu-not-working","wordpress-appointment-whatsapp-notifications","wordpress-rest-api-integration-checklist","woocommerce-order-confirmation-emails-not-sent","wordpress-appointment-booking-system-woocommerce"]) assert.ok(publishedBlogs.some(record=>record.slug===slug), `WordPress article missing: ${slug}`);
assert.equal(rssPaths.length, publishedBlogs.length, 'RSS item count');
for (const record of publishedBlogs) {
  const path = `/blog/${record.slug}`;
  assert.ok(pages.has(path), `missing published blog route ${path}`);
  assert.ok(sitemapPaths.includes(path), `published blog missing from sitemap ${path}`);
  assert.ok(rssPaths.includes(path), `published blog missing from RSS ${path}`);
}
for (const record of draftBlogs) {
  const path = `/blog/${record.slug}`;
  assert.ok(!pages.has(path) && !sitemapPaths.includes(path) && !rssPaths.includes(path), `draft leaked: ${path}`);
}
assert.ok(pages.has('/portfolio/enflow'), 'Enflow technical case study missing');
const technicalPortfolio = ['/portfolio/enflow', '/portfolio/auto-mot-centre', '/portfolio/e12-autos','/portfolio/suitehelm','/portfolio/suitehelm-wp-mcp'];
for (const path of technicalPortfolio) assert.ok(pages.has(path) && sitemapPaths.includes(path), 'Missing technical portfolio route '+path);
const repairPage = pages.get('/wordpress-technical-support');
assert.ok(repairPage.some(n => n.name === 'a' && n.attribs.href === '#service-enquiry'), 'Missing direct repair quote link');
for (const path of technicalPortfolio.slice(1,3)) assert.ok(repairPage.some(n => n.name === 'a' && n.attribs.href === path), 'Missing repair case study link '+path);
assert.ok(pages.get('/free-consultation').some(n => n.attribs?.id === 'enquiry-form'), 'Missing quote form anchor');
const funnelPaths = ['/wordpress-technical-support','/wordpress-design-development','/wordpress-plugin-development','/woocommerce-support','/website-performance','/technical-seo','/analytics-conversion-tracking','/google-ads-management','/digital-operations-support','/b2b-prospect-research','/contact-enrichment','/email-infrastructure','/cold-email-marketing','/campaign-management','/appointment-setting','/one-time-setup','/ongoing-management'];
for (const path of funnelPaths) {
 const nodes = pages.get(path);
 assert.ok(nodes, 'Service route missing '+path);
 assert.equal(nodes.filter(n=>n.attribs?.id==='service-enquiry').length,1,'Unique enquiry anchor '+path);
 assert.ok(nodes.some(n=>n.name==='a' && ['#service-enquiry','#enquiry'].includes(n.attribs.href)), 'Missing funnel CTA '+path);
 assert.ok(nodes.some(n=>n.name==='form' && /^\/api\/(consultation|research|setup|management)$/.test(n.attribs.action)), 'Missing service form '+path);
 assert.ok(nodes.some(n=>n.name==='input' && n.attribs.name==='source_page'), 'Missing provenance '+path);
 assert.ok(nodes.some(n=>n.name==='a' && n.attribs.href==='/authors/bashir-ahmed'), 'Missing expert link '+path);
 assert.ok(nodes.some(n=>n.name==='a' && n.attribs.href?.startsWith('/blog/')), 'Missing related guide '+path);
 const enquiryIndex=nodes.findIndex(n=>n.attribs?.id==='service-enquiry');
 const guideIndex=nodes.findIndex(n=>n.attribs?.id==='service-guides-title');
 assert.ok(guideIndex>enquiryIndex,'Practical guides should follow the enquiry form '+path);
 for (const name of ['name','email','message','consent']) assert.ok(nodes.some(n=>n.attribs?.name===name && Object.hasOwn(n.attribs,'required')), 'Missing required field '+name+' '+path);
 assert.ok(nodes.some(n=>n.name==='button' && Object.hasOwn(n.attribs,'data-analytics-reject')), 'Missing reject control '+path);
 assert.ok(nodes.some(n=>n.name==='button' && Object.hasOwn(n.attribs,'data-analytics-accept')), 'Missing accept control '+path);

 assert.ok(nodes.some(n=>n.name==='script' && n.attribs.type==='application/ld+json' && (n.children ?? []).map(child=>child.data??'').join('').includes('"@type":"Service"')), 'Missing Service schema '+path);
}

const llms = await readFile(resolve(root,'llms.txt'),'utf8');
for (const path of funnelPaths) assert.ok(llms.includes('https://www.islahwebservice.com'+path+')'), 'Missing llms service '+path);
for (const path of technicalPortfolio) assert.ok(llms.includes('https://www.islahwebservice.com'+path+')'), 'Missing llms project '+path);
const portfolioRoutes = [...pages.keys()].filter(path => path.startsWith('/portfolio/') && !technicalPortfolio.includes(path));
assert.equal(portfolioRoutes.length, 15, 'live-verified portfolio route count changed');
assert.ok(pages.has('/authors/bashir-ahmed'), 'published author route missing');
const sourcePortfolio = manifest.records.filter(record => record.type === 'caseStudy');
assert.equal(sourcePortfolio.length, portfolioRoutes.length, 'portfolio source/route count');
for (const record of sourcePortfolio) {
  const path = `/portfolio/${record.slug}`;
  assert.ok(pages.has(path), `missing live-verified portfolio route ${path}`);
  assert.ok(sitemapPaths.includes(path), `portfolio route missing from sitemap ${path}`);
  assert.ok(record.imageSource && await access(resolve('public', record.imageSource.slice(1))).then(() => true), `missing portfolio image ${record.imageSource}`);
}

const vercel = JSON.parse(await readFile('vercel.json', 'utf8'));
assert.deepEqual(vercel.redirects, REVIEWED_REDIRECTS.map(({source, destination, status}) => ({source, destination, statusCode: status})), 'Vercel redirects must match reviewed redirect set');
assert.equal(new Set(vercel.redirects.map(item => item.source)).size, vercel.redirects.length, 'duplicate redirect sources');
for (const redirect of vercel.redirects) {
  let targetExists = pages.has(redirect.destination);
  if (!targetExists) try { await access(resolve(root, redirect.destination.slice(1))); targetExists = true; } catch { /* checked below */ }
  assert.ok(targetExists, `redirect target missing: ${redirect.destination}`);
}

const csv = await readFile('docs/migration/url-mapping.csv', 'utf8');
function row(line) { return [...line.matchAll(/"((?:[^"]|"")*)"(?:,|$)/g)].map(m => m[1].replaceAll('""', '"')); }
const [headers, ...rows] = csv.trim().split(/\r?\n/).map(row);
const inventory = rows.map(values => Object.fromEntries(headers.map((h, i) => [h, values[i]])));
const report = inventory.map(item => ({ path: item.source_url, classification: item.classification, status: pages.has(item.source_url) ? 'PREVIEW_ROUTE_EXISTS_CONTENT_REVIEW_REQUIRED' : 'NOT_MIGRATED_OR_NON_PAGE_REVIEW_REQUIRED', target: item.proposed_target_path }));
await mkdir('artifacts', { recursive: true });
await writeFile('artifacts/redirect-coverage.json', JSON.stringify({ generatedAt: new Date().toISOString(), productionReady: false, redirectsConfigured: vercel.redirects.length, builtPages: pages.size, sitemapRoutes: sitemapPaths.length, publishedBlogRoutes: publishedBlogs.length, excludedDrafts: draftBlogs.length, inventory: report }, null, 2));
console.log(`PASS: ${pages.size} HTML pages; ${sitemapPaths.length} sitemap routes; ${publishedBlogs.length} published blogs; ${draftBlogs.length} drafts excluded; ${vercel.redirects.length} reviewed redirects; unique metadata/canonicals, ${expectedRobots}, JSON-LD and internal links. ${report.length} migration entries compared.`);
