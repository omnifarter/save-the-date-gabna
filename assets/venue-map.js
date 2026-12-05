(function () {
  const container = document.getElementById("venue-map");
  const canvas = document.getElementById("venue-map-canvas");
  const config = window.VENUE_MAP_CONFIG;
  if (!container || !canvas || !config?.accessToken?.startsWith("pk.")) return;
  const fallback = container.querySelector(".map-fallback");
  const cdn = "https://api.mapbox.com/mapbox-gl-js/v3.36.0/";

  function loadLibrary() {
    const stylesheet = document.createElement("link");
    stylesheet.rel = "stylesheet";
    stylesheet.href = cdn + "mapbox-gl.css";
    const script = document.createElement("script");
    script.src = cdn + "mapbox-gl.js";
    const cssReady = new Promise((resolve, reject) => { stylesheet.onload = resolve; stylesheet.onerror = reject; });
    const jsReady = new Promise((resolve, reject) => { script.onload = resolve; script.onerror = reject; });
    document.head.append(stylesheet, script);
    return Promise.all([cssReady, jsReady]);
  }

  async function initialize() {
    container.dataset.mapState = "loading";
    container.setAttribute("aria-busy", "true");
    let map;
    const timeout = setTimeout(showFallback, 20000);

    function showFallback() {
      clearTimeout(timeout);
      container.dataset.mapState = "fallback";
      container.removeAttribute("aria-busy");
    }

    try {
      await loadLibrary();
      if (!window.mapboxgl.supported()) throw new Error("Map rendering is unavailable");
      map = new window.mapboxgl.Map({
        container: canvas,
        accessToken: config.accessToken,
        style: "mapbox://styles/mapbox/standard",
        center: config.center,
        zoom: config.zoom,
        minZoom: 14,
        maxZoom: 18,
        pitch: 0,
        bearing: 0,
        scrollZoom: false,
        dragRotate: false,
        pitchWithRotate: false,
        touchPitch: false,
        cooperativeGestures: true,
        attributionControl: false,
        config: {
          basemap: {
            theme: "default",
            lightPreset: "day",
            font: "Barlow",
            showPlaceLabels: false,
            showPointOfInterestLabels: false,
            showLandmarkIcons: false,
            showRoadLabels: true,
            showTransitLabels: true,
            showPedestrianRoads: false,
            showHdRoads: false,
            show3dObjects: false,
            showIndoor: false,
            colorLand: "#f1d3d0",
            colorWater: "#d7a7ad",
            colorRoads: "#fff1df",
            colorMotorways: "#fff1df",
            colorTrunks: "#fff1df",
            colorRoadLabels: "#89333d",
            colorPlaceLabels: "#89333d",
            colorGreenspace: "#e9c9c4",
            colorCommercial: "#f1d3d0",
            colorEducation: "#f1d3d0",
            colorMedical: "#f1d3d0",
            colorIndustrial: "#f1d3d0",
            colorBuildings: "rgba(148, 44, 53, 0.06)",
          },
        },
      });

      map.on("error", (event) => {
        if (event.error?.status === 401 || event.error?.status === 403) showFallback();
      });
      map.getCanvas().addEventListener("webglcontextlost", showFallback);
      map.once("load", () => {
        clearTimeout(timeout);
        const marker = document.createElement("a");
        marker.className = "venue-map-marker";
        marker.href = fallback.href;
        marker.target = "_blank";
        marker.rel = "noopener";
        marker.setAttribute("aria-label", "Get directions to Red House Seafood");
        marker.title = "Red House Seafood · Grand Copthorne Waterfront";
        marker.innerHTML = '<svg viewBox="0 0 32 42" width="27" height="36" aria-hidden="true"><path d="M16 40C13 35 2 24 2 16A14 14 0 0 1 30 16C30 24 19 35 16 40Z" fill="#942c35" stroke="#fff1df" stroke-width="2"/><circle cx="16" cy="16" r="5" fill="#fff1df"/></svg>';
        new window.mapboxgl.Marker({ element: marker, anchor: "bottom" }).setLngLat(config.center).addTo(map);
        map.addControl(new window.mapboxgl.NavigationControl({ showCompass: false }), "top-right");
        map.addControl(new window.mapboxgl.AttributionControl({ compact: true }), "bottom-right");
        map.getCanvas().setAttribute("aria-label", "Venue map showing Red House Seafood beside the Singapore River");
        container.dataset.mapState = "ready";
        container.removeAttribute("aria-busy");
      });
    } catch {
      map?.remove();
      showFallback();
    }
  }

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      initialize();
    }, { rootMargin: "300px" });
    observer.observe(container);
  } else {
    initialize();
  }
})();
