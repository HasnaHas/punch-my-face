# Prerecorded Human Voice Reaction Assets

Place your prerecorded `.wav` or `.mp3` human voice clips in the folders below.
**STRICTLY NO MUSIC.** Only short spoken character reactions!

## Folder Map

- `first/`
  - `ouch.wav` — "OUCH!"
  - `hey.wav` — "HEY!"
  - `what-was-that.wav` — "WHAT WAS THAT?"
- `medium/`
  - `stoppp.wav` — "STOPPP!"
  - `why-me.wav` — "WHY ME?"
  - `please-have-mercy.wav` — "PLEASE HAVE MERCY!"
- `strong/`
  - `ooooow.wav` — "OOOOOW!"
  - `my-face.wav` — "MY FACE!"
  - `cant-take-anymore.wav` — "I CAN'T TAKE THIS ANYMORE!"
- `max/`
  - `retiring.wav` — "I AM RETIRING!"
  - `call-police.wav` — "SOMEONE CALL THE POLICE!"
  - `final-day.wav` — "THIS IS MY FINAL DAY!"
- `restart/`
  - `fresh-face.wav` — "FRESH FACE! LET'S GO AGAIN!"
- `change/`
  - `new-victim.wav` — "NEW VICTIM DETECTED!"

The `useAudio` hook automatically tries to load and play each local WAV clip first.
If a clip file has not been added yet, it handles the missing asset gracefully without crashing and falls back to the browser's spoken voice synthesis (only after user interaction and when Voice is enabled).
