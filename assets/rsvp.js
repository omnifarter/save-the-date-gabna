(function () {
  const form = document.getElementById("rsvp-form");
  if (!form) return;
  const submit = form.querySelector('[type="submit"]');
  const status = document.getElementById("rsvp-status");
  const success = document.getElementById("rsvp-success");
  const attending = document.getElementById("rsvp-attending");
  const phone = form.elements.phone;
  const events = [...form.querySelectorAll('[name="events"]')];
  const dialog = document.getElementById("rsvp-dialog");
  const launch = document.getElementById("rsvp-open");
  const next = document.getElementById("rsvp-next");
  const back = document.getElementById("rsvp-back");
  const question = document.getElementById("rsvp-question");
  const progress = document.querySelector(".rsvp-progress");
  const panels = [...form.querySelectorAll("[data-rsvp-step]")];
  const notice = document.getElementById("rsvp-update-notice");
  const titles = { phone: "What’s your phone number?", name: "What’s your name?", attendance: "Can you make it?", events: "What will you join us for?", dietary: "Any dietary requirements?", review: "Everything look right?" };
  const eventNames = { solemnization: "Solemnization", tea_lunch: "Tea ceremony & lunch", dinner: "Cocktail reception & dinner" };
  const endpoint = window.RSVP_CONFIG?.endpoint || "";
  const connected = /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(endpoint);
  let step = "phone";
  let pending;
  let identifiedPhone = null;
  let updating = false;
  let previousPayload = "";
  let saveRequestId = "";

  // Match formatting variants without requiring a particular phone format.
  function phoneKey(value) {
    const text = value.normalize("NFKC").trim();
    if (/^\+?[\d\s().-]+$/.test(text) && /\d/.test(text)) {
      let digits = text.replace(/\D/g, "");
      if (digits.startsWith("00")) digits = digits.slice(2);
      return digits.length === 8 ? "65" + digits : digits;
    }
    return text.toLowerCase().replace(/\s+/g, " ");
  }

  function accepted() {
    return form.querySelector('[name="attendance"]:checked')?.value === "yes";
  }

  function syncAttendance() {
    attending.hidden = !accepted();
    attending.disabled = !accepted();
    form.elements.dietary.disabled = !accepted();
    events[0].setCustomValidity(accepted() && !events.some((event) => event.checked) ? "Please choose at least one celebration." : "");
  }

  function steps() {
    return accepted() ? ["phone", "name", "attendance", "events", "dietary", "review"] : ["phone", "name", "attendance", "review"];
  }

  function saveLabel() {
    return updating ? "Update RSVP" : "Send RSVP";
  }

  function review() {
    const data = new FormData(form);
    const rows = [["Phone number", data.get("phone")], ["Name", data.get("fullName")], ["Attending", accepted() ? "Yes, I’ll be there" : "Sorry, I can’t make it"]];
    if (accepted()) rows.push(["Celebrations", data.getAll("events").map((event) => eventNames[event]).join("\n")]);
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
    progress.firstElementChild.style.width = (((steps().indexOf(step) + 1) / steps().length) * 100) + "%";
    back.hidden = step === "phone";
    next.hidden = step === "review";
    submit.hidden = step !== "review";
    submit.textContent = saveLabel();
    submit.disabled = !connected || !!pending;
    notice.hidden = !updating || step === "phone";
    document.getElementById("rsvp-opening").hidden = step !== "review" || connected;
    status.textContent = "";
    if (step === "review") review();
    if (focus) question.focus();
  }

  function invalidControl(panel) {
    return [...panel.querySelectorAll("input, select, textarea")].find((control) => control.willValidate && !control.checkValidity());
  }

  function clearAnswers() {
    form.elements.fullName.value = "";
    form.querySelectorAll('[name="attendance"]').forEach((control) => { control.checked = false; });
    events.forEach((control) => { control.checked = false; });
    form.elements.dietary.value = "";
    updating = false;
    previousPayload = "";
    saveRequestId = "";
  }

  function fillAnswers(entry) {
    form.elements.fullName.value = entry.fullName;
    form.querySelectorAll('[name="attendance"]').forEach((control) => { control.checked = control.value === entry.attendance; });
    events.forEach((control) => { control.checked = entry.events.includes(control.value); });
    form.elements.dietary.value = entry.dietary;
  }

  function advance() {
    if (pending) return;
    syncAttendance();
    const invalid = invalidControl(panels.find((panel) => panel.dataset.rsvpStep === step));
    if (invalid) { invalid.reportValidity(); return; }
    if (step === "phone" && connected && phoneKey(phone.value) !== identifiedPhone) {
      if (!canSend()) return;
      clearAnswers();
      identifiedPhone = null;
      request("lookup", [["phone", phone.value], ["website", form.elements.website.value]], crypto.randomUUID());
      return;
    }
    const sequence = steps();
    showStep(sequence[sequence.indexOf(step) + 1] || "review");
  }

  form.addEventListener("change", syncAttendance);
  next.addEventListener("click", advance);
  back.addEventListener("click", () => {
    if (!pending) showStep(steps()[Math.max(0, steps().indexOf(step) - 1)]);
  });
  launch.addEventListener("click", () => {
    dialog.showModal();
    if (pending) { status.focus(); return; }
    if (form.hidden) {
      form.hidden = false;
      success.hidden = true;
      question.hidden = false;
      progress.hidden = false;
      identifiedPhone = null;
      showStep("phone");
    } else showStep(step);
  });
  document.getElementById("rsvp-close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => {
    const box = dialog.getBoundingClientRect();
    if (event.target === dialog && (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom)) dialog.close();
  });

  function googleOrigin(origin) {
    return origin === "https://script.google.com" || origin === "https://script.googleusercontent.com" || /^https:\/\/[a-z0-9-]+-script\.googleusercontent\.com$/.test(origin);
  }

  function finish(message, error = false) {
    clearTimeout(pending?.timeout);
    pending?.transport.remove();
    pending = undefined;
    next.disabled = false;
    next.textContent = "Continue";
    back.disabled = false;
    phone.readOnly = false;
    submit.disabled = !connected;
    submit.textContent = saveLabel();
    form.removeAttribute("aria-busy");
    status.textContent = message;
    status.dataset.error = String(error);
  }

  function validEntry(entry) {
    return entry && typeof entry === "object" && typeof entry.fullName === "string" && ["yes", "no"].includes(entry.attendance) && Array.isArray(entry.events) && entry.events.every((event) => Object.hasOwn(eventNames, event)) && typeof entry.dietary === "string";
  }

  window.addEventListener("message", (event) => {
    const data = event.data;
    if (!pending || !googleOrigin(event.origin) || !data || typeof data !== "object" || data.channel !== "gabna-rsvp" || data.requestId !== pending.id) return;
    const operation = pending.action;
    if (data.protocolVersion !== 2 || data.action !== operation) {
      finish("We couldn’t check your RSVP. Please try again later.", true);
      return;
    }
    if (data.ok === false) {
      finish(typeof data.message === "string" ? data.message : "We couldn’t save your RSVP. Please try again.", true);
      status.focus();
      return;
    }
    if (data.ok !== true) return;
    if (operation === "lookup") {
      if (typeof data.found !== "boolean" || (data.found && !validEntry(data.entry))) {
        finish("We couldn’t load your RSVP. Please try again.", true);
        return;
      }
      const key = pending.phoneKey;
      finish("");
      identifiedPhone = key;
      updating = data.found;
      if (updating) fillAnswers(data.entry);
      showStep("name");
    } else {
      updating = data.updated === true;
      finish("");
      form.hidden = true;
      question.hidden = true;
      progress.hidden = true;
      success.querySelector("p").textContent = updating ? "Your RSVP has been updated. Thank you!" : "Your RSVP has been saved. We’re glad to hear from you.";
      success.hidden = false;
      launch.textContent = "Update your RSVP";
      success.focus();
    }
  });

  function canSend() {
    if (location.origin !== "null") return true;
    status.textContent = "Please open the invitation website to send your RSVP.";
    status.dataset.error = "true";
    return false;
  }

  function request(action, values, id) {
    const transport = document.createElement("form");
    transport.hidden = true;
    transport.method = "POST";
    transport.action = endpoint;
    transport.target = "rsvp-response";
    for (const [name, value] of [...values, ["action", action], ["protocolVersion", "2"], ["requestId", id], ["returnOrigin", location.origin]]) {
      const input = document.createElement("input");
      input.type = "hidden";
      input.name = name;
      input.value = String(value);
      transport.append(input);
    }
    document.body.append(transport);
    pending = {
      id, action, transport, phoneKey: phoneKey(phone.value),
      timeout: setTimeout(() => {
        finish(action === "lookup" ? "We couldn’t load your RSVP. Please try again." : "We couldn’t confirm your RSVP. Please try again; your answers are still here.", true);
        status.focus();
      }, 30000),
    };
    next.disabled = true;
    back.disabled = true;
    phone.readOnly = true;
    submit.disabled = true;
    if (action === "lookup") next.textContent = "Checking…";
    else submit.textContent = "Saving…";
    form.setAttribute("aria-busy", "true");
    status.textContent = action === "lookup" ? "Checking for your RSVP…" : "Saving your RSVP…";
    status.dataset.error = "false";
    transport.submit();
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (pending) return;
    if (step !== "review") { advance(); return; }
    syncAttendance();
    for (const value of steps().filter((value) => value !== "review")) {
      const invalid = invalidControl(panels.find((panel) => panel.dataset.rsvpStep === value));
      if (invalid) { showStep(value); invalid.reportValidity(); return; }
    }
    if (!connected || !canSend()) return;
    // A changed number always goes through lookup before it can save.
    if (phoneKey(phone.value) !== identifiedPhone) { showStep("phone"); return; }
    const values = [...new FormData(form)];
    const signature = JSON.stringify(values);
    if (signature !== previousPayload) {
      saveRequestId = crypto.randomUUID();
      previousPayload = signature;
    }
    request("save", values, saveRequestId);
  });

  showStep("phone", false);
})();
