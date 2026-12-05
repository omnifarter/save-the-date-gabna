(function () {
  const scene = document.getElementById("toast-animation");
  const heroImage = scene.querySelector("img");
  const animatedHero = new Image();
  animatedHero.src = heroImage.dataset.animated;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  function update() {
    const source = motion.matches || document.hidden ? heroImage.dataset.still : heroImage.dataset.animated;
    if (heroImage.getAttribute("src") !== source) heroImage.src = source;
  }

  Promise.all([heroImage.decode(), animatedHero.decode()]).then(() => {
    motion.addEventListener("change", update);
    document.addEventListener("visibilitychange", update);
    update();
  }).catch(() => { heroImage.src = heroImage.dataset.still; });

  const button = document.getElementById("lookbook");
  const image = button.querySelector("img");
  const count = document.getElementById("look-count");
  const looks = [4, 1, 5, 2, 6, 3, 7].map((number) => ({
    src: `assets/caricatures/guests-0${number}.webp`,
    alt: number >= 4 ? "Hand-drawn wedding guests in long-sleeved shirts, dress pants and dresses" : "Hand-drawn wedding guests in suits, dresses and jumpsuits",
  }));
  let currentLook = 0;
  let loading = false;
  button.addEventListener("click", async () => {
    if (loading) return;
    loading = true;
    button.setAttribute("aria-busy", "true");
    const next = (currentLook + 1) % looks.length;
    const nextImage = new Image();
    nextImage.src = looks[next].src;
    try {
      await nextImage.decode();
      image.src = looks[next].src;
      image.alt = looks[next].alt;
      currentLook = next;
      count.textContent = `${next + 1} of ${looks.length} · tap for another look`;
    } catch {
      count.textContent = "Couldn't load that look · tap to retry";
    } finally {
      loading = false;
      button.removeAttribute("aria-busy");
    }
  });
})();
