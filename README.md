# My CV is a train ride

**[Take the ride](https://denaskinderis.lt)**, or read the [one-page CV](https://denaskinderis.lt/cv.html).

[![The first screen: my name, two station signs that say "Just the CV" and "Meet the person", and a small green steam engine waiting on the rails.](docs/img/share.jpg)](https://denaskinderis.lt)

I'm **Denas Kinderis**, a technical program manager for platform reliability and infrastructure, and a former developer. A list of job titles says little about a person, so the site has two doors. One is the CV: one page, two minutes, prints on A4. The other is a train ride through seven stops of my working life, with true stories and one dog.

## The ride

You scroll, the train rides. At each stop I climb out and tell that part in a few lines, and a wagon joins the train. Every stop has one thing to play with:

| Stop | Years | What you can do there |
|---|---|---|
| UK | 2012 to 2013 | Get a fallen database running again |
| Kaunas | 2014 to 2019 | Shoot five rounds, with my glasses and without |
| PVcase | 2019 to 2021 | Lay out a solar park on a hill |
| Adroiti | 2021 to 2026 | Put out a project that is on fire two days before go-live |
| DK IT Solutions | 2026 to now | Move 4,000+ servers one by one, or pull the lever |
| Proga.lt | 2026 to now | Open a wedding invitation |
| The workshop | Nights | Take the red pill, or the blue one |

Four more things are hidden along the line. Press the engine and it puffs; with the sound on, it whistles.

![Three stops of the ride: the shooting range in Kaunas, the burning project at Adroiti, and the attic workshop at night with its small terminal.](docs/img/stops.webp)

## How it is built

Plain HTML, CSS and JavaScript modules on two canvases. No framework, no build step, no trackers, and nothing is loaded from another site.

- **The story is ordinary text.** Every line he says is a paragraph in [`docs/index.html`](docs/index.html). The script only moves it: a paragraph becomes his speech bubble, then a strip of paper under the station sign. With JavaScript off, the page is simply the story. Only the extras are drawn by script: the pen notes on the landscape and what a toy answers.
- **Start reading at [`docs/js/main.js`](docs/js/main.js).** It is the table of contents. Each stop has a file in [`docs/js/stops`](docs/js/stops), and each toy a file in [`docs/js/toys`](docs/js/toys).
- **He is a puppet, not a film.** His joints sit on springs and his feet follow the distance he walks ([`traveller.js`](docs/js/traveller.js)). The train never leaves until he is back in the cab ([`journey.js`](docs/js/journey.js)).
- **Scrolling is the only control you need.** It also works with a keyboard (press `?` for the keys), on a phone, and with reduced motion switched on.

Run it yourself:

```sh
git clone https://github.com/SorrowMmussy/denaskinderis.lt
cd denaskinderis.lt/docs
python3 -m http.server 8000   # then open http://localhost:8000
```

Then open DevTools. There is a note in the console.

## Who made what

The stories, the facts and the direction are mine. AI coding agents wrote most of the code. The landscapes, the engine and its wagons began as pictures from an AI image model; a filter written for this site reprints them as flat screen prints: paper, three inks per scene and a navy plate, with no gradients left. The traveller, the dog and the props at each stop are drawn in code.

Fonts: [Shantell Sans](https://github.com/arrowtype/shantell-sans) and [Funnel Sans](https://github.com/Dicotype/Funnel), both under the SIL Open Font License. The licences are in [`docs/fonts`](docs/fonts).

Look around and borrow ideas. Please don't reuse the artwork or my CV.
