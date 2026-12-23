---
title: "WordPress Site Not Indexed: A Technical SEO Checklist"
slug: wordpress-site-not-indexed-checklist
excerpt: "Check indexability, Search Console status, canonical URLs, sitemaps and internal links before requesting Google recrawls."
tags: "WordPress, Technical support"
author: Islah Web Service
readTime: 4
published: true
date: 2026-12-23T14:33:00.000Z
publishedAt: 2026-12-23T14:33:00.000Z
---

A public WordPress page that is not indexed does not necessarily have a technical fault. Google must discover, fetch, understand and select a URL for indexing. Start with the exact canonical URL and use evidence to identify which stage is failing.

## Check what a visitor and crawler can access

Open the intended URL while signed out. Confirm it returns useful content, not a login screen, maintenance page, error or soft 404. Check redirects for unexpected destinations. Inspect page source for a robots meta tag and response headers for an indexing restriction. Check robots.txt as well, but remember that allowing a crawl does not guarantee indexing.

Review WordPress's Search Engine Visibility setting and any SEO plugin settings. Avoid switching an entire site's visibility just to repair one page; identify whether a restriction is intentional first.

## Reconcile canonical URLs, sitemap and links

The preferred URL should have a consistent canonical, internal links and sitemap entry. Check for duplicate routes caused by slash conventions, archives, parameters, HTTP versions or staging origins. Canonical declarations are signals, not a command to the search engine.

An important service page should be linked from a relevant service list or navigation and from useful supporting content. A sitemap helps search engines discover pages, but it cannot substitute for unique, helpful content and internal links.

## Interpret Search Console evidence

Inspect the exact URL in Search Console. Discovered but not indexed means the system knows the URL but has not indexed it; crawled but not indexed is a different observation. Review a reported fetch failure, blocked crawl or conflicting canonical before changing the page. If Google has selected a different canonical, inspect both the intended and selected URLs.

Fix the verified issue, submit a valid sitemap when appropriate and request indexing for eligible priority URLs through Search Console. Repeating requests does not force indexing or guarantee a ranking result. See Google's [crawling and indexing guidance](https://developers.google.com/search/help/crawling-index-faq) and [recrawl instructions](https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl).

Keep a dated record of inspected URLs, status and changes. Recheck after reporting has had time to update. For existing WordPress sites, [request a technical SEO review](/technical-seo) with your affected URLs and Search Console observations rather than paying for unnecessary submission or plugin tools.
