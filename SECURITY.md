# Security

Compose City is not published yet and has no public issue tracker. Until it is, report problems directly to the maintainer.

What matters most here:
- any way for a pasted compose file to leave the browser (a request, a beacon, a referrer, a third-party resource);
- any way for pasted text to run as code or markup on the page;
- a result that differs from what the `kagectl` CLI says for the same file.

The page ships a Content Security Policy with `connect-src 'none'`, and `e2e/site.spec.ts` checks that pasted text never appears in any request.
