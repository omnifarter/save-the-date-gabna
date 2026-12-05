/* Google Apps Script web app: private RSVP sheet, one response per phone number. */
const RSVP_SETTINGS = Object.freeze({
  spreadsheetId: "PASTE_YOUR_GOOGLE_SHEET_ID_HERE",
  sheetName: "RSVP Responses",
  allowedOrigins: ["https://wedding.gabna.space", "http://localhost:8765", "http://127.0.0.1:8765"],
});
const RSVP_HEADERS = ["Submitted at", "Request ID", "Full name", "Phone number", "Attending", "Guests", "Solemnization", "Tea ceremony & lunch", "Cocktail reception & dinner", "Dietary requirements", "Message"];

// Run once as the spreadsheet owner before deploying the web app.
function setupRsvpSheet() {
  const book = SpreadsheetApp.openById(RSVP_SETTINGS.spreadsheetId);
  const sheet = book.getSheetByName(RSVP_SETTINGS.sheetName) || book.insertSheet(RSVP_SETTINGS.sheetName);
  if (sheet.getLastRow() === 0) sheet.appendRow(RSVP_HEADERS);
  checkHeaders_(sheet);
  book.setSpreadsheetTimeZone("Asia/Singapore");
  sheet.setFrozenRows(1);
  sheet.getRange(1, 1, 1, RSVP_HEADERS.length).setBackground("#942c35").setFontColor("#ffffff").setFontWeight("bold");
  sheet.getRange("A:A").setNumberFormat("yyyy-mm-dd hh:mm:ss");
  sheet.getRange("D:D").setNumberFormat("@");
  sheet.setColumnWidth(1, 165);
  sheet.setColumnWidth(2, 285);
  sheet.setColumnWidth(3, 180);
  sheet.setColumnWidth(4, 230);
  sheet.setColumnWidths(5, 5, 150);
  sheet.setColumnWidths(10, 2, 260);
  return book.getUrl();
}

function checkHeaders_(sheet) {
  const actual = sheet.getRange(1, 1, 1, RSVP_HEADERS.length).getValues()[0];
  if (actual.some((value, index) => value !== RSVP_HEADERS[index])) throw new Error("The RSVP sheet columns do not match. Run setup on an empty response tab.");
}

function text_(value, label, limit, required) {
  if (typeof value !== "string") value = "";
  const result = value.replace(/\r\n/g, "\n").trim();
  if ((required && !result) || result.length > limit) throw new Error("Please check " + label + ".");
  return result;
}

function validateRsvp_(parameters, multiple) {
  if (parameters.website) throw new Error("We couldn’t save this response. Please try again.");
  const requestId = text_(parameters.requestId, "your submission", 80, true);
  if (!/^[a-zA-Z0-9-]{20,80}$/.test(requestId)) throw new Error("Please refresh the invitation and try again.");
  const name = text_(parameters.fullName, "your name", 100, true);
  const phone = text_(parameters.phone, "your phone number", 30, true);
  if (!["yes", "no"].includes(parameters.attendance)) throw new Error("Please choose whether you can attend.");
  const yes = parameters.attendance === "yes";
  const events = yes ? [...new Set(multiple.events || [])] : [];
  if (yes && (!events.length || events.some((event) => !["solemnization", "tea_lunch", "dinner"].includes(event)))) throw new Error("Please choose the celebrations you’ll attend.");
  const count = yes ? 1 : 0;
  const dietary = yes ? text_(parameters.dietary, "the dietary requirements", 700, false) : "";
  const message = text_(parameters.message, "your message", 1000, false);
  return { requestId, name, phone, yes, events, count, dietary, message };
}

// Preserve guest input as text, including strings that resemble formulas.
function cellText_(value) {
  return /^[=+\-@\t\r]/.test(value) ? "'" + value : value;
}

// Ignore visual formatting; local eight-digit numbers use Singapore's country code.
// Free-form values remain supported, without phone-format validation.
function phoneKey_(value) {
  const text = String(value).normalize("NFKC").trim();
  if (/^\+?[\d\s().-]+$/.test(text) && /\d/.test(text)) {
    let digits = text.replace(/\D/g, "");
    if (digits.startsWith("00")) digits = digits.slice(2);
    return digits.length === 8 ? "65" + digits : digits;
  }
  return text.toLowerCase().replace(/\s+/g, " ");
}

