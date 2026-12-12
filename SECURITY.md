# Security

This page asks for an API key, so here is exactly what it does with it, and what it can't protect against.

## What the page does

- **No server.** The page is 2 static files. Live calls go from your browser straight to `https://api.anthropic.com/v1/messages`, with the header `anthropic-dangerous-direct-browser-access: true`.
- **Tab only.** The key is kept in `sessionStorage`. It's gone when you close the tab, and other tabs and sites can't read it. "Forget key" removes it at once.
- **1 allowed destination.** The Content-Security-Policy in `index.html` allows network connections to `api.anthropic.com` only, and scripts from this site only (`app.js`). If a bug or an injected script tries to send the key to another site, the browser blocks the request.
- **No third-party code.** No CDN scripts, fonts, analytics or trackers. You can read all of `app.js` in about 10 minutes.
- **No referrer.** The page sends no referrer to other sites.

## What it can't protect against

- **Your own browser.** Anyone with access to your browser and its developer tools can see the key while the tab is open. Browser extensions with "read and change all sites" permission can read it too.
- **A changed copy.** A fork or a mirror can remove these protections. Use the page only from a source you trust, or run it locally from a clone you have read.
- **Spending.** A leaked key can be used until you revoke it.

## What we recommend

1. Make a separate API key for this page in the Anthropic Console.
2. Give its workspace a low monthly spend limit.
3. Revoke the key when you're done learning.

## Reporting a problem

Open a GitHub issue with no secrets in it. For something sensitive, use GitHub's private vulnerability reporting on this repository.
