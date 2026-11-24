// dev builds only: commands from scripts/dev-server.mjs (curl "localhost:8794/dev/go?to=...")
// so the simualtor can be driven + checked w/o touching it.
//   home | text | about            go to a screen
//   lesson:<id>                    a lesson's page
//   practice:<id>[:<index>]        a lesson's round, at an item
//   settext:<url-encoded text>     fill My text
//   reset                          forget everything the app stored
//   primary | listen | again | next | skip | back | slow | voice | clip | closeclip   practice screen buttons
//   pick:<word>                    tap a word in a practice sentence
//   faketake                       use the other speaker's recording as your take (sim mic records silence)
//   word:<n> | read | practise     My text: tap the nth word, read it out, practise
type Listener = (command: string) => void
const listeners = new Set<Listener>()
export const onDevCommand = (l: Listener) => (listeners.add(l), () => void listeners.delete(l))
export const emitDevCommand = (c: string) => listeners.forEach((l) => l(c))
