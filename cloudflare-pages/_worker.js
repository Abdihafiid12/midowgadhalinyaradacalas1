export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api' || url.pathname.startsWith('/api/')) {
      const upstream = new URL(url.pathname + url.search, 'https://midowgadhalinyaradacalas1.caqilalan.workers.dev');
      return fetch(new Request(upstream, request));
    }
    return env.ASSETS.fetch(request);
  },
};
