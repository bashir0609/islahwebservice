export const GTM_CONTAINER_ID = 'GTM-PV46P5L';
export const CONSENT_KEY = 'islah:analytics-consent:v1';
export const CONSENT_LIFETIME = 180 * 24 * 60 * 60 * 1000;
export const ANALYTICS_HOSTS = ['www.islahwebservice.com', 'islahwebservice.com'];
export const SUBMISSION_EVENTS = {
  contact: 'contact_form_submitted',
  campaign: 'contact_form_submitted',
  setup: 'contact_form_submitted',
  management: 'contact_form_submitted',
  research: 'sample_request_submitted',
  consultation: 'consultation_form_submitted',
} as const;
export const FORM_PATHS = new Set([
  '/', '/contact', '/request-sample', '/free-consultation',
  '/b2b-prospect-research', '/contact-enrichment', '/services', '/cold-email-marketing',
  '/email-infrastructure', '/campaign-management', '/appointment-setting',
  '/wordpress-technical-support', '/wordpress-design-development', '/wordpress-plugin-development',
  '/woocommerce-support', '/website-performance', '/technical-seo', '/analytics-conversion-tracking',
  '/google-ads-management', '/digital-operations-support', '/one-time-setup', '/ongoing-management',
]);
export type ConsentChoice = 'granted' | 'denied';
export type SubmissionEvidence = {
  kind: keyof typeof SUBMISSION_EVENTS;
  sourcePage: string;
  requestKey: string;
  mode: 'mock' | 'persistence' | 'delivered';
};
interface AnalyticsDependencies {
  enabled: boolean;
  hostname: string;
  privacyControl?: boolean;
  now?: () => number;
  storage: Pick<Storage, 'getItem' | 'setItem'>;
  command: (...args: unknown[]) => void;
  load: () => void;
  setCollectionEnabled?: (enabled:boolean) => void;
  push: (event: Record<string, string>) => void;
}
const denied = {ad_storage:'denied', ad_user_data:'denied', ad_personalization:'denied', analytics_storage:'denied'};

export function createAnalyticsController(deps: AnalyticsDependencies) {
  const now = deps.now ?? Date.now;
  const enabled = deps.enabled && ANALYTICS_HOSTS.includes(deps.hostname);
  const seen = new Set<string>();
  let loaded = false;
  let choice: ConsentChoice | null = null;
  const readChoice = (): ConsentChoice | null => {
    if (deps.privacyControl) return 'denied';
    try {
      const saved = JSON.parse(deps.storage.getItem(CONSENT_KEY) ?? 'null');
      if (saved?.version === 1 && ['granted', 'denied'].includes(saved.choice) &&
          typeof saved.expires === 'number' && saved.expires > now() && saved.expires <= now() + CONSENT_LIFETIME) return saved.choice;
    } catch { /* Unavailable preference storage leaves optional analytics off. */ }
    return null;
  };
  choice = readChoice();
  if (enabled) deps.command('consent', 'default', {...denied});
  const apply = () => {
    if (!enabled) return;
    const grant = choice === 'granted' && !deps.privacyControl;
    deps.setCollectionEnabled?.(grant);
    deps.command('consent', 'update', {...denied, analytics_storage: grant ? 'granted' : 'denied'});
    if (grant && !loaded) {
      // Only one loader is scheduled per page, including repeated preference changes.
      loaded = true;
      deps.load();
    }
  };
  apply();
  return {
    get enabled() { return enabled; },
    get choice() { return choice; },
    get loaded() { return loaded; },
    get privacyControl() { return Boolean(deps.privacyControl); },
    refresh() { choice = readChoice(); apply(); },
    choose(next: ConsentChoice) {
      if (!['granted', 'denied'].includes(next)) return;
      choice = deps.privacyControl ? 'denied' : next;
      try { deps.storage.setItem(CONSENT_KEY, JSON.stringify({version:1, choice, expires:now() + CONSENT_LIFETIME})); }
      catch { /* The choice still applies for this page when storage is disabled. */ }
      apply();
    },
    trackSubmission(evidence: SubmissionEvidence) {
      if (!enabled || choice !== 'granted' || deps.privacyControl || !loaded ||
          !['delivered', 'persistence'].includes(evidence.mode) ||
          !Object.hasOwn(SUBMISSION_EVENTS, evidence.kind) || !FORM_PATHS.has(evidence.sourcePage) ||
          !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(evidence.requestKey) ||
          seen.has(evidence.requestKey)) return false;
      seen.add(evidence.requestKey);
      // This is transient retry deduplication, not an analytics identifier.
      if (seen.size > 100) seen.delete(seen.values().next().value!);
      deps.push({event:SUBMISSION_EVENTS[evidence.kind], form_type:evidence.kind,
        source_page:evidence.sourcePage, submission_status:evidence.mode === 'persistence' ? 'stored' : 'delivered'});
      return true;
    },
  };
}
export type AnalyticsController = ReturnType<typeof createAnalyticsController>;