function responseSheet_() {
  const sheet = SpreadsheetApp.openById(RSVP_SETTINGS.spreadsheetId).getSheetByName(RSVP_SETTINGS.sheetName);
  if (!sheet) throw new Error("The response sheet has not been set up.");
  checkHeaders_(sheet);
  return sheet;
}

function findPhoneRow_(sheet, phone) {
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return 0;
  const key = phoneKey_(phone);
  const matches = [];
  sheet.getRange(2, 4, lastRow - 1, 1).getDisplayValues().forEach((row, index) => {
    if (phoneKey_(row[0]) === key) matches.push(index + 2);
  });
  // Leave historic duplicates untouched rather than silently choosing someone's reply.
  if (matches.length > 1) throw new Error("We found more than one reply for this number. Please contact Gabriel or Edna.");
  return matches[0] || 0;
}

function lookupRsvp_(phone) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sheet = responseSheet_();
    const rowNumber = findPhoneRow_(sheet, phone);
    if (!rowNumber) return { found: false };
    const row = sheet.getRange(rowNumber, 1, 1, RSVP_HEADERS.length).getDisplayValues()[0];
    const yes = row[4] === "Yes";
    return { found: true, entry: {
      fullName: row[2], attendance: yes ? "yes" : "no",
      events: yes ? ["solemnization", "tea_lunch", "dinner"].filter((event, index) => row[index + 6] === "Yes") : [],
      dietary: yes ? row[9] : "",
    } };
  } finally {
    lock.releaseLock();
  }
}

function saveRsvp_(entry) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sheet = responseSheet_();
    const rowNumber = findPhoneRow_(sheet, entry.phone);
    const existing = rowNumber ? sheet.getRange(rowNumber, 1, 1, RSVP_HEADERS.length).getValues()[0] : null;
    // A retry of a completed request must not create or rewrite another row.
    if (existing && existing[1] === entry.requestId) return { updated: true };
    const row = [existing ? existing[0] : new Date(), entry.requestId, cellText_(entry.name), cellText_(entry.phone), entry.yes ? "Yes" : "No", entry.count,
      entry.events.includes("solemnization") ? "Yes" : "No", entry.events.includes("tea_lunch") ? "Yes" : "No", entry.events.includes("dinner") ? "Yes" : "No",
      cellText_(entry.dietary), cellText_(entry.message)];
    const destination = rowNumber || sheet.getLastRow() + 1;
    sheet.getRange(destination, 4).setNumberFormat("@");
    sheet.getRange(destination, 1, 1, RSVP_HEADERS.length).setValues([row]);
    SpreadsheetApp.flush();
    return { updated: !!rowNumber };
  } finally {
    lock.releaseLock();
  }
}

function receipt_(origin, response) {
  const data = JSON.stringify(response).replace(/</g, "\\u003c");
  const target = JSON.stringify(origin);
  return HtmlService.createHtmlOutput('<!doctype html><html><head><meta charset="utf-8"></head><body><script>window.top.postMessage(' + data + ',' + target + ');</script></body></html>')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function doPost(event) {
  const parameters = event && event.parameter || {};
  const origin = parameters.returnOrigin;
  if (!RSVP_SETTINGS.allowedOrigins.includes(origin)) return HtmlService.createHtmlOutput("This invitation origin is not allowed.");
  const requestId = /^[a-zA-Z0-9-]{20,80}$/.test(parameters.requestId || "") ? parameters.requestId : "";
  // Keep the currently published form working while the new frontend is rolled out.
  const action = parameters.action || "save";
  const envelope = { channel: "gabna-rsvp", protocolVersion: 2, action, requestId };
  try {
    if (!requestId) throw new Error("Please refresh the invitation and try again.");
    if (parameters.website) throw new Error("We couldn’t save this response. Please try again.");
    let result;
    if (action === "lookup") {
      result = lookupRsvp_(text_(parameters.phone, "your phone number", 30, true));
    } else if (action === "save") {
      result = saveRsvp_(validateRsvp_(parameters, event.parameters || {}));
    } else {
      throw new Error("Please refresh the invitation and try again.");
    }
    return receipt_(origin, { ...envelope, ok: true, ...result });
  } catch (error) {
    const message = /^(Please |We couldn’t|We found more than one)/.test(error.message || "") ? error.message : "We couldn’t save your RSVP. Please try again in a moment.";
    return receipt_(origin, { ...envelope, ok: false, message });
  }
}

function doGet() {
  return HtmlService.createHtmlOutput("The wedding RSVP endpoint is ready (version 2). Submit your response from the invitation website.");
}
