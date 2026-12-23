# US Moth Class Association

A static Astro site. Use Node.js 22.23.4 or newer and npm.

```sh
npm ci
npm run dev
```

Run `npm run build` to generate `dist/`, then `npm run preview` to serve the build locally. Deploy the contents of `dist/` to any static host.

## Updating the site

- Edit regatta dates, regional events, and the PayPal link in `src/pages/index.astro`.
- Keep source photographs and logos in `static/`. Astro generates optimized variants at build time. The fonts and Font Awesome icons are also bundled locally.
- The WhatsApp icons lead to the class resources. The disabled **Join Group** button is in `src/components/Resources.astro`. Keep private invitations out of the static build when connecting a verification service.
- The contact form in `src/components/Contact.astro` opens a draft in the visitor’s mail app. It does not store or send submissions. The displayed email address also works as a direct link.
