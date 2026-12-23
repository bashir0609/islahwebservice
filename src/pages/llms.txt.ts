import { operations, operationsProjects } from '../data/digital-operations';
import { services } from '../data/site';
import { offers } from '../data/offers';
import { listOfflinePublishedBlogs } from '../content/offline.mjs';
export const prerender = true;
const origin='https://www.islahwebservice.com';
export async function GET(){
  const posts=await listOfflinePublishedBlogs();
  const technical=posts.filter(post=>post.tags.includes('WordPress'));
  const lines=[
    '# Islah Web Service',
    '',
    '> WordPress technical support and digital operations, including custom themes and plugins, WooCommerce, performance, SEO, analytics, Google Ads and ongoing technical support. B2B research, contact enrichment and cold email remain available as secondary services.',
    '',
    'Islah Web Service is led by Bashir Ahmed, founder and WordPress developer. Scope and pricing are agreed before work; rankings, conversion volumes and advertising returns are not guaranteed.',
    '',
    '## Business and contact',
    '- [About]('+origin+'/about): Business focus and working approach.',
    '- [Bashir Ahmed]('+origin+'/authors/bashir-ahmed): Founder, expertise, authored content and public project links.',
    '- [Services]('+origin+'/services): All services and scope.',
    '- [Pricing]('+origin+'/pricing): Defined repairs, projects and recurring support.',
    '- [Consultation]('+origin+'/free-consultation): General project enquiry. Each service also has a specific enquiry form.',
    '',
    '## Primary services',
    ...operations.map(service=>`- [${service.title}](${origin}/${service.id}): ${service.intro}`),
    '',
    '## Additional specialist services and engagement models',
    ...services.map(service=>`- [${service.title}](${origin}/${service.slug}): ${service.summary}`),
    ...Object.values(offers).map(offer=>`- [${offer.title}](${origin}/${offer.slug}): ${offer.description}`),
    '',
    '## Project evidence',
    ...operationsProjects.filter(project=>project.detailsHref).map(project=>`- [${project.title}](${origin}${project.detailsHref}): ${project.description}`),
    '',
    '## WordPress and digital operations guides',
    ...technical.map(post=>`- [${post.title}](${origin}/blog/${post.slug}): ${post.excerpt || post.seo.description}`),
    '',
    '## Optional',
    '- [All articles]('+origin+'/blog): WordPress guides and prior B2B research articles.',
    '- [Privacy policy]('+origin+'/privacy-policy): How enquiry information is handled.',
    '- [Terms]('+origin+'/terms): Commercial terms and service boundaries.',
    ''
  ];
  return new Response(lines.join('\n'),{headers:{'Content-Type':'text/plain; charset=utf-8'}});
}
