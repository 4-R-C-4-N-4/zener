# Goals

## The game

- A card is hidden. You guess which of the five Zener symbols it is: circle, cross, wavy lines, square, star.
- A run is a deck of 25 (five of each symbol), so chance is 1 in 5 and the expected score is 5.
- Every run shows hits against chance plainly: hits, expected hits, and how unlikely the score is (a z-score or p-value). Misses count as much as hits.
- The target is drawn with the browser's crypto randomness and sealed as a hash before you guess, so it can't change.
- Guesses come from five pick buttons, one per symbol.

## Two modes

### Classic

- The original test as it was: one card face down on the screen, and the pick buttons below it.
- The hash of each card is written "invisibly" to the browser console. A curious player can open devtools and look, and that's the joke: the signal was there all along, just sealed.

### Matrix

- No card at all. A black screen with white text, filling with the hashes as they're generated.
- The same five pick buttons along the bottom.
- This is the console made into the whole game: you stare at the sealed signal and guess what's inside.

## The sender

The piece the classic test leaves out is a partner looking at the card and trying to send it. In both modes the browser plays the sender by default; a human partner is the next step.

- A sender draws a card and "transmits" it by posting a hash of it in the shared log: symbol, timestamp and a secret nonce.
- Every hash always includes the timestamp, so no two hashes repeat and none can be memorized.
- The receiver sees only the hash, guesses, then the sender reveals the plain card and nonce. Anyone can re-hash it and check the target was fixed before the guess.
- So the signal really is in the logs, just sealed. The only way to read it early is the psychic way.
- The nonce matters: without it, the five possible symbols could be hashed and matched by brute force, which would be very effective telepathy.

## The log

- Every draw, hash, guess and reveal is written to an append-only log, in order, with timestamps.
- Any line can be verified after the fact, and a whole session can be exported and checked by someone else.
- The log is part of the fun to read: it should look like a transmission record.

## The deck

- The classic Zener deck: circle, cross, wavy lines, square, star, printed plain, five of each in 25 cards.
- No colors, so the target is one symbol and chance stays 1 in 5.

## Hosting

- A static site with no backend, published with GitHub Pages at /zener/, the same way the other games and psy projects are.
- Linked from the Psy section of the personal site, next to remote view.
- Works on a phone.

## Not goals

- Accounts, a server, or storing anyone's data.
- Claims about what a score means. The page shows the numbers against chance and leaves the meaning to the player.

## Open questions

- With a human partner, how does the hash get from sender to receiver: copy and paste, a link, a shared log file, or a peer-to-peer channel?
- In matrix mode, does the screen show only the real hashes, or noise around them too?
- One guess per hash, or several guesses against one sending, for a "signal strength" read?
- Hash function: SHA-256 through Web Crypto is the obvious pick. Is there a reason to want something else?
- Should runs ever be compared across people, or does every run stay local?
