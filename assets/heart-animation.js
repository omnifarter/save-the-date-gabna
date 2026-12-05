(function () {
  const toggle = document.getElementById("heart-animation-toggle");
  if (!toggle) return;

  const doodleFrames = [
    "M20 33C9 25 2 18 4 10C6 3 15 2 20 10C24 2 34 2 36 9C38 17 31 24 20 33Z",
    "M19 32C10 26 3 19 4 11C5 3 15 2 20 10C25 1 35 4 36 11C37 19 28 26 19 32Z",
    "M21 34C10 26 1 18 4 9C7 2 16 3 20 11C24 3 34 1 36 10C39 18 29 28 21 34Z",
  ];
  const scheduleFrames = [
    "M52 16C49 14 47 12 48 10C49 8 51 8 52 10C53 8 55 8 56 10C57 12 54 14 52 16Z",
    "M51.5 16.5C48 14 47 12 48 9.5C49 7.5 51 8 52 10C53.5 7.5 56 8.5 56 10.5C56.5 13 54 14.5 51.5 16.5Z",
    "M52.5 15.5C49.5 14 47 11.5 48.5 9.5C50 7.5 51.5 8.5 52 10C53 8 55.5 8 56.5 10C57.5 12.5 54 14 52.5 15.5Z",
  ];
  const dividerFrames = [
    "M4 12C18 6 26 16 38 12S54 4 60 10C64 14 58 18 56 14C54 10 62 6 68 8C78 11 86 14 116 6",
    "M4 13C18 5 27 15 38 12S53 5 60 9C65 13 59 18 56 14C53 10 62 5 68 8C78 12 87 13 116 7",
    "M4 11C18 7 25 17 38 13S54 3 61 10C65 15 58 19 55 14C53 9 63 6 69 9C79 10 85 15 116 5",
  ];
  const drawings = [
    ...[...document.querySelectorAll(".doodle-heart path")].map((path) => ({ path, frames: doodleFrames })),
    ...[...document.querySelectorAll(".pic path.heart")].map((path) => ({ path, frames: scheduleFrames })),
    ...[...document.querySelectorAll(".divider path")].map((path) => ({ path, frames: dividerFrames })),
  ].map((drawing, index) => ({
    ...drawing,
    original: drawing.path.getAttribute("d"),
    owner: drawing.path.closest("svg"),
    phase: index % 3,
  }));

  if (!drawings.length) return;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const visible = new Set();
  let paused = motion.matches;
  let currentFrame = 0;
  let timer;

  function updatePlayback() {
    clearInterval(timer);
    toggle.textContent = paused ? "Play hearts" : "Pause hearts";
    if (paused || document.hidden || !visible.size) return;
    timer = setInterval(() => {
      currentFrame = (currentFrame + 1) % 3;
      for (const drawing of visible) {
        const frame = (currentFrame + drawing.phase) % 3;
        drawing.path.setAttribute("d", drawing.frames[frame]);
        drawing.owner.dataset.heartFrame = String(frame + 1);
      }
    }, 420);
  }

  for (const drawing of drawings) {
    drawing.owner.setAttribute("aria-hidden", "true");
    drawing.owner.setAttribute("focusable", "false");
    drawing.owner.dataset.heartFrame = "1";
  }

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const drawing = drawings.find((candidate) => candidate.owner === entry.target);
        if (entry.isIntersecting) visible.add(drawing);
        else visible.delete(drawing);
      }
      updatePlayback();
    });
    drawings.forEach((drawing) => observer.observe(drawing.owner));
  } else {
    drawings.forEach((drawing) => visible.add(drawing));
  }

  toggle.hidden = false;
  toggle.addEventListener("click", () => { paused = !paused; updatePlayback(); });
  motion.addEventListener("change", () => {
    paused = motion.matches;
    if (paused) {
      for (const drawing of drawings) {
        drawing.path.setAttribute("d", drawing.original);
        drawing.owner.dataset.heartFrame = "1";
      }
    }
    updatePlayback();
  });
  document.addEventListener("visibilitychange", updatePlayback);
  updatePlayback();
})();
