import assert from 'node:assert/strict';
import test from 'node:test';
import {operations, operationsProjects} from '../src/data/digital-operations.ts';
import {STATIC_PUBLIC_PATHS, REVIEWED_REDIRECTS} from '../src/content/routes.mjs';
import {readFileSync} from 'node:fs';
test('WordPress-first operations routes are unique, in sitemap and not redirected',()=>{
 const paths=operations.map(item=>'/'+item.id); assert.equal(paths.length,9); assert.equal(new Set(paths).size,paths.length); assert.ok(paths.includes('/wordpress-technical-support'));assert.ok(paths.includes('/google-ads-management'));assert.ok(paths.every(p=>STATIC_PUBLIC_PATHS.includes(p))); assert.ok(paths.every(p=>!REVIEWED_REDIRECTS.some(r=>r.source===p)));
 assert.ok(STATIC_PUBLIC_PATHS.includes('/b2b-prospect-research'));assert.ok(STATIC_PUBLIC_PATHS.includes('/cold-email-marketing')); assert.ok(STATIC_PUBLIC_PATHS.includes('/request-sample'));assert.equal(new Set(STATIC_PUBLIC_PATHS).size,STATIC_PUBLIC_PATHS.length);
});
test('service content has concrete deliverables, boundaries and distinct metadata',()=>{
 assert.equal(new Set(operations.map(x=>x.title)).size,operations.length); assert.equal(new Set(operations.map(x=>x.intro)).size,operations.length); for(const service of operations){assert.equal(service.items.length,3);assert.ok(service.outcome);assert.ok(service.boundary);}
 assert.ok(operationsProjects.every(x=>x.href.startsWith('https://')&&!x.href.includes('github.com')));
});
test('operations page uses existing enquiry endpoint without new form mutations',()=>{ const source=readFileSync('src/components/OperationsHome.astro','utf8');assert.ok(source.includes('/free-consultation'));assert.ok(source.includes('/b2b-prospect-research'));assert.ok(source.includes('/cold-email-marketing'));const routes=JSON.parse(readFileSync('vercel.json','utf8'));assert.deepEqual(routes.redirects,REVIEWED_REDIRECTS.map(({source,destination,status})=>({source,destination,statusCode:status})));});

test('legacy research and outbound pricing remains directly accessible',()=>{
 const target='research-outbound-pricing';
 const pricing=readFileSync('src/pages/[slug].astro','utf8');
 assert.ok(pricing.includes('id="'+target+'" open'));
 assert.equal(pricing.split('id="'+target+'"').length,2);
 for(const path of ['src/components/ServicePage.astro','src/components/OfferPage.astro','src/data/page-details.ts','src/data/offers.ts']){
   assert.ok(readFileSync(path,'utf8').includes('/pricing#'+target),path);
 }
 assert.ok(readFileSync('src/components/OperationsPage.astro','utf8').includes('href="#'+target+'"'));
 assert.ok(pricing.includes('href="/request-sample"'));
});

 test('Enflow is featured as a software project with its own sitemap route',()=>{const project=operationsProjects.find(item=>item.title==='Enflow');assert.ok(project);assert.equal(project.href,'https://www.enflow.click/');assert.equal(project.detailsHref,'/portfolio/enflow');assert.ok(STATIC_PUBLIC_PATHS.includes(project.detailsHref));assert.ok(readFileSync('src/pages/portfolio/enflow.astro','utf8').includes(project.href));assert.ok(readFileSync('src/components/OperationsProjects.astro','utf8').includes('project.detailsHref'));});

test('every standard and editorial page shares a visible WordPress-first header and footer',()=>{
  for(const p of ['src/layouts/SiteLayout.astro','src/content/EditorialLayout.astro']){
    const layout=readFileSync(p,'utf8'); assert.ok(layout.includes('<SiteHeader />'));assert.ok(layout.includes('<SiteFooter />'));
  }
  const header=readFileSync('src/components/SiteHeader.astro','utf8');assert.ok(header.includes('href="/wordpress-technical-support">WordPress technical support'));assert.ok(header.includes('WordPress Support'));
  for(const p of ['src/components/ServicePage.astro','src/components/OfferPage.astro','src/components/IndustryPage.astro','src/content/Detail.astro','src/pages/[slug].astro']){
    assert.ok(readFileSync(p,'utf8').includes('SpecialistContext'),p);
  }
  const blog=readFileSync('src/pages/blog/index.astro','utf8');assert.ok(blog.includes('OUR PRIMARY FOCUS'));assert.ok(blog.includes('SPECIALIST RESEARCH LIBRARY'));assert.ok(blog.includes('technicalPosts.map'));assert.ok(blog.includes('researchPosts.map'));
});

