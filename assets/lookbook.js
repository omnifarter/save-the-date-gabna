(function () {
  const button = document.getElementById("lookbook");
  if (!button) return;

  const image = button.querySelector("img");
  const name = document.getElementById("look-name");
  const count = document.getElementById("look-count");
  const looks = [
    {
      src: "assets/caricatures/guests-01.webp",
      label: "Sage suits, blush dresses & a little burgundy",
      alt: "Four smiling guests in a sage suit, blush midi dress, champagne suit and burgundy qipao",
    },
    {
      src: "assets/caricatures/guests-04.webp",
      label: "Long-sleeved shirts, dress pants & wrap dresses",
      alt: "Four guests in a champagne shirt with sage dress pants, burgundy wrap dress, dusty rose shirt with burgundy dress pants and sage A-line dress",
    },
    {
      src: "assets/caricatures/guests-02.webp",
      label: "Satin, tailored jumpsuits & relaxed tailoring",
      alt: "Four wedding guests in a sage satin dress, burgundy suit, dusty rose jumpsuit and sage jacket with champagne trousers",
    },
    {
      src: "assets/caricatures/guests-05.webp",
      label: "Shirts, skirts & an easy champagne jumpsuit",
      alt: "Four guests in a blush blouse with burgundy skirt, sage long-sleeved shirt with champagne dress pants, champagne jumpsuit and burgundy shirt with champagne dress pants",
    },
    {
      src: "assets/caricatures/guests-03.webp",
      label: "Dusty rose, pleats & a mandarin collar",
      alt: "Four wedding guests in a dusty rose suit, champagne pleated dress, sage mandarin jacket and burgundy evening dress",
    },
    {
      src: "assets/caricatures/guests-06.webp",
      label: "A simple tie, a mandarin shirt & dusty rose",
      alt: "Four guests in a cream shirt with sage tie and burgundy dress pants, dusty rose midi dress, blush mandarin-collar shirt with sage dress pants and burgundy jumpsuit",
    },
    {
      src: "assets/caricatures/guests-07.webp",
      label: "Relaxed shirts, smart trousers & soft colours",
      alt: "Four guests in a sage wrap dress, dusty rose shirt with champagne dress pants, blush midi dress and champagne shirt with burgundy tie and sage dress pants",
    },
  ];
  const preload = looks.map((look) => {
    const nextImage = new Image();
    nextImage.src = look.src;
    return nextImage;
  });
  let current = 0;
  let loading = false;
  count.textContent = `1 of ${looks.length} · tap for another look`;

  button.addEventListener("click", async () => {
    if (loading) return;
    loading = true;
    button.setAttribute("aria-busy", "true");
    const next = (current + 1) % looks.length;

    try {
      await preload[next].decode();
      image.src = looks[next].src;
      image.alt = looks[next].alt;
      if (name) name.textContent = looks[next].label;
      count.textContent = `${next + 1} of ${looks.length} · tap for another look`;
      current = next;
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
        image.animate([{ opacity: 0.3 }, { opacity: 1 }], { duration: 250 });
      }
    } catch {
      count.textContent = "Couldn't load that look · tap to retry";
      preload[next].src = looks[next].src;
    } finally {
      loading = false;
      button.removeAttribute("aria-busy");
    }
  });
})();
