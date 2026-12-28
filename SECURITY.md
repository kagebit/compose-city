# Security

Report problems privately to `kagebit.factoid863@aleeas.com`. Please don't open a public issue for a vulnerability.

What matters most here:
- any way for a pasted compose file to leave the browser (a request, a beacon, a referrer, a third-party resource);
- any way for pasted text to run as code or markup on the page;
- a result that differs from what the `kagectl` CLI says for the same file.

The page ships a Content Security Policy with `connect-src 'none'`, and `e2e/site.spec.ts` checks that pasted text never appears in any request.
