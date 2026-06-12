import fs from 'node:fs/promises';
import path from 'node:path';
import { Router } from 'express';

const router = Router();
const openApiPath = path.join(process.cwd(), 'docs', 'openapi.yaml');

router.get('/openapi.yaml', async (_req, res, next) => {
  try {
    const openApiDocument = await fs.readFile(openApiPath, 'utf8');
    res.type('text/yaml').send(openApiDocument);
  } catch (error) {
    next(error);
  }
});

router.get('/', (_req, res) => {
  res.type('html').send(`<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Rate Limited Task API Docs</title>
    <link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5/swagger-ui.css" />
    <style>
      body { margin: 0; background: #f4f6f8; }
      #swagger-ui { max-width: 1100px; margin: 0 auto; }
    </style>
  </head>
  <body>
    <div id="swagger-ui"></div>
    <script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js"></script>
    <script>
      window.ui = SwaggerUIBundle({
        url: '/docs/openapi.yaml',
        dom_id: '#swagger-ui'
      });
    </script>
  </body>
</html>`);
});

export const docsRouter = router;
