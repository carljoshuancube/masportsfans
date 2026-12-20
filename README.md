# masportsfans
Sports Entertainment

MA Sports Fans is a landscape, slide-deck style website for watch parties, news, scores, the fan shop and live commentary.

## Files
- `index.html` the site (slides, carousels, tickers, login demo)
- `studio.js`, `studio.css` the graphic studio: score cards, goal alerts, team sheets, formations, memes and Instagram article stories, exported as JPEG with the MA Sports Fans logo
- `img/`, `media/` thumbnails, logo and hero videos

## Run it
Serve the folder with any static server, for example `python3 -m http.server`, then open `index.html`.

## Notes
- Demo login: username `Fans`, password `fans`.
- Articles saved in the studio are kept in the visitor's browser (localStorage) and appear in the Home news carousel and the news ticker.
- Live soccer headlines load from `/api/soccer` when the page is hosted beside that route, or from `window.MAF_FEED_URL`. Otherwise sample news is shown.
