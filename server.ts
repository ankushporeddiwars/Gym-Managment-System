import { APP_BASE_HREF } from '@angular/common';
import { CommonEngine } from '@angular/ssr';
import express from 'express';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import bootstrap from './src/main.server';
import { environment } from './src/config/api-endpoint-settings';
import { isPrivatePath, sitemap } from './src/services/seo/seo-rules';
import { SERVER_STATUS } from './src/services/seo/server-status';

// The Express app is exported so that it can be used by serverless Functions.
export function app(): express.Express {
  const server = express();
  const serverDistFolder = dirname(fileURLToPath(import.meta.url));
  const browserDistFolder = resolve(serverDistFolder, '../browser');
  const indexHtml = join(serverDistFolder, 'index.server.html');

  const commonEngine = new CommonEngine();
  const siteOf = (req: express.Request) => environment.siteUrl || `${req.protocol}://${req.headers.host}`;

  server.set('view engine', 'html');
  server.set('views', browserDistFolder);

  // Login and everything behind it stay open for Google to visit, because only then it can read that it must not show them.
  server.get('/robots.txt', (req, res) => {
    res.type('text/plain').send(`User-agent: *\nAllow: /\n\nSitemap: ${siteOf(req)}/sitemap.xml\n`);
  });

  // Made new for every visit, so a new gym is in it at once.
  server.get('/sitemap.xml', async (req, res) => {
    try {
      const answer = await fetch(`${environment.endPointUrl}api/Public/Gym?search=`, { signal: AbortSignal.timeout(10_000) });
      if (!answer.ok) {
        throw new Error(`The API answered ${answer.status}`);
      }
      res.type('application/xml').send(sitemap(await answer.json(), siteOf(req)));
    } catch (error) {
      console.error('The sitemap could not be made.', error);
      res.status(503).type('text/plain').send('Please try again later.');
    }
  });

  // Serve static files from /browser
  server.get('**', express.static(browserDistFolder, {
    maxAge: '1y',
    index: 'index.html',
  }));

  // All regular routes use the Angular engine
  server.get('**', (req, res, next) => {
    const { protocol, originalUrl, baseUrl, headers } = req;

    if (isPrivatePath(req.path)) {
      res.setHeader('X-Robots-Tag', 'noindex');
    }
    commonEngine
      .render({
        bootstrap,
        documentFilePath: indexHtml,
        url: `${protocol}://${headers.host}${originalUrl}`,
        publicPath: browserDistFolder,
        providers: [
          { provide: APP_BASE_HREF, useValue: baseUrl },
          { provide: SERVER_STATUS, useValue: (status: number) => res.status(status) },
        ],
      })
      .then((html) => res.send(html))
      .catch((err) => next(err));
  });

  return server;
}

function run(): void {
  const port = process.env['PORT'] || 4000;

  // Start up the Node server
  const server = app();
  server.listen(port, () => {
    console.log(`Node Express server listening on http://localhost:${port}`);
  });
}

run();
