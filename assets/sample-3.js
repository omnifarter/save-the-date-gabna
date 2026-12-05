(function () {
  const scene = document.getElementById("toast-animation");
  const frames = [...scene.querySelectorAll("img")];
  const toggle = document.getElementById("animation-toggle");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let paused = motion.matches;
  let currentFrame = 0;
  let timer;
  const camera = document.getElementById("camera-sequence");
  const replay = document.getElementById("photo-replay");
  let cameraReady = false;
  let cameraVisible = false;
  let cameraPlayed = false;

  function finishCamera() {
    camera.classList.remove("is-ready", "is-running", "is-paused");
    camera.dataset.state = "printed";
    cameraPlayed = true;
    replay.hidden = motion.matches;
  }

  function updateCamera() {
    if (!cameraReady) return;
    replay.disabled = paused;
    if (motion.matches || (paused && !cameraPlayed)) {
      finishCamera();
      return;
    }
    camera.classList.toggle("is-paused", paused || document.hidden || !cameraVisible);
    if (!cameraVisible || cameraPlayed || paused || document.hidden) return;
    cameraPlayed = true;
    camera.classList.add("is-running");
    camera.dataset.state = "printing";
    replay.hidden = true;
  }

  function stop() {
    clearInterval(timer);
    timer = undefined;
  }

  function update() {
    stop();
    toggle.textContent = paused ? "Play animation" : "Pause animation";
    updateCamera();
    if (paused || document.hidden) return;
    timer = setInterval(() => {
      frames[currentFrame].hidden = true;
      currentFrame = (currentFrame + 1) % frames.length;
      frames[currentFrame].hidden = false;
      scene.dataset.frame = String(currentFrame + 1);
    }, 420);
  }

  Promise.all(frames.map((frame) => frame.decode())).then(() => {
    toggle.hidden = false;
    toggle.addEventListener("click", () => { paused = !paused; update(); });
    motion.addEventListener("change", () => { paused = motion.matches; update(); });
    document.addEventListener("visibilitychange", update);
    update();
  }).catch(() => { toggle.hidden = true; });

  camera.addEventListener("animationend", (event) => {
    if (event.animationName === "camera-print") finishCamera();
  });
  replay.addEventListener("click", () => {
    camera.classList.remove("is-running");
    camera.classList.add("is-ready");
    cameraPlayed = false;
    void camera.offsetWidth;
    updateCamera();
  });
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => {
      cameraVisible = entries[0].isIntersecting;
      updateCamera();
    }, { threshold: .45 });
    observer.observe(camera);
  } else {
    cameraVisible = true;
  }
  Promise.all([...camera.querySelectorAll("img")].map((image) => image.decode())).then(() => {
    cameraReady = true;
    camera.classList.add("is-ready");
    camera.dataset.state = "ready";
    updateCamera();
  }).catch(finishCamera);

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
