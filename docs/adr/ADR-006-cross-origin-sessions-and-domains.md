# ADR-006 · Cross-origin sessions and domains

**Status** · Open – domain ownership unconfirmed

## Context

Vercel renders public and private pages. NestJS authenticates the user. The default vercel.app and onrender.com hostnames are cross-site; two HTTPS subdomains of an owned registrable domain are generally same-site but have different origins.

## Options

| Pattern | Browser path and session | Consequence for SSR |
|---|---|---|
| Same-site custom web and API hosts | Credentialed fetch to the API, explicit CORS, Secure/HttpOnly host-only API cookie. SameSite=Lax as starting point, validate identity redirects. | The web host does not receive the API host-only cookie. Fetch private data client-side, or agree a proxy/session design first. A parent-domain cookie would broaden exposure to sibling hosts and needs separate review. |
| Same-origin API proxy | The web origin forwards a fixed API path to NestJS. Restrict upstream, allowed paths, headers and methods; allow only intended Set-Cookie responses with browser-facing host/path. | Web-host cookie can reach SSR at the required path. Forward only the intended session to a fixed trusted API over HTTPS. Private responses bypass shared caches. No business rules in the proxy. |
| Direct credentialed CORS on host defaults | Cross-site cookie requires SameSite=None; Secure. Browser third-party cookie policies can still prevent session use. | Browser credentials are absent from the web-host request. SSR cannot reconstruct them. Treat as a limited test option until real browsers pass. |

## Decision

Prefer same-site custom domains if ownership is confirmed and private rendering can use the agreed cookie path. Prefer testing the same-origin proxy when authenticated SSR is required. Approve the hosted topology before staging browser or SSR integration. Keep tokens outside browser storage. Frontend rendering forwards only a cookie it actually receives; a server-side fetch does not automatically inherit browser cookies.

## Consequences

For cross-origin credentialed fetch use an exact per-environment origin allowlist, credentials enabled on client and API, and Vary: Origin when reflecting an approved origin. Never send wildcard CORS for credentialed responses. Pin redirect destinations. Require CSRF token and trusted Origin verification for unsafe methods, including session-changing actions. Secure/HttpOnly and SameSite are complementary controls.

## Risks and verification

Untrusted preview origins, sibling subdomains, proxy logs or shared SSR caches can expose sessions. Avoid wildcard preview domains. Exercise login, verification redirects, protected SSR, save-resume, refresh/logout and rejected cross-site writes in staging with third-party cookies restricted and separate production secrets.

## Official documentation

Checked 7 December 2026. [MDN CORS](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS) · [MDN Set-Cookie](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Set-Cookie)

## PR 2.2a local result

Local development topology verified for HTTP requests in the throwaway spike: API bound to loopback on an ephemeral port, allowed Origin http://localhost:31337, credentials enabled. The allowed Origin was reflected; a different localhost port received no allow-origin header and a foreign-Origin cookie write returned 403. A Node client manually forwarded cookies. Browser storage, Secure delivery over HTTPS, and proxy/SSR forwarding remain unverified. Staging and production topology still open pending domain ownership. No proxy implemented.

**V2:** verified local Nest facade with separate web Origin and API port. Origin check rejected a foreign write, CORS omitted allow-origin for the denied port. The proposed frontend link→POST exchange did not require a proxy. Hosted topology and browser delivery remain open.

**Implemented local boundary · `6ab99d8`.** Compiled Nest HTTP tests exercised separate localhost ports with explicit Origin, credentialed CORS and session-bound CSRF. The tests manually sent cookies. Domain ownership, hosted browser cookie delivery and private SSR remain open. [Verification](../26-pr-2-2a-verification.md)
