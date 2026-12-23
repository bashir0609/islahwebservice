---
title: "WordPress Website Broken After an Update? How to Recover"
slug: wordpress-website-broken-after-update
excerpt: "Recover a WordPress site after a failed core, plugin, theme or PHP update by checking the update state, logs, compatibility and recovery options."
tags: "WordPress, Website Maintenance"
author: Islah Web Service
readTime: 6
published: true
date: 2026-12-23T09:24:00.000Z
publishedAt: 2026-12-23T09:24:00.000Z
---

A WordPress update can finish successfully but expose a compatibility problem, or it can stop before all updated files are installed. These scenarios require different fixes. If your website was working immediately before a core, theme, plugin or PHP update, start by identifying exactly what changed and whether the update finished.

Do not assume the solution is to roll back the entire website. Doing so may remove recently submitted enquiries, orders, appointments or editorial work.

## Step 1: Identify the failed change

Check your WordPress update screen if the administration area is accessible, the hosting activity history and any automated update email. Make a list of the components updated, their previous and current versions and the time of the failure.

A change to PHP through the hosting control panel is also relevant. A plugin or theme can behave differently when the runtime changes, even if its own version has not changed.

Then classify the symptom. Is the website temporarily in maintenance mode, showing a critical error, rendering incorrectly, or failing only in a particular workflow?

## Step 2: Deal with a stuck maintenance notice

WordPress may create a temporary maintenance file while performing an update. A notice that remains after the update has genuinely failed can mean the maintenance file was left behind.

First, check that no update process is still running. If a failed update has ended, an authorised administrator may check for the hidden .maintenance file in the WordPress root and remove only that temporary file. This takes a site out of maintenance mode; it does not replace missing files or repair an incompatible extension.

Use WordPress's official [updating instructions](https://wordpress.org/documentation/article/updating-wordpress/) to distinguish an incomplete installation from a finished update. Do not delete the file during an active update.

## Step 3: Check logs and the actual installation state

If the site displays a critical error, review hosting PHP errors from the update time. Identify whether the error originates from the newly changed component, a dependent extension, a custom template or runtime compatibility.

If the update itself failed, look for file-writing errors, incomplete downloads, disk space issues and file permissions. Do not re-run multiple updates repeatedly if the underlying filesystem error remains unresolved.

For a fatal exception, use the structured [critical error recovery guide](/blog/fix-wordpress-critical-error). If the site still loads but one component fails, use [plugin and theme conflict isolation](/blog/diagnose-wordpress-plugin-theme-conflicts).

## Step 4: Choose an appropriate rollback

Code and database changes are not interchangeable. Rolling back plugin files can be reasonable when a new code version is incompatible and no irreversible schema changes are involved. Rolling back a database may undo customer activity that occurred after the backup.

Confirm what the component changed, whether the older version supports the current schema, and whether any recent website transactions need preserving. A controlled file-level rollback or forward-compatible patch may be safer than a full restoration.

Only use trusted release archives and authorised access. Preserve your current files and database before destructive replacements. Never use an old third-party download just because it has the version number you want.

When dealing with WooCommerce checkout, subscriptions or bookings, do not change order statuses, delete transactions or send notifications during recovery merely to test the site. Verify affected workflows in a controlled environment.

## Step 5: Re-test the original failure and nearby workflows

Your acceptance checklist should include the original failing page, the administration area, representative layouts and any important forms, payments or booking journeys. Check PHP errors after the fix instead of relying only on the homepage appearance.

If the site has a caching layer or CDN, invalidate affected assets deliberately rather than wiping every cache blindly. On a broken layout, a fresh private window and asset-version comparison can help distinguish old cached files from actual code incompatibility.

Document what changed and whether the site is running the intended component versions. A rollback is a temporary recovery if the security or compatibility reason for the update still needs resolving.

## Reduce the chance of another failed update

Keep an inventory of core, plugin, theme and PHP versions and agree supported update combinations. Have an appropriate recovery method. Test meaningful business journeys and apply related updates in a controlled sequence, especially for ecommerce systems that depend on several extensions.

Our [ongoing digital operations support](/digital-operations-support) covers scheduled maintenance and follow-up verification. When a website is already broken, [WordPress technical support](/wordpress-technical-support) is the appropriate starting point. Supply the URL, the update history and the exact failing action so the repair is based on evidence.
