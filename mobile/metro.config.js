const http = require('node:http');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
const defaultEnhanceMiddleware = config.server.enhanceMiddleware;

config.server.enhanceMiddleware = (middleware, server) => {
  const next = defaultEnhanceMiddleware(middleware, server);
  return (req, res, done) => {
    if (!req.url.startsWith('/api/')) {
      return next(req, res, done);
    }

    const headers = { accept: 'application/json' };
    for (const name of ['authorization', 'content-type', 'content-length']) {
      if (req.headers[name]) headers[name] = req.headers[name];
    }

    const upstream = http.request({
      hostname: '127.0.0.1',
      port: 8080,
      method: req.method,
      path: req.url,
      headers,
    }, (response) => {
      res.writeHead(response.statusCode, {
        'Content-Type': response.headers['content-type'] || 'application/json',
      });
      response.pipe(res);
    });

    upstream.setTimeout(12000, () => upstream.destroy());
    upstream.on('error', () => {
      if (res.headersSent) return res.destroy();
      res.writeHead(503, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: { message: 'Backend lokal belum bisa diakses di port 8080.' } }));
    });
    res.on('close', () => upstream.destroy());
    req.pipe(upstream);
  };
};

module.exports = config;
