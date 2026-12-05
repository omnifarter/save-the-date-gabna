(function () {
  const button = document.getElementById("playback");
  const images = [...document.querySelectorAll("img[data-gif]")];
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const posters = new Map(images.map((image) => [image, image.getAttribute("src")]));
  let paused = motion.matches;

  function update() {
    for (const image of images) image.src = paused ? posters.get(image) : image.dataset.gif;
    button.textContent = paused ? "Play animations" : "Pause animations";
  }

  button.hidden = false;
  button.addEventListener("click", () => { paused = !paused; update(); });
  motion.addEventListener("change", () => { paused = motion.matches; update(); });
  update();
})();
