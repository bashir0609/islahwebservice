import Turnstile from './Turnstile';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import FormFeedback from './FormFeedback';
import { trackEnquirySubmission } from '../analytics/browser';
import { parseEnquirySuccess } from './enquiry-response';

export type EnquiryKind = 'research' | 'campaign' | 'contact' | 'consultation' | 'setup' | 'management';

interface EnquiryFormProps {
  kind?: EnquiryKind;
  sourcePage?: string;
  serviceLabel?: string;
  servicePrompt?: string;
  serviceCta?: string;
  analyticsSourcePage?: string;
}

const VALID_SOURCE_PAGES = new Set([
  '/', '/contact', '/request-sample', '/free-consultation',
  '/b2b-prospect-research', '/contact-enrichment', '/services', '/cold-email-marketing',
  '/email-infrastructure', '/campaign-management', '/appointment-setting',
]);

function resolveSourcePage(provided?: string, fallbackKind?: EnquiryKind): string {
  if (provided && VALID_SOURCE_PAGES.has(provided)) return provided;
  if (typeof window !== 'undefined' && VALID_SOURCE_PAGES.has(window.location.pathname)) {
    return window.location.pathname;
  }
  switch (fallbackKind) {
    case 'setup': return '/services';
    case 'management': return '/campaign-management';
    case 'research': return '/request-sample';
    case 'consultation': return '/free-consultation';
    default: return '/contact';
  }
}

