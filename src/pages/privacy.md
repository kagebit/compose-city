---
layout: ../layouts/Legal.astro
title: Privacy
description: What Compose City does with your compose file and your visit, in plain facts.
lang: en
page: privacy
---

**Controller & privacy contact:** kagebit · `privacy@kagebit.qzz.io` (for security reports, use [GitHub Security Advisories](https://github.com/kagebit/compose-city/security/advisories/new)).

## Your compose file never leaves the browser

Compose City reads the compose file you paste, or the example you pick, **in your browser**. Parsing, the grade, the findings, the fix and the city all run on your machine. The file is not uploaded, stored or logged anywhere.

This is enforced, not just promised: the page's Content Security Policy sets `connect-src 'none'`, which stops the page from making any network request (fetch, beacon or socket) after it loads. The project's own browser test checks that no request carries the file.

## Share links

A share link holds your compose file inside the link itself, after the `#` (`#c=…`). Browsers never send that part of a link to a server, so the site that serves the page does not receive it. But **anyone who has the link can read the file**: it is compressed, not encrypted. For that reason, Compose City refuses to make a link for a file that looks like it contains a password, token or other secret, or that it cannot parse.

## The share card

The 1200 × 630 image is drawn in your browser and saved to your device. It is not uploaded.

## What the site stores

Nothing. No cookies, no `localStorage`, no analytics, no tracking and no third-party scripts. The fonts are served by the site itself. See [Cookies and storage](/cookies/).

## Hosting

This static site is hosted on **Cloudflare Pages** (Cloudflare, Inc.). Cloudflare processes standard connection metadata (IP address, requested path, user agent and TLS metadata) to deliver the site, mitigate DDoS/automated scraping and apply security headers under Cloudflare's privacy policy. Those logs never contain your compose file, which stays strictly in the browser as described above. A small Cloudflare Pages Function also refuses known AI crawlers and scraping tools without keeping any personal record of you.

## Scope

This page covers the Compose City website. kage (the command-line tool) and pulse have their own policies.
