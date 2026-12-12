# Goals

## The game

- A card is hidden. You guess which of the five Zener symbols it is: circle, cross, wavy lines, square, star.
- A run is a deck of 25 (five of each symbol), so chance is 1 in 5 and the expected score is 5.
- Every run shows hits against chance plainly: hits, expected hits, and how unlikely the score is (a z-score or p-value). Misses count as much as hits.
- Solo mode draws the target with the browser's crypto randomness, after which it can't change.

## The sender

The piece the classic test leaves out is a partner looking at the card and trying to send it.

- A sender draws a card and "transmits" it by posting a hash of it in the shared log: shape, color, timestamp and a secret nonce.
- The receiver sees only the hash, guesses, then the sender reveals the plain card and nonce. Anyone can re-hash it and check the target was fixed before the guess.
- So the signal really is in the logs, just sealed. The only way to read it early is the psychic way.
- The nonce matters: without it, the 25 or so possible cards could be hashed and matched by brute force, which would be very effective telepathy.

## The log

- Every draw, hash, guess and reveal is written to an append-only log, in order, with timestamps.
- Any line can be verified after the fact, and a whole session can be exported and checked by someone else.
- The log is part of the fun to read: it should look like a transmission record.

## Shape and color

- The five classic symbols come first.
- Leave room for color alongside shape, so a card can be shape + color, without deciding yet how color is scored.

## Hosting

- A static site with no backend, published with GitHub Pages at /zener/, the same way the other games and psy projects are.
- Linked from the Psy section of the personal site, next to remote view.
- Works on a phone.

## Not goals

- Accounts, a server, or storing anyone's data.
- Claims about what a score means. The page shows the numbers against chance and leaves the meaning to the player.

## Open questions

- How does the hash get from sender to receiver: copy and paste, a link, a shared log file, or a peer-to-peer channel?
- If color is in, is it scored separately, as partial credit, or as one combined target (which changes chance from 1 in 5)?
- Should the sender's timestamp be part of the target, or only part of the seal?
- One guess per hash, or several guesses against one sending, for a "signal strength" read?
- Hash function: SHA-256 through Web Crypto is the obvious pick. Is there a reason to want something else?
- Should runs ever be compared across people, or does every run stay local?
