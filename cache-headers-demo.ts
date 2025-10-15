/**
 * cache-headers-demo.ts
 * Demonstrates HTTP caching headers using Express + a visual HTML demo page.
 */

import express from "express";
import type { Request, Response } from "express";


const app = express();
const PORT = 3000;

app.get("/no-store", (req: Request, res: Response) => {
  res.set("Cache-Control", "no-store");
  res.set("Pragma", "no-cache");
  res.json({
    route: "/no-store",
    message: "Never cached (always from network)",
    time: new Date().toISOString(),
  });
});

app.get("/no-cache", (req: Request, res: Response) => {
  res.set("Cache-Control", "no-cache");
  res.set("ETag", '"v1"');
  res.json({
    route: "/no-cache",
    message: "Can be cached but must revalidate each time",
    time: new Date().toISOString(),
  });
});

app.get("/short-cache", (req: Request, res: Response) => {
  res.set("Cache-Control", "public, max-age=10, must-revalidate");
  res.set("ETag", '"short-v1"');
  res.set("Last-Modified", new Date(Date.now() - 10000).toUTCString());
  res.json({
    route: "/short-cache",
    message: "Cached for 10 seconds; then revalidated",
    time: new Date().toISOString(),
  });
});

app.get("/static/app.abc123.js", (req: Request, res: Response) => {
  res.type("application/javascript");
  res.set("Cache-Control", "public, max-age=31536000, immutable");
  res.send(`// app.abc123.js
console.log("Static file served at ${new Date().toISOString()}");
`);
});

app.get("/vary", (req: Request, res: Response) => {
  res.set("Cache-Control", "public, max-age=30");
  res.set("Vary", "User-Agent");
  res.json({
    route: "/vary",
    userAgent: req.headers["user-agent"],
    message: "Response varies by User-Agent header",
    time: new Date().toISOString(),
  });
});

app.get("/private", (req: Request, res: Response) => {
  res.set("Cache-Control", "private, max-age=20");
  res.json({
    route: "/private",
    message: "Can be cached only by the user's browser (not shared caches)",
    user: "user123",
    time: new Date().toISOString(),
  });
});


app.get("/stale-revalidate", (req: Request, res: Response) => {
  res.set("Cache-Control", "public, max-age=5, stale-while-revalidate=20");
  res.json({
    route: "/stale-revalidate",
    message: "Served instantly from cache while revalidating in background",
    time: new Date().toISOString(),
  });
});

app.get("/stale-if-error", (req: Request, res: Response) => {
  res.set("Cache-Control", "public, max-age=5, stale-if-error=60");
  res.json({
    route: "/stale-if-error",
    message: "Browser may serve cached copy if the server errors",
    time: new Date().toISOString(),
  });
});

app.get("/expires", (req: Request, res: Response) => {
  const expiresAt = new Date(Date.now() + 10 * 1000).toUTCString();
  res.set("Expires", expiresAt);
  res.json({
    route: "/expires",
    message: "Uses the old Expires header (10s lifetime)",
    expiresAt,
    time: new Date().toISOString(),
  });
});

app.get("/no-transform", (req: Request, res: Response) => {
  res.set("Cache-Control", "public, max-age=60, no-transform");
  res.json({
    route: "/no-transform",
    message: "Intermediaries cannot modify the payload (no compression/transformation)",
    time: new Date().toISOString(),
  });
});

app.get("/demo.html", (req: Request, res: Response) => {
  res.type("html").send(`
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>HTTP Cache Headers Demo</title>
  <style>
    body { font-family: system-ui, sans-serif; margin: 2em; background: #fafafa; }
    h1 { color: #333; }
    table { border-collapse: collapse; width: 100%; margin-top: 1em; }
    th, td { border: 1px solid #ccc; padding: 8px; text-align: left; }
    th { background: #eee; }
    td.ok { color: green; }
    td.cached { color: orange; }
    td.error { color: red; }
    button { margin-bottom: 1em; padding: 8px 14px; font-size: 1em; cursor: pointer; }
  </style>
</head>
<body>
  <h1>HTTP Cache Headers Demo</h1>
  <button onclick="loadAll()">Fetch all endpoints</button>
  <table id="results">
    <tr>
      <th>Endpoint</th>
      <th>Time (ms)</th>
    </tr>
  </table>

  <script>
    const endpoints = [
      "/no-store",
      "/no-cache",
      "/short-cache",
      "/static/app.abc123.js",
      "/vary",
      "/private",
      "/stale-revalidate",
      "/stale-if-error",
      "/expires",
      "/no-transform"
    ];


    async function fetchEndpoint(url) {
      const start = performance.now();
      const response = await fetch(url, { cache: "default" });
      const duration = (performance.now() - start).toFixed(0);

      return {
        url,
        duration
      };
    }

    async function loadAll() {
      const table = document.getElementById("results");
      table.innerHTML =
        "<tr><th>Endpoint</th><th>Time (ms)</th></tr>";

      for (const endpoint of endpoints) {
        try {
          const { url, duration } = await fetchEndpoint(endpoint);
          const tr = document.createElement("tr");
          tr.innerHTML = \`
            <td>\${url}</td>
            <td>\${duration}</td>
          \`;
          table.appendChild(tr);
        } catch (err) {
          const tr = document.createElement("tr");
          tr.innerHTML = \`
            <td>\${endpoint}</td>
            <td class="error">Error</td>
            <td>-</td>
            <td>-</td>
          \`;
          table.appendChild(tr);
        }
      }
    }

    loadAll();
  </script>
</body>
</html>
  `);
});


app.listen(PORT, () => {
  console.log(`Cache Headers Demo running at: http://localhost:${PORT}/demo.html`);
});
