(function () {
  const heart = '<svg class="title-heart" viewBox="0 0 40 36" aria-hidden="true"><path d="M20 32C11 25 3 19 4 11C5 3 15 2 20 10C26 0 37 5 36 13C35 21 26 28 20 32Z"/></svg>';
  const options = [
    { id: "01", name: "A handwritten note", detail: "Caveat · loose lettering with a quick pen underline", design: `<div class="note-title"><span>save the date</span><svg viewBox="0 0 360 20" aria-hidden="true"><path d="M12 11Q155 0 344 9M80 17Q211 8 312 14"/></svg></div>` },
    { id: "02", name: "The little announcement", detail: "DM Serif Display · a bold, stacked classic", design: `<div class="serif-title"><span>Save <i>the</i></span><strong>Date.</strong></div>` },
    { id: "03", name: "A ribbon for two", detail: "Patrick Hand · a hand-drawn keepsake ribbon", design: `<div class="ribbon-title"><svg viewBox="0 0 440 140" aria-hidden="true"><path d="M58 42L12 28L25 65L10 103L58 94M382 42L428 28L414 66L430 103L382 94"/><path d="M53 29Q216 15 387 30L383 100Q219 89 58 102Z"/></svg><span>save the date</span></div>` },
    { id: "04", name: "The date comes first", detail: "Barlow Condensed + Caveat · a strong date with a personal note", design: `<div class="date-first-title"><span>save the date</span><strong>23<span>·</span>10<span>·</span>27</strong></div>` },
    { id: "05", name: "Your ticket to the party", detail: "Barlow Condensed · a vintage admission ticket", design: `<div class="ticket-title"><span class="ticket-side">23 OCT</span><div><small>GABRIEL + EDNA</small><strong>SAVE THE DATE</strong></div><span class="ticket-side">2027</span></div>` },
    { id: "06", name: "Circled in pen", detail: "Caveat · a spontaneous oval around the words", design: `<div class="circled-title"><svg viewBox="0 0 440 150" aria-hidden="true"><path d="M355 26C260 -1 48 10 30 68C5 144 363 153 409 87C438 39 339 9 260 16M367 34C421 62 397 119 311 128"/></svg><span>save the date</span></div>` },
    { id: "07", name: "From our typewriter", detail: "Special Elite · a small, imperfect ink impression", design: `<div class="typewriter-title"><small>23 OCTOBER 2027</small><span>save the date.</span><i>_____________________</i></div>` },
    { id: "08", name: "A little retro", detail: "Fraunces · warm, chunky lettering and a tiny heart", design: `<div class="retro-title"><span>save the</span><strong>date${heart}</strong></div>` },
    { id: "09", name: "The paper collage", detail: "Patrick Hand + DM Serif Display · three slightly crooked scraps", design: `<div class="collage-title"><span>save</span><em>the</em><strong>date</strong></div>` },
    { id: "10", name: "Sealed with love", detail: "DM Serif Display + Caveat · a small invitation seal", design: `<div class="seal-title"><svg viewBox="0 0 440 150" aria-hidden="true"><path d="M150 76H28M290 76H412"/><ellipse cx="220" cy="75" rx="68" ry="65"/><ellipse cx="220" cy="75" rx="60" ry="58"/></svg><div><small>save</small><span>the</span><strong>date</strong></div></div>` },
  ];

  const markup = (option) => `<div class="title-design title-${option.id}" role="img" aria-label="Save the date">${option.design}</div>`;
  const gallery = document.getElementById("title-options");
  if (gallery) {
    gallery.innerHTML = options.map((option) => `<article class="title-option" id="option-${option.id}">
      <header><span class="option-number">${option.id}</span><div><h2>${option.name}</h2><p>${option.detail}</p></div></header>
      <div class="title-specimen">${markup(option)}<img src="assets/sample-3/hero-vector-1.svg" width="480" height="504" alt="Gabriel and Edna dancing on a coupe glass" /><p>23 OCTOBER 2027</p></div>
      <a class="title-preview-link" href="index.html?title=${option.id}">Preview option ${option.id} on the invitation <span aria-hidden="true">↗</span></a>
    </article>`).join("");
    return;
  }

  const selected = options.find((option) => option.id === new URLSearchParams(location.search).get("title"));
  if (!selected) return;
  const current = document.querySelector(".arched-title, .hero-title");
  if (!current) return;
  const stylesheet = document.createElement("link");
  stylesheet.rel = "stylesheet";
  stylesheet.href = "assets/title-treatments.css";
  document.head.append(stylesheet);
  const replacement = document.createElement("div");
  replacement.className = "hero-title";
  replacement.innerHTML = markup(selected);
  current.replaceWith(replacement);
  const toolbar = document.createElement("nav");
  toolbar.className = "title-preview-toolbar";
  toolbar.setAttribute("aria-label", "Title preview");
  toolbar.innerHTML = `<span>Option ${selected.id} · ${selected.name}</span><a href="title-variations.html#option-${selected.id}">All 10 options</a><a href="index.html">Current design</a>`;
  document.body.append(toolbar);
})();
