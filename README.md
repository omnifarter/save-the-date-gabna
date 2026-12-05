# Gabriel & Edna — Save the Date

Static wedding invitation for 23 October 2027 at Red House Seafood, Grand Copthorne Waterfront, Singapore.

## Website

`index.html` uses the sample 3 design, with a vintage ticket heading, animated dancing couple and a simple venue section. `sample-3.html` mirrors the main invitation; earlier designs remain in `sample-1.html` and `sample-2.html` for reference.

Open `index.html` in a browser to preview it. No installation or build step is required. Google Fonts requires an internet connection.

The RSVP section currently displays information only; it does not collect responses.

The venue map uses Mapbox GL JS and loads when it approaches the viewport. Copy `assets/map-config.example.js` to `assets/map-config.js` and add your Mapbox public token for local previews; this local configuration is ignored by Git. Map colours and label settings are in `assets/venue-map.js`. A Google Maps link remains available if the interactive map cannot load.

To preview the interactive map locally, run `python3 -m http.server 8765` and open `http://localhost:8765`; the map requires an HTTP preview rather than opening the HTML file directly.

## GitHub Pages

In the repository settings, select **Pages → Build and deployment → Source → GitHub Actions**. The included workflow publishes `index.html` and `assets/` whenever changes are pushed to `main`, or when started manually from the Actions tab.

Set the repository Actions secret `MAPBOX_PUBLIC_TOKEN` to your Mapbox public token. The workflow inserts it into the deployed map configuration without committing the token to Git history.

The published site excludes the sample pages, inspiration files and original photos stored outside `assets/`. Those original photos and inspiration files also remain excluded from Git.
