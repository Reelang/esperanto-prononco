# Esperanto Prononco Pronunciation Trainer

<p>
  <a href="https://apps.apple.com/app/id6836628261"><img src="docs/badges/app-store.png" height="48" alt="Download on the App Store"></a>
  <a href="https://play.google.com/store/apps/details?id=com.reelang.prononco"><img src="docs/badges/google-play.png" height="48" alt="Get it on Google Play"></a>
</p>

An Esperanto pronunciation and shadowing trainer for iOS and Android. You hear
a person say a word, say it back, and the app plays the two one after the
other so you can hear the difference yourself. It has no account and no
server, and it collects nothing: your recordings stay on the phone.

<p>
  <img src="docs/screenshots/home.png" width="160" alt="Home: the lessons and your progress">
  <img src="docs/screenshots/lesson.png" width="160" alt="A lesson: the rule and its words">
  <img src="docs/screenshots/practice.png" width="160" alt="Practice: the example and your take, one above the other">
  <img src="docs/screenshots/video.png" width="160" alt="A lesson word in a real video">
  <img src="docs/screenshots/my-text.png" width="160" alt="My text: any text with its stress and IPA">
</p>

## What is in it

| Screen | What it does |
| --- | --- |
| Home | Eleven lessons, one sound or rule each, with your progress, and "My text". |
| Lesson | The rule in a few lines, then every word and sentence to tap and hear. |
| Practice | The shadowing turn (below). |
| My text | Paste any Esperanto: every word split into syllables with the stress marked, its IPA and a respelling. A word someone has recorded can be heard and practised. |
| About | Whose voices are in the app and under which licences. |

The lessons cover the five vowels, word stress, c, ĉ, ĝ, ŝ and ĵ, j and ŭ, the
tapped r, h and ĥ, and consonant clusters: 91 words and 47 sentences, all
recorded by people.

## The shadowing turn

One tap runs a whole turn (`src/screens/Practice.tsx`). The example plays, the
microphone opens, and the turn ends once you have spoken and then been quiet
for 0.9 s, or at 1.5 × the example's length plus 1 s. Then the example and
your take play back to back. After that you can go again, hear both again, or
move on. The timing rules are pure functions in `src/lib/session.ts`.

- Two loudness rows, the example above yours. The example's are stored with
  the lesson; yours come from the recorder's meter.
- "Slow" plays examples at 0.7× with the pitch kept. "Other voice" switches to
  the second speaker, where a word has one.
- An item counts as said only when speech was heard in the take.
- iOS routes playback to the earpiece while its audio session allows
  recording, so `src/lib/audio.ts` allows recording only while the microphone
  is open.

## Working out the sounds

Esperanto is written the way it sounds, and every word is stressed on its
second-to-last vowel. So `src/lib/phonetics.ts` gets syllables, the stressed
syllable, IPA and a respelling from the spelling alone, with no dictionary and
no model. The respelling follows the reading habits of the phone's language
(English, German, Spanish, French or Dutch; English for the rest). It also
reads the x-system (`cx`, `gx`, `ux`…) as the hatted letters.

`node scripts/check-phonetics.mjs` (needs `espeak-ng` and Node 23 or later)
compares it with eSpeak NG's Esperanto voice. Of the 29,391 words recorded on
Lingua Libre, 29,365 get the same sounds and stress. The other 26 are letter
names, abbreviations, and words where eSpeak reads `sh`, `ch` or `th` the
English way.

## The computer voice

"My text" accepts words nobody has recorded. For those, and for the stretches
between recorded words when it reads a whole text aloud (`src/lib/reading.ts`),
the app uses the phone's own speech engine. Nothing is shipped for it. It
borrows the Polish voice, because Polish has every Esperanto consonant and the
same stress:

- On Android the word is respelled the Polish way (`src/lib/polish.ts`,
  "ĉiuj" → "czijuj") and read by expo-speech. Known slips: s, z and c soften
  before i, a final b, d, g, v or z loses its voice, and h sounds like ĥ.
- On iOS the same voice is given each word's exact sounds in IPA, through a
  small Swift module (`modules/prononco-speech`), because expo-speech cannot
  pass IPA.

The app marks this voice with a robot icon and a note that it is not a human
recording and can be wrong. A phone without a Polish voice shows a note
instead.

## Where the voices come from

Nothing in the lessons is synthesised.