test('WordPress articles are distinguished from research articles in the index and article template',()=>{
 const page=readFileSync('src/pages/blog/index.astro','utf8');
 assert.ok(page.includes("post.tags.includes('WordPress')"));
 const detail=readFileSync('src/content/Detail.astro','utf8');
 assert.ok(detail.includes("WORDPRESS TROUBLESHOOTING GUIDES"));
 assert.ok(detail.includes('{!technical && <SpecialistContext />}'));
 for(const slug of ["fix-wordpress-critical-error","diagnose-wordpress-plugin-theme-conflicts","wordpress-website-broken-after-update","woocommerce-checkout-not-working","wordpress-contact-form-not-sending-emails"]){
  const source=readFileSync('content/blog/'+slug+'.md','utf8');
  assert.ok(source.includes('published: true'));assert.ok(source.includes('WordPress technical support')||source.includes('WooCommerce'));
 }
});

test('repair journey uses existing consultation endpoint and links real case studies',()=>{
 const repairPage=readFileSync('src/components/OperationsPage.astro','utf8');
 const form=readFileSync('src/components/EnquiryForm.tsx','utf8');
 const route=readFileSync('src/pages/[slug].astro','utf8');
 assert.ok(repairPage.includes('#service-enquiry'));
 assert.ok(repairPage.includes('<ServiceEnquiry'));
 assert.ok(route.includes("'enquiry-form'"));
 assert.ok(form.includes('Request Quote / Consultation'));
 for (const [path,site] of [['/portfolio/auto-mot-centre','https://www.automotcentre.com/'],['/portfolio/e12-autos','https://www.e12autos.com/']]) {
   assert.ok(STATIC_PUBLIC_PATHS.includes(path));
   assert.ok(repairPage.includes(path));
   assert.ok(operationsProjects.some(project=>project.href===site && project.detailsHref===path));
   assert.ok(readFileSync('src/pages'+path+'.astro','utf8').includes(site));
 }
});

test('all 17 existing service and offer paths use dedicated enquiry funnels',async()=>{
 const {serviceFunnels}=await import('../src/data/service-funnels.ts');
 const slugs=Object.keys(serviceFunnels);
 assert.equal(slugs.length,17);
 assert.ok(slugs.every(slug=>STATIC_PUBLIC_PATHS.includes('/'+slug)));
 assert.equal(new Set(Object.values(serviceFunnels).map(x=>x.cta)).size,17);
 for(const path of ['OperationsPage','ServicePage','OfferPage']) assert.ok(readFileSync('src/components/'+path+'.astro','utf8').includes('<ServiceEnquiry'));
 const form=readFileSync('src/components/EnquiryForm.tsx','utf8');
 assert.ok(form.includes("body.set('message', 'Service: '"));
 assert.ok(form.includes('analyticsSourcePage ?? effectiveSource'));
 assert.ok(form.includes('maxLength={serviceLabel ?'));
 const funnel=readFileSync('src/components/ServiceEnquiry.astro','utf8');
 assert.ok(funnel.includes('id="service-enquiry"'));
 assert.ok(funnel.includes('serviceLabel={title}'));
});

test('service enquiry hydrates near the viewport while standalone forms remain eager',()=>{
 const funnel=readFileSync('src/components/ServiceEnquiry.astro','utf8');
 const form=readFileSync('src/components/EnquiryForm.tsx','utf8');
 const page=readFileSync('src/pages/[slug].astro','utf8');
 const captcha=readFileSync('src/components/Turnstile.tsx','utf8');
 assert.ok(funnel.includes('client:visible={{rootMargin: "800px"}}'));
 assert.ok(page.includes('<EnquiryForm client:load'));
 assert.ok(form.includes('disabled={!ready || state ==='));
 assert.ok(form.includes("if (!ready) return 'Preparing enquiry form…'"));
 assert.ok(form.includes('Please complete the security check before submitting.'));
 assert.ok(captcha.includes('if (id !== undefined) stopPolling()'));
 assert.ok(captcha.includes("action: 'enquiry'"));
});