export default function EnquiryForm({ kind = 'contact', sourcePage, serviceLabel, servicePrompt, serviceCta, analyticsSourcePage }: EnquiryFormProps) {
  const [ready, setReady] = useState(false);
  useEffect(() => { setReady(true); }, []);
  const [state, setState] = useState<'idle' | 'pending' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');
  const [selectedKind, setSelectedKind] = useState<EnquiryKind>(kind);
  const request = useRef<{ payload: string; key: string } | null>(null);
  const busy = useRef(false);
  const [token, setToken] = useState('');
  const [generation, setGeneration] = useState(0);

  const effectiveSource = resolveSourcePage(sourcePage, selectedKind);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current) return;
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    if (import.meta.env.PUBLIC_TURNSTILE_SITE_KEY && !token) { setState('error'); setMessage('Please complete the security check before submitting.'); return; }
    const body = new FormData(form);
    body.delete('cf-turnstile-response');
    if (serviceLabel) body.set('message', 'Service: '+serviceLabel+'\n\n'+String(body.get('message') ?? ''));
    const payload = new URLSearchParams(Array.from(body.entries(), ([k, value]) => [k, String(value)])).toString();
    const identity = `${selectedKind}:${payload}`;
    busy.current = true;
    setState('pending');
    setMessage('Submitting your enquiry…');
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 20000);
    try {
      if (!request.current || request.current.payload !== identity) {
        request.current = { payload: identity, key: crypto.randomUUID() };
      }
      const response = await fetch(`/api/${selectedKind}`, {
        method: 'POST',
        body: payload + '&turnstile_token=' + encodeURIComponent(token),
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
          'Idempotency-Key': request.current.key,
          Accept: 'application/json',
        },
        signal: controller.signal,
      });
      const result = await response.json().catch(() => ({}));
      if (response.status === 503) {
        setState('error');
        setMessage('Our online enquiry service is temporarily unavailable. Please email us directly at hello@islahwebservice.com. Your entries remain preserved below.');
        return;
      }
      if (response.status === 429) {
        setState('error');
        setMessage('The enquiry submission limit has been reached. Please wait a minute before retrying, or email hello@islahwebservice.com directly.');
        return;
      }
      const success = parseEnquirySuccess(response.status, result);
      if (!response.ok || !success) {
        const errorDetail = (result as { error?: string })?.error;
        throw new Error(errorDetail || 'Unexpected response');
      }
      trackEnquirySubmission({kind:selectedKind, sourcePage:analyticsSourcePage ?? effectiveSource, requestKey:request.current.key, mode:success.mode});
      setState('success');
      setMessage(success.message);
      form.reset();
      request.current = null;
    } catch {
      setState('error');
      setMessage('We could not confirm your enquiry. Your entries are preserved. Please try again, or email us directly at hello@islahwebservice.com.');
    } finally {
      window.clearTimeout(timer);
      busy.current = false;
      setToken(''); setGeneration(value => value + 1);
    }
  }

  const getButtonText = () => {
    if (!ready) return 'Preparing enquiry form…';
    if (state === 'pending') return 'Sending enquiry…';
    if (serviceCta) return serviceCta;
    if (selectedKind === 'setup') return 'Request One-Time Setup';
    if (selectedKind === 'management') return 'Request Ongoing Management';
    if (selectedKind === 'research') return 'Request Prospect Sample';
    if (selectedKind === 'consultation') return 'Request Quote / Consultation';
    return 'Send enquiry';
  };

  return (
    <form action={`/api/${selectedKind}`} method="post" onSubmit={submit} className="enquiry-form" aria-busy={state === 'pending'}>
      <p className="notice" id="form-notice">
        We use email and contact-management services to respond to your request. Submitting an enquiry does not subscribe you to marketing or automated outreach.
      </p>

      <input type="hidden" name="source_page" value={effectiveSource} />
      {serviceLabel && <p><strong>Selected service:</strong> {serviceLabel}</p>}

      {kind === 'contact' ? (
        <label>
          What would you like to discuss?
          <select value={selectedKind} onChange={(event) => setSelectedKind(event.target.value as EnquiryKind)} disabled={state === 'pending'}>
            <option value="contact">WordPress and digital operations support</option>
            <option value="setup">One-Time Outbound Setup</option>
            <option value="management">Ongoing Campaign Management</option>
            <option value="research">Prospect research & enrichment sample</option>
            <option value="consultation">Digital operations consultation</option>
          </select>
        </label>
      ) : null}

      <div className="form-grid">
        <label>
          Name <span>(required)</span>
          <input name="name" autoComplete="name" required maxLength={120} disabled={state === 'pending'} />
        </label>
        <label>
          Business email <span>(required)</span>
          <input name="email" type="email" autoComplete="email" required maxLength={254} disabled={state === 'pending'} />
        </label>
        <label>
          Company <span>(optional)</span>
          <input name="company" autoComplete="organization" maxLength={200} disabled={state === 'pending'} />
        </label>
        <label>
          Website <span>(optional)</span>
          <input name="website" type="url" autoComplete="url" placeholder="https://example.com" onBlur={event => { const field=event.currentTarget; const value=field.value.trim(); if (/^(?:[a-z0-9-]+\.)+[a-z]{2,}(?::[0-9]+)?(?:[/?#][^\s]*)?$/i.test(value)) field.value="https://"+value; }} maxLength={2048} disabled={state === 'pending'} />
        </label>
      </div>

      <label>
        {selectedKind === 'consultation' ? 'Describe the issue or project' : 'Tell us about your project'} <span>(required)</span>
        {servicePrompt && <small id="service-brief-help" className="service-brief-help">{servicePrompt}</small>}
        <textarea
          name="message"
          rows={servicePrompt ? 4 : 6}
          required
          minLength={10}
          maxLength={serviceLabel ? 5000 - ('Service: '+serviceLabel+'\n\n').length : 5000}
          aria-describedby={servicePrompt ? "form-notice service-brief-help" : "form-notice"}
          placeholder={servicePrompt ? "Tell us what you need…" : (
            selectedKind === 'setup'
              ? 'Tell us about your offer, target market, current email domain setup, and team timeline…'
              : selectedKind === 'management'
              ? 'Tell us about your target accounts, required volume, and sales team capacity for handling leads…'
              : selectedKind === 'research'
              ? 'Describe your ideal customer profile: target industry, geography, company size, and decision-maker job titles…'
              : selectedKind === 'consultation'
              ? 'Which page is affected? What happens, and what should happen instead? Mention recent updates, error messages, or your project goals. No passwords or sensitive data…'
              : 'Share your website URL, technical problem, expected behavior, marketing goal or project requirements. Do not include passwords or sensitive data…'
          )}
          disabled={state === 'pending'}
        />
      </label>

      <div className="honeypot" aria-hidden="true" style={{ display: 'none' }}>
        <label>
          Leave this field empty
          <input name="website_confirm" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <label className="checkbox">
        <input type="checkbox" name="consent" value="on" required disabled={state === 'pending'} />
        <span>
          I agree to submit these details for this enquiry and have read the <a href="/privacy-policy">privacy notice</a>. This is not consent to marketing.
        </span>
      </label>

      <Turnstile onToken={setToken} generation={generation} />
      <button className="button primary" type="submit" disabled={!ready || state === 'pending'}>
        {getButtonText()}
        <span aria-hidden="true">↗</span>
      </button>

      <FormFeedback state={state} message={message} />

      <noscript>
        <p>
          This contact form requires JavaScript for spam protection. You can also email our team directly at{' '}
          <a href="mailto:hello@islahwebservice.com">hello@islahwebservice.com</a>.
        </p>
      </noscript>
    </form>
  );
}
