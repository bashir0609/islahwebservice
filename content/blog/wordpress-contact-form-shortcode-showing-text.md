---
title: "WordPress Contact Form Shortcode Showing as Text? How to Fix It"
slug: wordpress-contact-form-shortcode-showing-text
excerpt: "Diagnose why a WordPress contact or booking page displays shortcode text instead of a working form, and verify the repair without replacing the website."
tags: "WordPress, Technical support, Forms"
author: Islah Web Service
readTime: 5
published: true
date: 2026-12-23T16:19:00.000Z
publishedAt: 2026-12-23T16:19:00.000Z
---

If a WordPress contact page shows text in square brackets instead of a form, the visitor cannot use the intended enquiry journey. It is a rendering failure, not necessarily an email delivery failure. Start by finding which plugin or theme owns the shortcode and whether WordPress is actually executing it.

## Identify the shortcode and its owner

Take a screenshot of the affected page and copy the shortcode text from the editor. Record the page URL, the form plugin name, what recently changed and the expected form.

A form shortcode can refer to a particular form ID. If the plugin that registers it is inactive or missing, WordPress may leave the shortcode visible as ordinary text. The WordPress [Block Editor handbook](https://developer.wordpress.org/block-editor/getting-started/faq/) describes this behaviour when a shortcode's originating plugin is disabled.

Check the installed plugins and the form dashboard. An active plugin is not enough: the referenced form must still exist, and the shortcode syntax must match that plugin's documentation. Do not reinstall random form plugins simply because a shortcode looks familiar.

## Check where the shortcode was placed

In the block editor, use the [Shortcode block](https://wordpress.org/documentation/article/shortcode-block/) for supported shortcodes. In a page builder, use its intended shortcode or form widget. A code or escaped-text element can display the shortcode literally.

If the site uses a custom PHP template, review whether the template renders WordPress content through the expected processing path. Merely outputting a raw custom field may not execute a shortcode. A developer should correct the specific template while keeping content editable and avoiding unsafe processing of untrusted input.

## Rule out a plugin or theme compatibility issue

Ask whether the problem began after an update, migration, theme change or form deletion. Check the plugin's configuration, compatibility information and relevant PHP logs. An isolated test copy is preferable for disabling plugins or changing themes, especially on a live booking or ecommerce website.

When the shortcode renders correctly in a controlled environment, compare the relevant template and plugin versions with production. If the server renders the correct form but visitors see an older cached copy, check the affected page's cache instead of deleting unrelated site data.

Our [guide to diagnosing plugin and theme conflicts](/blog/diagnose-wordpress-plugin-theme-conflicts) explains how to isolate the source without breaking other functionality.

## Verify the form, not just the page

A successful repair has several distinct acceptance checks:

- The original page displays the intended form instead of raw shortcode text.
- The form has its expected fields, labels, mobile layout and security controls.
- Required-field validation and the intended submission handler are available.
- With the site owner's approval, a controlled enquiry confirms server acceptance and the expected delivery destination.

A displayed form alone does not prove an email was sent. If the form renders but enquiries never reach the inbox, follow our [WordPress form email troubleshooting guide](/blog/wordpress-contact-form-not-sending-emails).

## Request a targeted WordPress repair

You may only need a configuration change, template correction or compatibility fix. A full redesign is rarely the first step.

If your website is showing shortcode text, [request a WordPress repair quote](/wordpress-technical-support#service-enquiry). Share the affected URL and what the form should do. We agree scope, access and acceptance checks before making changes.
