import { useEffect, useRef } from 'react';
type Widget = { render: (el: HTMLElement, options: Record<string, unknown>) => string; remove: (id: string) => void };
export default function Turnstile({ onToken, generation }: { onToken: (token: string) => void; generation: number }) {
  const element = useRef<HTMLDivElement>(null);
  const sitekey = import.meta.env.PUBLIC_TURNSTILE_SITE_KEY;
  useEffect(() => {
    if (!sitekey) return;
    let id: string | undefined;
    let timer: number | undefined;
    const stopPolling = () => { if (timer !== undefined) { window.clearInterval(timer); timer = undefined; } };
    const api = () => (window as Window & { turnstile?: Widget }).turnstile;
    const render = () => {
      if (id === undefined && element.current && api()) id = api()!.render(element.current, {
        sitekey, action: 'enquiry', callback: onToken,
        size: element.current.clientWidth < 300 ? 'compact' : 'normal',
        'expired-callback': () => onToken(''), 'error-callback': () => onToken(''),
      });
      if (id !== undefined) stopPolling();
    };
    if (!document.querySelector('script[data-iws-turnstile]')) {
      const script = document.createElement('script');
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.async = true; script.dataset.iwsTurnstile = 'true'; document.head.appendChild(script);
    }
    render();
    if (id === undefined) timer = window.setInterval(render, 250);
    return () => { stopPolling(); if (id !== undefined) api()?.remove(id); };
  }, [sitekey, onToken, generation]);
  return <div ref={element} role="group" aria-label="Spam protection" />;
}