| What | Source | Licence |
| --- | --- | --- |
| Lesson words | [Lingua Libre](https://lingualibre.org) recordings on Wikimedia Commons, up to two speakers per word | CC BY-SA, per file |
| Lesson sentences | [Tatoeba](https://tatoeba.org) recordings | CC BY 4.0 (recordings), CC BY 2.0 FR (texts) |
| Any other word in "My text" | The same Commons collection, downloaded on first tap and kept on the phone | CC BY-SA, per file |

[CREDITS.md](CREDITS.md) lists every audio file with its speaker, licence and
original. Most Esperanto sentence recordings on Tatoeba are non-commercial, so
the lessons use only the roughly 400 released under CC BY 4.0.

## The videos

"In a real video" opens a moment from an Esperanto creator's video where a
person says the word, with the word marked in the subtitle line. It is
[Reelang](https://reelang.com)'s reel embed in a web view
(`src/components/ClipSheet.tsx`); the videos play from their own platforms.

Which moment each word opens is in `src/pack/clips.json`, one line per word:

```json
"libro": {"slug": "librojn-kiujn-mi-satus-legi-en-esperanto", "segment": 10231804, "creator": "Fingtam Esperanto", "line": "ĉar ĝi estas tre interesa libro."}
```

`slug` is the video's page on reelang.com, `segment` the subtitle line, and
`line` that line's text so you can see what an entry points at. The app opens
`https://reelang.com/embed/reel/<slug>?from=<segment>&to=<segment>&mark=<word>`.
A word without an entry has no video button.

The file is written by `scripts/find-clips.mjs`, which asks
[Reelang's public API](https://api.reelang.com/docs) for each lesson word
(`GET /v1/vocab?query=<word>&lang_variants=eo`), goes down the recommended
results to the first subtitle line that has the word on its own, and avoids
using one video twice. The app never calls the API; it only reads the file.

```bash
# put REELANG_API_KEY in .env (a free key: reelang.com/vocab-comprehensible-input-api-for-developers)
npm run clips              # every lesson word, 91 lookups
npm run clips -- kato      # just this word, the rest stays as it is
```

You can also edit an entry by hand.

## Lessons and recordings

The lessons, with their rules, glosses and the loudness bars of each
recording, are in `src/pack/pack.json`. The recordings are in `assets/audio/`,
each listed in `src/pack/audio.ts` (Metro only bundles files it sees in a
`require`). To add one, put the `.m4a` in `assets/audio/`, add its line to
`audio.ts` and its entry to `pack.json`, and credit it in `CREDITS.md`.

`src/pack/recorded.json` indexes every Esperanto recording on Lingua Libre, so
"My text" can find a human recording for any word.

## Running it

You need Node 20 or later, and Xcode or Android Studio. This is an Expo app
with its own native code, so it runs as a development build, not in Expo Go.

```bash
npm install
cp .env.example .env   # optional: feedback email, privacy, support and terms links
npm run ios            # or: npm run android
npm test               # phonetics, Polish respelling, reading, session timing
npm run typecheck
```

The links in `.env` show up on the About screen; any left empty are left out.
The iOS simulator records silence unless macOS has given Simulator access to
the microphone.

### Driving the app from the terminal

A development build can be moved around without touching it, which helps
when checking a change on a simulator. The commands are listed in
`src/lib/dev.ts`.

```bash
node scripts/dev-server.mjs 8794 &
EXPO_PUBLIC_PRONONCO_DEV=http://localhost:8794 npx expo start --dev-client
xcrun simctl privacy booted grant microphone com.reelang.prononco
curl "localhost:8794/dev/go?to=practice:ch:7"     # then primary, faketake, next …
```

`faketake` stands the other speaker's recording in for yours, so the
back-to-back playback can be checked on a simulator.

`npm run icon` redraws the icon and splash screen from `src/theme.json`.

## Layout

```
src/
  App.tsx            screens and navigation
  config.ts          links and email from the environment
  screens/           Home, LessonPage, Practice, MyText, About
  components/        shared UI and the video sheet
  lib/               phonetics, Polish respelling, session timing, audio, storage
  pack/              lessons, video moments (clips.json), the index of recorded words
assets/audio/        lesson recordings (see CREDITS.md)
modules/prononco-speech/   iOS module: speech from IPA
scripts/             video lookup, phonetics check, icon, dev server
```

## Licence

The code is under the [MIT licence](LICENSE). The recordings and sentences are
not: they keep their authors' Creative Commons licences, listed in
[CREDITS.md](CREDITS.md), which also covers the font and the screenshots.

Esperanto Prononco was made by [Reelang](https://reelang.com), where you can
learn languages from short videos by native speakers. Corrections to a sound
or a lesson are welcome as issues or pull requests.
