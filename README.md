# US Moth Class Association

Astro builds the static site. Cloudflare Workers serves the files in `dist/` and handles `POST /api/whatsapp` in `worker/index.js`.

## Local development

Use Node.js 22.23.4 or newer and npm. Run `npm ci` after cloning.

- `npm run dev` starts Astro with live reload for site edits.
- `npx wrangler dev` builds Astro and runs the full site with the Worker locally.
- `npm test` runs the routing and WhatsApp verification tests with a simulated Siteverify response.
- `npx wrangler deploy --dry-run` builds and bundles the deployment without uploading it.

## Deploy to Cloudflare Workers

From an authenticated checkout, run:

```sh
npx wrangler deploy
```

Wrangler runs `npm run build` automatically using [wrangler.jsonc](wrangler.jsonc). For automatic deployments, connect the GitHub repository in [Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/) and use these settings.

| Setting | Value |
| --- | --- |
| Worker name | `us-moth-class` |
| Production branch | `main` |
| Root directory | Repository root |
| Build command | Leave blank to avoid building Astro twice |
| Deploy command | `npx wrangler deploy` |

Remove any previous deploy command that compiles Pages Functions or writes a Wrangler config. Manage custom domains on the Worker in **Settings → Domains & Routes**. Verify the site on its Workers URL before moving a live domain.

## WhatsApp invitations

Create a [Managed Turnstile widget](https://developers.cloudflare.com/turnstile/get-started/widget-management/dashboard/) and allow the hostnames that will offer invitations. The public key is read when Astro builds the site. The Worker needs two private values at request time.

| Name | Cloudflare setting | Value |
| --- | --- | --- |
| `PUBLIC_TURNSTILE_SITE_KEY` | Settings → Build → Build variables and secrets | Public widget sitekey |
| `TURNSTILE_SECRET_KEY` | Settings → Variables and Secrets → Secret | Secret for the same widget |
| `WHATSAPP_JOIN_LINK` | Settings → Variables and Secrets → Secret | Full HTTPS invite on `chat.whatsapp.com` |

For a local CLI deployment, supply the public sitekey in the shell or in the Git-ignored `.env.local` file before running Wrangler. Cloudflare's build variables are only available to hosted builds. Set production secrets on the Worker. Never add them to the Wrangler config or prefix them with `PUBLIC_`. For local testing, use a separate widget and disposable invite in `.env.local`.

Without a public sitekey or JavaScript, visitors see **Request Invite**, which opens the contact form. Without either runtime secret, the Worker withholds the invite. A direct visit to `/api/whatsapp` should return HTTP 405. Test **Join Group** on an allowed hostname after deployment. The Worker checks both the hostname and the `whatsapp_join` action, so Cloudflare's [dummy keys](https://developers.cloudflare.com/turnstile/troubleshooting/testing/) cannot complete the production flow.

Anyone who has the link can share it outside the site. Reset compromised invites in WhatsApp and update the Worker secret. Enable **Approve new participants** where available. For a proxied custom domain, consider a [rate limiting rule](https://developers.cloudflare.com/waf/rate-limiting-rules/) matching `(http.request.uri.path eq "/api/whatsapp")`. Start with 5 requests per IP in 10 seconds and adjust for shared networks at regattas.

## Updating the site

- Edit regatta dates, regional events, and the PayPal link in `src/pages/index.astro`.
- Keep source photographs and logos in `static/`. Astro generates optimized variants at build time. The fonts and Font Awesome icons are also bundled locally.
- The WhatsApp icons lead to the class resources. The **Join Group** button and email fallback live in `src/components/JoinGroup.astro`.
- The contact form in `src/components/Contact.astro` opens a draft in the visitor’s mail app. It does not store or send submissions.

