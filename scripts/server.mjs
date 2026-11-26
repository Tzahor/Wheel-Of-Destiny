import http from "node:http";
import { createHash, randomUUID } from "node:crypto";
import {
  readFileSync,
  writeFileSync,
  renameSync,
  mkdirSync,
  statSync,
  existsSync,
} from "node:fs";
import path from "node:path";
import { validate } from "../src/save.ts";
const root = path.resolve("dist"),
  data = path.resolve(process.env.SAVE_DIR || ".cloud-saves");
mkdirSync(data, { recursive: true });
const types = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webmanifest": "application/manifest+json",
};
http
  .createServer(async (req, res) => {
    const json = (status, value) => {
      res.writeHead(status, {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
      });
      res.end(JSON.stringify(value));
    };
    try {
      const url = new URL(req.url, "http://localhost"),
        match = url.pathname.match(/^\/api\/saves\/([123])$/);
      if (match) {
        const key = req.headers.authorization?.match(
          /^Bearer ([0-9a-f]{48})$/,
        )?.[1];
        if (!key) return json(401, { error: "Sync code required" });
        const file = path.join(
          data,
          createHash("sha256").update(key).digest("hex") +
            "-" +
            match[1] +
            ".json",
        );
        if (req.method === "GET")
          return existsSync(file)
            ? json(200, JSON.parse(readFileSync(file)))
            : json(404, {});
        if (req.method !== "PUT") return json(405, {});
        let body = "";
        for await (const chunk of req) {
          body += chunk;
          if (body.length > 60000) return json(413, {});
        }
        const input = JSON.parse(body),
          state = validate(input.state);
        const previous = existsSync(file)
          ? JSON.parse(readFileSync(file))
          : null;
        if (input.revision !== (previous?.revision || 0)) return json(409, {});
        const record = { revision: input.revision + 1, state };
        const temp = file + randomUUID();
        writeFileSync(temp, JSON.stringify(record));
        renameSync(temp, file);
        return json(200, record);
      }
      const file = path.resolve(
        root,
        "." +
          decodeURIComponent(
            url.pathname === "/" ? "/index.html" : url.pathname,
          ),
      );
      if (
        !file.startsWith(root + path.sep) ||
        !existsSync(file) ||
        !statSync(file).isFile()
      )
        return json(404, {});
      res.writeHead(200, {
        "Content-Type": types[path.extname(file)] || "application/octet-stream",
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "no-cache",
      });
      res.end(readFileSync(file));
    } catch (e) {
      json(400, { error: "Invalid request or storage failure" });
    }
  })
  .listen(
    Number(process.env.PORT || 4173),
    process.env.HOST || "127.0.0.1",
    () =>
      console.log(
        "Wheel of Destiny server listening on port " +
          (process.env.PORT || 4173),
      ),
  );
