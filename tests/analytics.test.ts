import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {CONSENT_KEY, CONSENT_LIFETIME, SUBMISSION_EVENTS, createAnalyticsController, type SubmissionEvidence} from '../src/analytics/controller';
import {parseEnquirySuccess} from '../src/components/enquiry-response';
const key='7a400268-74a6-4a3a-9a2f-29f55884cdb0';
const evidence:SubmissionEvidence={kind:'contact', sourcePage:'/contact', requestKey:key, mode:'delivered'};
function harness(options:{enabled?:boolean;hostname?:string;privacyControl?:boolean;saved?:string;brokenStorage?:boolean}={}) {
  const storage=new Map<string,string>();if(options.saved)storage.set(CONSENT_KEY,options.saved);
  const commands:unknown[][]=[],events:Record<string,string>[]=[];let loads=0;
  const controller=createAnalyticsController({enabled:options.enabled??true, hostname:options.hostname??'www.islahwebservice.com', privacyControl:options.privacyControl, now:()=>1000,
    storage:{getItem:k=>{if(options.brokenStorage)throw Error('blocked');return storage.get(k)??null}, setItem:(k,v)=>{if(options.brokenStorage)throw Error('blocked');storage.set(k,v)}},
    command:(...args)=>commands.push(args), load:()=>{loads++},push:event=>events.push(event)});
  return {controller,commands,events,storage,get loads(){return loads}};
}
test('optional analytics stay unloaded until a separate affirmative choice',()=>{
  const h=harness();assert.equal(h.controller.choice,null);assert.equal(h.loads,0);assert.equal(h.controller.trackSubmission(evidence),false);
  h.controller.choose('denied');assert.equal(h.loads,0);
  h.controller.choose('granted');assert.equal(h.loads,1);
  assert.deepEqual(h.commands[0],['consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied'}]);
  assert.deepEqual(h.commands.at(-1),['consent','update',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'granted'}]);
});
test('preview, local and unrelated hosts never load tracking even with saved permission',()=>{
  for(const hostname of ['localhost','127.0.0.1','preview.vercel.app','www.islahwebservice.com.evil.test']){
    const h=harness({hostname});h.controller.choose('granted');assert.equal(h.loads,0);assert.equal(h.controller.trackSubmission(evidence),false);assert.equal(h.commands.length,0);
  }
  const disabled=harness({enabled:false});disabled.controller.choose('granted');assert.equal(disabled.loads,0);
});
test('stored permission expires, rejects malformed data and loads at most once per page',()=>{
  const granted=JSON.stringify({version:1,choice:'granted',expires:1001});const h=harness({saved:granted});assert.equal(h.loads,1);h.controller.choose('granted');h.controller.choose('denied');h.controller.choose('granted');assert.equal(h.loads,1);
  for(const saved of ['bad',JSON.stringify({version:1,choice:'granted',expires:1000}),JSON.stringify({version:2,choice:'granted',expires:1001}),JSON.stringify({version:1,choice:'granted',expires:1001+CONSENT_LIFETIME})])assert.equal(harness({saved}).loads,0);
  const preference=JSON.parse(h.storage.get(CONSENT_KEY)!);assert.equal(preference.expires,1000+CONSENT_LIFETIME);
});
test('browser privacy preferences override stored or newly granted analytics',()=>{
  const h=harness({privacyControl:true,saved:JSON.stringify({version:1,choice:'granted',expires:1001})});h.controller.choose('granted');assert.equal(h.controller.choice,'denied');assert.equal(h.loads,0);assert.equal(h.controller.trackSubmission(evidence),false);
});
test('blocked preference storage does not break consent or enquiry event handling',()=>{const h=harness({brokenStorage:true});assert.equal(h.loads,0);h.controller.choose('granted');assert.equal(h.loads,1);assert.equal(h.controller.trackSubmission(evidence),true)});
test('confirmed enquiries map to existing published GTM custom-event names',()=>{
  for(const [kind,event] of Object.entries(SUBMISSION_EVENTS)){
    const h=harness();h.controller.choose('granted');assert.equal(h.controller.trackSubmission({...evidence,kind:kind as SubmissionEvidence['kind']}),true);assert.equal(h.events[0].event,event);
  }
});
test('only allowlisted event fields leave the form, never form content or retry identifiers',()=>{
  const h=harness();h.controller.choose('granted');const input={...evidence,email:'person@example.test',name:'Example Person',company:'Example Company',message:'Private request',website:'https://private.example.test'};
  h.controller.trackSubmission(input);
  assert.deepEqual(h.events,[{event:'contact_form_submitted',form_type:'contact',source_page:'/contact',submission_status:'delivered'}]);
  assert.doesNotMatch(JSON.stringify(h.events),/person@example|Example Person|Private request|private.example|7a400268/);
});
test('retries are deduplicated, mocks never count and withdrawal stops future events',()=>{
  const h=harness();h.controller.choose('granted');assert.equal(h.controller.trackSubmission({...evidence,mode:'mock'}),false);assert.equal(h.controller.trackSubmission(evidence),true);assert.equal(h.controller.trackSubmission(evidence),false);assert.equal(h.events.length,1);h.controller.choose('denied');assert.equal(h.controller.trackSubmission({...evidence,requestKey:'6b400268-74a6-4a3a-9a2f-29f55884cdb0'}),false);
});
test('accepted and stored submissions are labelled separately from delivered enquiries',()=>{
  const h=harness();h.controller.choose('granted');assert.equal(h.controller.trackSubmission({...evidence,mode:'persistence'}),true);assert.equal(h.events[0].submission_status,'stored');
});
test('invalid category, unsafe page provenance and invalid request keys never enter the data layer',()=>{
  for(const patch of [{kind:'unknown'},{kind:'toString'},{sourcePage:'/contact?email=person@example.test'},{sourcePage:'https://www.islahwebservice.com/contact'},{requestKey:'person@example.test'},{mode:'error'}]){const h=harness();h.controller.choose('granted');assert.equal(h.controller.trackSubmission({...evidence,...patch} as SubmissionEvidence),false);assert.equal(h.events.length,0)}
});
test('delivered labels and analytics require server evidence rather than a success-looking mode',()=>{
  for(const body of [{ok:true,mode:'delivered'},{ok:true,mode:'delivered',delivered:false},{ok:true,mode:'mock',delivered:true},{ok:true,mode:'delivered',delivered:true,sent:false}])assert.equal(parseEnquirySuccess(200,body),null);
  assert.equal(parseEnquirySuccess(200,{ok:true,mode:'delivered',delivered:true})?.mode,'delivered');
});
test('both site layouts include the same consent controller and no unconditional GTM iframe',()=>{
  for(const path of ['src/layouts/SiteLayout.astro','src/content/EditorialLayout.astro']){
    const source=readFileSync(path,'utf8');assert.match(source,/<AnalyticsConsent\s*\/>/);assert.doesNotMatch(source,/googletagmanager\.com\/ns\.html/);
  }
  const form=readFileSync('src/components/EnquiryForm.tsx','utf8');assert.ok(form.indexOf('trackEnquirySubmission({')>form.indexOf('if (!response.ok || !success)'));assert.ok(form.indexOf('trackEnquirySubmission({')<form.indexOf('request.current = null'));
});

