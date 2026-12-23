---
title: "How to Fix a WordPress Critical Error Safely"
slug: fix-wordpress-critical-error
excerpt: "Learn how to diagnose a WordPress critical error using recovery mode, PHP error logs and a controlled recovery process without risking working site data."
tags: "WordPress, Troubleshooting"
author: Islah Web Service
readTime: 6
published: true
date: 2026-12-23T09:24:00.000Z
publishedAt: 2026-12-23T09:24:00.000Z
---

When WordPress displays a critical error instead of your website, it usually means execution stopped before the page could be generated. A fatal PHP error can originate from a plugin, theme, custom code, incompatible PHP version or incomplete update. The message itself does not identify the cause.

The immediate goal is to recover access without deleting the evidence or making the outage worse. Follow the sequence below.

## Step 1: Identify how much of the website is affected

Check the homepage, a representative internal page and the WordPress login page. Note the exact error, URL and time. If only one product page or form fails, record the action that produced the failure. If everything is unavailable, prioritise restoring public access.

Look for a recent plugin, theme, WordPress core or PHP change. A change that happened just before the error is a useful starting point, not proof that it caused the problem.

If a WooCommerce website is still receiving orders or an appointment system is accepting bookings, preserve those records. Do not restore an old database over new transactions as a first response.

## Step 2: Try WordPress Recovery Mode

WordPress may email the administrator a Recovery Mode link when a fatal error occurs during a normal page request.

If the administrator has received the message, use the link privately. Recovery Mode can pause the offending extension for that administrator's session so the dashboard can be accessed. Check the Plugins and Themes screens for the component associated with the error.

Recovery Mode does not repair the public website on its own, and it may not be available for every kind of fatal error. If no recovery email arrives, check the hosting error log instead of repeatedly requesting the link. See the official [WordPress Recovery Mode guide](https://wordpress.org/documentation/article/recovery-mode/).

## Step 3: Find the relevant PHP error

Use your hosting account's PHP or web server error log. Look for the earliest relevant fatal error at the recorded time, especially the file path and exception message.

Typical clues include an undefined function after an extension update, an incompatible PHP declaration, a missing file, an exhausted memory limit, or an exception thrown by custom code. The last file mentioned in a stack trace might be a symptom, so trace the error back to the operation that failed.

If temporary WordPress debugging is needed, prefer a staging copy. WordPress provides debug logging options; keep public error display disabled and restrict access to logs because they can contain personal information, credentials or filesystem paths. Remove temporary debugging settings and logs after troubleshooting. The official [WordPress debugging handbook](https://developer.wordpress.org/advanced-administration/debug/debug-wordpress/) explains the supported settings.

## Step 4: Recover by making the smallest reversible change

If the log identifies a specific plugin, test disabling that plugin in staging first. When the dashboard cannot be reached, a hosting file manager or SFTP can be used by an authorised administrator to temporarily rename the identified plugin's directory. Do not delete the directory, and do not rename all plugins arbitrarily on a live store: checkout, security, forms and other integrations may depend on them.

If the failure is in the theme or custom PHP, isolate the responsible change and restore a known compatible code version. If the evidence suggests an incomplete core update, check file integrity and the update status before replacing files.

Before altering production files or settings, confirm an appropriate recovery point and preserve recent orders, bookings and content. See [diagnosing plugin and theme conflicts](/blog/diagnose-wordpress-plugin-theme-conflicts) for controlled isolation.

## Step 5: Verify that the website is genuinely recovered

A homepage loading again is only the first check.

- Confirm the original failing page or action works.
- Review the plugin, theme, PHP and core compatibility combination.
- Check WordPress administration and a representative mobile page.
- On an ecommerce or booking site, verify the customer journey in a controlled test environment before relying on production.
- Record the change and the recovery method.

If the error began during an update, follow the dedicated [WordPress update recovery guide](/blog/wordpress-website-broken-after-update).

## When to get WordPress technical support

If the dashboard, Recovery Mode and hosting logs are unavailable; if critical errors persist after an isolated change; or if the solution could affect orders or customer data, stop making speculative changes.

Our [WordPress technical support service](/wordpress-technical-support) investigates the cause, agrees the recovery scope and verifies the affected functionality. When requesting support, include the site URL, exact symptom, error time, recent changes and a redacted log excerpt if available. Do not send passwords or private customer details.
