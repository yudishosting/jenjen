const http = require("http");
const fs = require("fs");
const os = require("os");
const path = require("path");
const apiHandler = require("./api/index");

const ROOT_DIR = __dirname;
const HOST = "0.0.0.0";
const PORT = Number(process.env.PORT) || 3000;

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".mp3": "audio/mpeg",
  ".m4a": "audio/mp4",
  ".ogg": "audio/ogg",
  ".wav": "audio/wav",
  ".aac": "audio/aac",
  ".svg": "image/svg+xml"
};

function sendFile(req, res, filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || "application/octet-stream";

  fs.stat(filePath, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Not found");
      return;
    }

    const range = req.headers.range;
    if (range) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
      if (!match) {
        res.writeHead(416, { "Content-Range": `bytes */${stat.size}` });
        res.end();
        return;
      }

      const start = match[1] ? parseInt(match[1], 10) : 0;
      const end = match[2] ? Math.min(parseInt(match[2], 10), stat.size - 1) : stat.size - 1;
      if (start > end || start >= stat.size) {
        res.writeHead(416, { "Content-Range": `bytes */${stat.size}` });
        res.end();
        return;
      }

      res.writeHead(206, {
        "Content-Range": `bytes ${start}-${end}/${stat.size}`,
        "Accept-Ranges": "bytes",
        "Content-Length": end - start + 1,
        "Content-Type": contentType,
        "Cache-Control": "no-cache"
      });
      fs.createReadStream(filePath, { start, end }).pipe(res);
      return;
    }

    res.writeHead(200, {
      "Content-Type": contentType,
      "Content-Length": stat.size,
      "Accept-Ranges": "bytes",
      "Cache-Control": "no-cache"
    });
    fs.createReadStream(filePath).pipe(res);
  });
}

const server = http.createServer((req, res) => {
  const rawPath = (req.url || "/").split("?")[0];

  if (rawPath.startsWith("/api/")) {
    apiHandler(req, res).catch((err) => {
      res.writeHead(500, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ error: err.message || "Internal server error" }));
    });
    return;
  }

  let relPath;
  try {
    if (rawPath === "/") {
      relPath = "index.html";
    } else if (rawPath === "/admin" || rawPath === "/admin/") {
      relPath = "admin.html";
    } else {
      relPath = decodeURIComponent(rawPath).replace(/^\/+/, "");
    }
  } catch {
    res.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Bad request");
    return;
  }

  const fullPath = path.resolve(ROOT_DIR, relPath);
  const relNormalized = path.relative(ROOT_DIR, fullPath).replace(/\\/g, "/");

  if (
    !relNormalized ||
    relNormalized.startsWith("..") ||
    path.isAbsolute(relNormalized) ||
    relNormalized === "data" ||
    relNormalized.startsWith("data/") ||
    relNormalized === "api" ||
    relNormalized.startsWith("api/") ||
    relNormalized === "node_modules" ||
    relNormalized.startsWith("node_modules/") ||
    relNormalized === "server.js" ||
    relNormalized === "package.json" ||
    relNormalized === "package-lock.json" ||
    relNormalized === "vercel.json" ||
    relNormalized === "untuk-jane.zip"
  ) {
    res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Forbidden");
    return;
  }

  sendFile(req, res, fullPath);
});

function getLanUrls(port) {
  const urls = [];
  const nets = os.networkInterfaces();
  for (const entries of Object.values(nets)) {
    for (const net of entries || []) {
      if (net.family === "IPv4" && !net.internal && !net.address.startsWith("169.254.")) {
        urls.push(`http://${net.address}:${port}`);
      }
    }
  }
  return urls;
}

function start(port) {
  server.once("error", (err) => {
    if (err.code === "EADDRINUSE" && port !== 0) {
      start(0);
      return;
    }
    throw err;
  });

  server.listen(port, HOST, () => {
    const actualPort = server.address().port;
    console.log(`Server berjalan di http://localhost:${actualPort} (listen ${HOST}:${actualPort})`);
    for (const lanUrl of getLanUrls(actualPort)) {
      console.log(`Akses jaringan lokal (HP/Wi-Fi): ${lanUrl}`);
    }
  });
}

start(PORT);