test('cross-tab revocation applies without rewriting preferences or replaying a submission',()=>{
  const h=harness();h.controller.choose('granted');const denied=JSON.stringify({version:1,choice:'denied',expires:1001});h.storage.set(CONSENT_KEY,denied);h.controller.refresh();assert.equal(h.controller.choice,'denied');assert.equal(h.controller.trackSubmission(evidence),false);assert.equal(h.storage.get(CONSENT_KEY),denied);assert.equal(h.loads,1);
});

test('GA opt-out flags cover published and loaded measurement IDs without changing unrelated state',async()=>{
  const {setGoogleAnalyticsCollection}=await import('../src/analytics/collection');const target:Record<string,unknown>={enquiryDraft:'preserved'};
  setGoogleAnalyticsCollection(target,false,['https://www.googletagmanager.com/gtag/js?id=G-EXAMPLE123','https://evil.test/gtag/js?id=G-UNRELATED']);
  for(const id of ['G-8LYMMW6FCY','G-8EVE8S3N0G','G-EXAMPLE123'])assert.equal(target['ga-disable-'+id],true);
  assert.equal(target['ga-disable-G-UNRELATED'],undefined);assert.equal(target.enquiryDraft,'preserved');setGoogleAnalyticsCollection(target,true);assert.equal(target['ga-disable-G-8LYMMW6FCY'],false);
});

test('dedicated service funnels report exact page paths only after accepted consented submissions', async()=>{
 const {serviceFunnels}=await import('../src/data/service-funnels');
 for(const slug of Object.keys(serviceFunnels)){
  const h=harness();const next={...evidence,kind:'consultation' as const,sourcePage:'/'+slug};
  assert.equal(h.controller.trackSubmission(next),false);
  h.controller.choose('granted');
  assert.equal(h.controller.trackSubmission({...next,mode:'mock'}),false);
  assert.equal(h.controller.trackSubmission(next),true);
  assert.equal(h.events[0].source_page,'/'+slug);
  assert.equal(h.controller.trackSubmission(next),false);
 }
});
