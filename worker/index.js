import { handleWhatsApp } from './whatsapp.js';

export default {
  fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/whatsapp') {
      return handleWhatsApp(request, env, url);
    }

    return env.ASSETS.fetch(request);
  },
};
