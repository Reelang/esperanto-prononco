#!/usr/bin/env node
// drives a dev build from the terminal (commands are listed in src/lib/dev.ts)
//   node scripts/dev-server.mjs [port=8794]
//   curl "localhost:8794/dev/go?to=practice:ch:2"
import http from "node:http";
let n = 0, to = "";
http.createServer((req, res) => {
  const u = new URL(req.url, "http://x");
  if (u.pathname === "/dev/go") { n++; to = u.searchParams.get("to") || ""; }
  res.setHeader("content-type", "application/json");
  res.end(JSON.stringify({ n, to }));
}).listen(Number(process.argv[2] || 8794), () => console.log("dev server on", process.argv[2] || 8794));
