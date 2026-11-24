#!/usr/bin/env node
// checks src/lib/phonetics.ts against espeak ng's esperanto voice: same sounds and same
// stressed vowel for every word. default list is every recorded word (src/pack/recorded.json),
// or pass your own, one word per line
//   node scripts/check-phonetics.mjs [words.txt]      (needs espeak-ng and node >= 23)
import { execFileSync } from "node:child_process";
import fs from "node:fs";
const { ipa, letters } = await import("../src/lib/phonetics.ts");
const list = process.argv[2]
  ? fs.readFileSync(process.argv[2], "utf8").split("\n")
  : Object.keys(JSON.parse(fs.readFileSync(new URL("../src/pack/recorded.json", import.meta.url), "utf8")).words);
const words = list.map((w) => w.trim()).filter((w) => /^[a-zĉĝĥĵŝŭ]+$/.test(w));
// espeak puts the stress mark before the vowel, ours goes before the syllable. so compare the
// sounds w/o marks, and which vowel (counted from the start) is stressed
const strip = (s) => s.replace(/[ˈˌ͡ː\s]/g, "").replace(/g/g, "ɡ").replace(/ɪ/g, "j").replace(/ʊ/g, "w");
const stressedVowel = (s) => { const i = s.indexOf("ˈ"); if (i < 0) return -1; return [...s.slice(0, i)].filter((c) => "aeiou".includes(c)).length; };
let bad = 0, n = 0;
for (let i = 0; i < words.length; i += 400) {
  const chunk = words.slice(i, i + 400);
  const out = execFileSync("espeak-ng", ["-v", "eo", "--ipa", "-q", "--stdin"], { input: chunk.join(".\n") + ".\n", encoding: "utf8" }).split("\n").map((l) => l.trim()).filter(Boolean);
  if (out.length !== chunk.length) { console.error("line mismatch at", i, out.length, chunk.length); continue; }
  chunk.forEach((w, k) => {
    n++;
    const ours = ipa(w), theirs = out[k];
    const sameSounds = strip(ours) === strip(theirs);
    const sameStress = letters(w).filter((l) => "aeiou".includes(l)).length < 2 || stressedVowel(ours) === stressedVowel(theirs);
    if (!sameSounds || !sameStress) { bad++; if (bad <= 40) console.log(w, ours, theirs); }
  });
}
console.log(`${n} words, ${bad} differ`);
process.exit(bad ? 1 : 0);
