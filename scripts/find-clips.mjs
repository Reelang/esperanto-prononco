#!/usr/bin/env node
// finds a real video moment for every lesson word via reelang's public api and writes
// src/pack/clips.json. the app only reads that file, it never calls the api itself.
//
//   npm run clips                  all lesson words
//   npm run clips -- kato domo     just these, the rest stays as is
//
// needs REELANG_API_KEY in .env (never commit it). free key:
// https://reelang.com/vocab-comprehensible-input-api-for-developers
// every word that finds a video costs one lookup, there are 91 words. api docs: https://api.reelang.com/docs
import fs from "node:fs";

try { process.loadEnvFile(new URL("../.env", import.meta.url)); } catch {} // no .env is fine if it's set in the shell
const API = "https://api.reelang.com/v1/vocab";
const KEY = process.env.REELANG_API_KEY;
if (!KEY) throw new Error("no REELANG_API_KEY: put it in .env (see .env.example)");

const packFile = new URL("../src/pack/pack.json", import.meta.url);
const clipsFile = new URL("../src/pack/clips.json", import.meta.url);
const pack = JSON.parse(fs.readFileSync(packFile, "utf8"));
const only = process.argv.slice(2).map((w) => w.toLowerCase());
const words = pack.lessons.flatMap((l) => l.words.map((w) => w.eo)).filter((w) => !only.length || only.includes(w));
const clips = only.length && fs.existsSync(clipsFile) ? JSON.parse(fs.readFileSync(clipsFile, "utf8")) : {};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// the api matches substrings ("kato" is in "katolika"), we want the word on its own.
// \p{L} instead of \b bc \b doesnt know ĉ ĝ ŝ etc
const wholeWord = (w) => new RegExp(`(?<!\\p{L})${w}(?!\\p{L})`, "iu");

// spread the words over as many videos as we can, a video already used only wins if nothing else fits
const used = new Set(Object.values(clips).map((c) => c.slug));

async function lookup(word) {
  const r = await fetch(`${API}?${new URLSearchParams({ query: word, lang_variants: "eo" })}`, { headers: { Authorization: `Bearer ${KEY}` } });
  if (r.status === 404) return [];
  if (r.status === 429) throw new Error("out of lookups on this key: " + (await r.text()));
  if (!r.ok) throw new Error(`${word}: http ${r.status} ${await r.text()}`);
  return (await r.json()).results;
}

for (const word of words) {
  const re = wholeWord(word.normalize("NFC"));
  // results come recommended-first, keep that order
  const hits = (await lookup(word)).flatMap((v) => v.snippets.filter((s) => re.test(s.text.normalize("NFC"))).slice(0, 1).map((s) => ({ v, s })));
  const pick = hits.find((h) => !used.has(h.v.id)) ?? hits[0];
  if (pick) {
    used.add(pick.v.id);
    clips[word] = { slug: pick.v.id, segment: pick.s.segment_id, creator: pick.v.creator?.name ?? "", line: pick.s.text.trim() };
  } else delete clips[word];
  console.log(word.padEnd(16), pick ? `${pick.v.id} · ${pick.s.text.trim()}` : "-");
  await sleep(250);
}

// same order as the lessons, one word per line so diffs stay readable
const order = pack.lessons.flatMap((l) => l.words.map((w) => w.eo)).filter((w) => clips[w]);
const out = "{\n" + order.map((w) => `  ${JSON.stringify(w)}: ${JSON.stringify(clips[w]).replace(/","/g, '", "').replace(/":/g, '": ').replace(/,"/g, ', "')}`).join(",\n") + "\n}\n";
fs.writeFileSync(clipsFile, out);
console.log(`\n${order.length} of ${pack.lessons.reduce((n, l) => n + l.words.length, 0)} words have a video`);
