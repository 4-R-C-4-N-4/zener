# zener

Seeing the hidden shape.

A browser Zener card test. A shuffled deck of 25 holds five of each classic
symbol: circle, cross, wavy lines, square, star. You guess each card, and the
score is held up against chance (1 in 5, so 5 hits is what luck gives).

The browser plays the sender. Before you guess, each card is sealed as a
SHA-256 hash of its symbol, the time it was drawn and a secret nonce. After you
guess, the symbol and nonce are revealed, and anyone can re-hash them to check
the card was fixed in advance. The signal is in the logs, just sealed.

## How to play

- **Classic:** one card face down. Pick a symbol with the buttons, or keys 1 to 5.
  Each card's seal is written quietly to the browser console, if you want to
  go looking.
- **Matrix:** no card. A black screen fills with the seals as they're made, and
  you guess from the same buttons.

You can switch modes in the middle of a run. At the end you get hits against
chance, a z-score, the odds of doing that well by luck, and a check that every
seal matches its reveal. **Export log** saves the whole run as JSON, and
**Check an exported log** (under "How it works") verifies any saved run.

## Run it locally

It's a static page with no build step and no dependencies.

```sh
python3 -m http.server 8000
# then open http://localhost:8000
```

Hashing needs a secure context, so use `localhost` or https rather than a
plain http address on your network.

## Choices made for now

These were open in the goals; the game uses simple defaults:

- One guess per sealed card.
- Matrix mode shows only the real seals, no noise around them.
- The browser is the only sender. A human partner is the next step.
- Nothing is stored or sent anywhere. The log lives in the tab until you export it.

The full plan is in [docs/GOALS.md](docs/GOALS.md).

## License

[MIT](LICENSE)
