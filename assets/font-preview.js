(function () {
  const options = [
    { id: "caveat", heading: "Caveat", body: "DM Sans", weight: 500, family: "Caveat:wght@500", mood: "Loose & personal", description: "Quick pen strokes with an easy, handwritten feel." },
    { id: "kalam", heading: "Kalam", body: "Jost", weight: 400, family: "Kalam:wght@400", mood: "Warm & playful", description: "Rounded handwriting that sits naturally with the doodles." },
    { id: "patrick-hand", heading: "Patrick Hand", body: "DM Sans", weight: 400, family: "Patrick+Hand", mood: "Simple & friendly", description: "Neat hand lettering, with clear, open shapes." },
    { id: "dm-serif", heading: "DM Serif Display", body: "DM Sans", weight: 400, family: "DM+Serif+Display", mood: "Classic & confident", description: "Strong serif headings with a clean, modern body font." },
    { id: "cormorant", heading: "Cormorant Garamond", body: "Jost", weight: 500, family: "Cormorant+Garamond:wght@500", mood: "Soft & romantic", description: "Delicate, tall serif letters for a quieter invitation." },
    { id: "fraunces", heading: "Fraunces", body: "DM Sans", weight: 500, family: "Fraunces:wght@500", mood: "Characterful & relaxed", description: "Soft, rounded serifs with a little vintage personality." },
  ];
  const container = document.getElementById("font-samples");
  const selected = options.find((option) => option.id === new URLSearchParams(location.search).get("font"));
  if (!container && !selected) return;

  const stylesheet = document.createElement("link");
  stylesheet.rel = "stylesheet";
  const families = container ? options.map((option) => option.family) : [selected.family];
  stylesheet.href = "https://fonts.googleapis.com/css2?" + [...families, "DM+Sans:wght@400;500", "Jost:wght@400;500"].map((family) => "family=" + family).join("&") + "&display=swap";
  document.head.append(stylesheet);

  if (container) {
    container.innerHTML = options.map((option, index) => `
      <article class="font-card" style="--heading-font:'${option.heading}',serif;--body-font:'${option.body}',sans-serif;--heading-weight:${option.weight}">
        <header class="card-meta">
          <span class="card-number">0${index + 1} · ${option.mood}</span>
          <h2>${option.heading}</h2>
          <p>Paired with ${option.body}. ${option.description}</p>
        </header>
        <div class="specimen">
          <p class="small">together with our families</p>
          <p class="names">Gabriel<span>&amp;</span>Edna</p>
          <p class="date">23 · 10 · 2027</p>
          <img src="assets/caricatures/guests-04.webp" width="1448" height="1086" alt="Hand-drawn wedding guests wearing shirts, dress pants and dresses" loading="lazy" />
          <h3>Dress Code</h3>
          <p class="note">Dress up and feel your best.<br />We can't wait to celebrate with you.</p>
        </div>
        <a class="preview-link" href="sample-2.html?font=${option.id}">Preview ${option.heading} on the invitation →</a>
      </article>`).join("");
    return;
  }

  document.documentElement.style.setProperty("--script", `'${selected.heading}', serif`);
  document.documentElement.style.setProperty("--sans", `'${selected.body}', sans-serif`);
  const previewStyle = document.createElement("style");
  previewStyle.textContent = `.script { font-weight: ${selected.weight}; }
    .font-preview-bar { position: fixed; bottom: 12px; left: 50%; transform: translateX(-50%); z-index: 100; width: max-content; max-width: calc(100% - 24px); display: flex; align-items: center; gap: 14px; padding: 12px 18px; border: 1px solid #d8c6a8; border-radius: 16px; background: #f6f2eb; color: #1c1a19; font: 12px/1.5 Arial, sans-serif; box-shadow: 0 4px 24px #1c1a1920; }
    .font-preview-bar a { color: inherit; text-underline-offset: 3px; }
    .font-preview-bar a:focus-visible { outline: 2px solid #9d2f2c; outline-offset: 3px; }
    .page { margin-bottom: 72px; }`;
  document.head.append(previewStyle);
  const toolbar = document.createElement("nav");
  toolbar.className = "font-preview-bar";
  toolbar.setAttribute("aria-label", "Font preview");
  toolbar.innerHTML = `<span>Preview: <strong>${selected.heading}</strong></span><a href="font-samples.html">All fonts</a><a href="sample-2.html">Original</a>`;
  document.body.append(toolbar);
})();
