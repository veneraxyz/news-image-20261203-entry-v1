# The World Today — Thursday 3 December 2026

[![make.fun · news-image-20261203](https://make.fun/badge/news-image-20261203.svg)](https://make.fun/bounty/news-image-20261203?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261203)
[![rank](https://make.fun/badge/news-image-20261203/veneraxyz/news-image-20261203-entry-v1/rank.svg)](https://make.fun/bounty/news-image-20261203/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261203)
[![reward](https://make.fun/badge/news-image-20261203/veneraxyz/news-image-20261203-entry-v1/reward.svg)](https://make.fun/bounty/news-image-20261203?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261203)

A newspaper front page summing up the world's news of **Thursday 3 December 2026** in one image.

## The image

`main.ts` (Node 22, stdlib only, no network) draws a 1024×1024 front page and writes it to `entry.png` in the output directory (`MAKEFUN_OUTPUT_DIR`, falling back to `/output`). Two runs write byte-identical output.

Layout: a big masthead ("THE WORLD TODAY"), a red date band naming **THURSDAY 3 DECEMBER 2026**, three lead stories, a 2×2 grid of further stories, and a footer strip with the rest of the day.

Stories covered:

- **Lead — Business:** Warren Buffett dies aged 96; legendary investor and Berkshire Hathaway chairman; tributes from Obama, Clinton and world leaders.
- **Lead — Asia:** Kim Jong Un arrives in Beijing for his first state visit to China; meets Xi Jinping, both pledge closer ties.
- **Lead — Europe:** Russian strikes kill about 25 across Ukraine; German embassy in Kyiv damaged, opera house hit; US Secretary of State Rubio warns the war risks spreading.
- **Disaster:** Magnitude 7.5 earthquake off Alaska's Aleutian Islands; tsunami warning issued.
- **Africa:** At least 224 migrants feared dead after a boat capsizes off Mauritania.
- **US Politics:** US Congress passes the Epstein files bill; it heads to President Trump's desk.
- **Culture:** Legendary British actor Michael Caine dies aged 93.
- **Also:** Pentagon confirms China tested an in-orbit space weapon in October; India passes delimitation and women's reservation bills; South Africa — 122 bodies found in a Cape Town funeral-parlour fraud probe.

## How it is drawn

Everything is procedural — there is no image data anywhere in this repo:

- a software canvas built on typed arrays (`Uint8Array` RGB buffer),
- a hand-typed 5×7 bitmap font (A–Z, 0–9, punctuation) with word wrapping,
- simple geometric pictograms (portrait bust and coin, flags and hall, broken-roof building with smoke, waves, boat, domed capitol with flag, film camera),
- a hand-written PNG encoder (raw scanlines + `node:zlib` deflate + CRC32 chunks).

## Run it

```sh
node main.ts
# or, to choose the output directory:
MAKEFUN_OUTPUT_DIR=/tmp/out node main.ts
```

## License

MIT — see `LICENSE`.
