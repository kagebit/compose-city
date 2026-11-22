---
layout: ../layouts/Legal.astro
title: Privacy
description: What Compose City does with your compose file and your visit, in plain facts. Draft pending review.
lang: en
page: privacy
---

Contact details for the person or organisation responsible will be added before publication.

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

**Hosting is not decided yet.** Whoever hosts the site may keep standard access logs (for example IP address, requested page and browser). Those logs never contain your compose file, which stays in the browser as described above. This section will be completed when the host is chosen.

## Scope

This page covers the Compose City website. kage (the command-line tool) and pulse have their own policies.
