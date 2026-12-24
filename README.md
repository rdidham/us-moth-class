# US Moth Class Association

A static Astro site. Use Node.js 22.23.4 or newer and npm.

```sh
npm ci
npm run dev
```

Run `npm run build` to generate `dist/`, then `npm run preview` to serve the build locally. Cloudflare Pages builds the static site and deploys the WhatsApp function from `functions/` in the same Git deployment. The Astro preview alone serves only the static site.

## Updating the site

- Edit regatta dates, regional events, and the PayPal link in `src/pages/index.astro`.
- Keep source photographs and logos in `static/`. Astro generates optimized variants at build time. The fonts and Font Awesome icons are also bundled locally.
- The WhatsApp icons lead to the class resources. The **Join Group** button and email fallback live in `src/components/JoinGroup.astro`.
- The contact form in `src/components/Contact.astro` opens a draft in the visitor’s mail app. It does not store or send submissions. The displayed email address also works as a direct link.

## WhatsApp invitations on Cloudflare Pages

A shared invite can be reused outside this website. Reset the old link in WhatsApp before activating the new one, and remove the old distribution path on Wix. Where available, enable **Approve new participants** in the group's permissions. If you prefer to review every request by email, leave all three settings below unset.

1. Create a [Managed Turnstile widget](https://developers.cloudflare.com/turnstile/get-started/widget-management/dashboard/) in Cloudflare. Add the production hostnames where visitors actually use the site. Only allow the project's specific Pages hostname if you want to offer joining there too.
2. In the Pages project, open **Settings → Variables and Secrets** and add the following values to **Production**. Keep the private invite out of preview deployments.

   | Name | Type | Value |
   | --- | --- | --- |
   | `PUBLIC_TURNSTILE_SITE_KEY` | Plain text | Public widget sitekey, available to Astro at build time |
   | `TURNSTILE_SECRET_KEY` | Encrypted secret | Secret from the same Turnstile widget |
   | `WHATSAPP_JOIN_LINK` | Encrypted secret | Full, newly generated HTTPS invite on `chat.whatsapp.com` |

3. Deploy through the existing Pages Git integration using `npm run build` and output directory `dist`. Redeploy after changing any value. No separate Worker or Astro adapter is required.
4. Test **Join Group** on the production hostname in a private window. Verify it opens the correct WhatsApp group. A direct visit to `/api/whatsapp` should return HTTP 405 without a link. No widget key or disabled JavaScript shows **Request Invite**, which opens the contact form. Verification failures offer a retry or an email request.
5. On a Cloudflare-proxied custom domain, consider a [WAF rate limiting rule](https://developers.cloudflare.com/waf/rate-limiting-rules/) matching `(http.request.uri.path eq "/api/whatsapp")`. A starting point is to block for 10 seconds after 5 requests from the same IP in 10 seconds. Adjust for shared networks at regattas. This rule only covers traffic through that zone.

The widget loads on demand. The Pages Function validates each single-use token with Cloudflare's Siteverify API and checks the hostname and `whatsapp_join` action. Only a successful check returns the invite, with caching disabled. Do not prefix either secret with `PUBLIC_` or commit real values.

Run `npm test` for the function tests. They mock Siteverify and require no credentials. Cloudflare's [dummy Turnstile keys](https://developers.cloudflare.com/turnstile/troubleshooting/testing/) cannot pass the hostname and action checks. Use a separate real widget and a disposable invite for end-to-end staging tests.
