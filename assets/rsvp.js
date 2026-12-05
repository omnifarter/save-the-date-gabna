(function () {
  const form = document.getElementById("rsvp-form");
  if (!form) return;
  const submit = form.querySelector('[type="submit"]');
  const status = document.getElementById("rsvp-status");
  const success = document.getElementById("rsvp-success");
  const attending = document.getElementById("rsvp-attending");
  const guests = document.getElementById("rsvp-guests");
  const guestNames = document.getElementById("rsvp-guest-names");
  const extraGuests = document.getElementById("rsvp-extra-guests");
  const events = [...form.querySelectorAll('[name="events"]')];
  const dialog = document.getElementById("rsvp-dialog");
  const launch = document.getElementById("rsvp-open");
  const next = document.getElementById("rsvp-next");
  const back = document.getElementById("rsvp-back");
  const question = document.getElementById("rsvp-question");
  const progress = document.querySelector(".rsvp-progress > span");
  const panels = [...form.querySelectorAll("[data-rsvp-step]")];
  const dietary = document.getElementById("rsvp-dietary");
  const titles = { name: "What’s your name?", attendance: "Can you make it?", events: "What will you join us for?", party: "Who’s joining you?", contact: "Where can we reach you?", review: "Everything look right?" };
  const eventNames = { solemnization: "Solemnization", tea_lunch: "Tea ceremony & lunch", dinner: "Cocktail reception & dinner" };
  let step = "name";
  const endpoint = window.RSVP_CONFIG?.endpoint || "";
  const connected = /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(endpoint);
  let pending;
  let previousPayload = "";
  let requestId = "";

  function syncAttendance() {
    const accepted = form.querySelector('[name="attendance"]:checked')?.value === "yes";
    attending.hidden = !accepted;
    attending.disabled = !accepted;
    extraGuests.hidden = !accepted || Number(guests.value) < 2;
    guestNames.disabled = extraGuests.hidden;
    guestNames.required = !extraGuests.hidden;
    dietary.hidden = !accepted;
    dietary.querySelector("textarea").disabled = !accepted;
    events[0].setCustomValidity(accepted && !events.some((event) => event.checked) ? "Please choose at least one celebration." : "");
  }

  function steps() {
    return form.querySelector('[name="attendance"]:checked')?.value === "yes" ? ["name", "attendance", "events", "party", "contact", "review"] : ["name", "attendance", "contact", "review"];
  }

  function review() {
    const data = new FormData(form);
    const yes = data.get("attendance") === "yes";
    const rows = [["Name", data.get("fullName")], ["Attending", yes ? "Yes, I’ll be there" : "Sorry, I can’t make it"]];
    if (yes) {
      rows.push(["Celebrations", data.getAll("events").map((event) => eventNames[event]).join("\n")]);
      rows.push(["Guests", data.get("guests") + (data.get("otherGuests") ? " · " + data.get("otherGuests") : "")]);
    }
    rows.push(["Email", data.get("email")]);
    if (data.get("dietary")) rows.push(["Dietary requirements", data.get("dietary")]);
    const summary = document.getElementById("rsvp-review");
    summary.replaceChildren();
    for (const [label, value] of rows) {
      const row = document.createElement("div"), term = document.createElement("dt"), description = document.createElement("dd");
      term.textContent = label;
      description.textContent = value || "";
      row.append(term, description);
      summary.append(row);
    }
  }

  function showStep(value, focus = true) {
    syncAttendance();
    step = value;
    panels.forEach((panel) => { panel.hidden = panel.dataset.rsvpStep !== step; });
    question.textContent = titles[step];
    progress.style.width = (((steps().indexOf(step) + 1) / steps().length) * 100) + "%";
    back.hidden = step === "name";
    next.hidden = step === "review";
    submit.hidden = step !== "review";
    submit.disabled = !connected || !!pending;
    document.getElementById("rsvp-opening").hidden = step !== "review" || connected;
    status.textContent = "";
    if (step === "review") review();
    if (focus) question.focus();
  }

  function invalidControl(panel) {
    return [...panel.querySelectorAll("input, select, textarea")].find((control) => control.willValidate && !control.checkValidity());
  }

  function advance() {
    syncAttendance();
    const invalid = invalidControl(panels.find((panel) => panel.dataset.rsvpStep === step));
    if (invalid) { invalid.reportValidity(); return; }
    const sequence = steps();
    showStep(sequence[sequence.indexOf(step) + 1] || "review");
  }

  form.addEventListener("change", syncAttendance);
  next.addEventListener("click", advance);
  back.addEventListener("click", () => {
    if (!pending) showStep(steps()[Math.max(0, steps().indexOf(step) - 1)]);
  });
  launch.addEventListener("click", () => { dialog.showModal(); if (!form.hidden) showStep(step); });
  document.getElementById("rsvp-close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => {
    const box = dialog.getBoundingClientRect();
    if (event.target === dialog && (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom)) dialog.close();
  });
  showStep("name", false);

  function googleOrigin(origin) {
    return origin === "https://script.google.com" || origin === "https://script.googleusercontent.com" || /^https:\/\/[a-z0-9-]+-script\.googleusercontent\.com$/.test(origin);
  }

  function finish(message, error = false) {
    clearTimeout(pending?.timeout);
    pending?.transport.remove();
    pending = undefined;
    submit.disabled = !connected;
    back.disabled = false;
    submit.textContent = "Send RSVP";
    form.removeAttribute("aria-busy");
    status.textContent = message;
    status.dataset.error = String(error);
  }

  window.addEventListener("message", (event) => {
    const data = event.data;
    if (!pending || !googleOrigin(event.origin) || !data || typeof data !== "object" || data.channel !== "gabna-rsvp" || data.requestId !== pending.id) return;
    if (data.ok === true) {
      finish("");
      form.hidden = true;
      question.hidden = true;
      document.querySelector(".rsvp-progress").hidden = true;
      success.hidden = false;
      launch.textContent = "View your reply";
      success.focus();
    } else if (data.ok === false) {
      finish(typeof data.message === "string" ? data.message : "We couldn’t save your RSVP. Please try again.", true);
      status.focus();
    }
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (pending) return;
    if (step !== "review") { advance(); return; }
    syncAttendance();
    for (const value of steps().filter((value) => value !== "review")) {
      const invalid = invalidControl(panels.find((panel) => panel.dataset.rsvpStep === value));
      if (invalid) { showStep(value); invalid.reportValidity(); return; }
    }
    if (!connected) return;
    if (location.origin === "null") {
      status.textContent = "Please open the invitation website to send your RSVP.";
      status.dataset.error = "true";
      return;
    }
    const values = [...new FormData(form)].filter(([name]) => name !== "requestId" && name !== "returnOrigin");
    const signature = JSON.stringify(values);
    // A retry of the same answers reuses its ID, preventing duplicate rows.
    if (signature !== previousPayload) {
      requestId = crypto.randomUUID();
      previousPayload = signature;
    }
    const transport = document.createElement("form");
    transport.hidden = true;
    transport.method = "POST";
    transport.action = endpoint;
    transport.target = "rsvp-response";
    for (const [name, value] of [...values, ["requestId", requestId], ["returnOrigin", location.origin]]) {
      const input = document.createElement("input");
      input.type = "hidden";
      input.name = name;
      input.value = String(value);
      transport.append(input);
    }
    document.body.append(transport);
    pending = {
      id: requestId,
      transport,
      timeout: setTimeout(() => {
        finish("We couldn’t confirm your RSVP. Please try again; your answers are still here.", true);
        status.focus();
      }, 30000),
    };
    submit.disabled = true;
    back.disabled = true;
    submit.textContent = "Sending…";
    form.setAttribute("aria-busy", "true");
    status.textContent = "Sending your RSVP…";
    status.dataset.error = "false";
    transport.submit();
  });
})();
