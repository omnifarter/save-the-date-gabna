/* Google Apps Script web app: append-only, private RSVP response sheet. */
const RSVP_SETTINGS = Object.freeze({
  spreadsheetId: "PASTE_YOUR_GOOGLE_SHEET_ID_HERE",
  sheetName: "RSVP Responses",
  allowedOrigins: ["https://wedding.gabna.space", "http://localhost:8765", "http://127.0.0.1:8765"],
});
const RSVP_HEADERS = ["Submitted at", "Request ID", "Full name", "Email", "Attending", "Guests", "Solemnization", "Tea ceremony & lunch", "Cocktail reception & dinner", "Other guest names", "Dietary requirements", "Message"];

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
  sheet.setColumnWidth(1, 165);
  sheet.setColumnWidth(2, 285);
  sheet.setColumnWidth(3, 180);
  sheet.setColumnWidth(4, 230);
  sheet.setColumnWidths(5, 5, 150);
  sheet.setColumnWidths(10, 3, 260);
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
  const email = text_(parameters.email, "your email address", 254, true).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Please check your email address.");
  if (!["yes", "no"].includes(parameters.attendance)) throw new Error("Please choose whether you can attend.");
  const yes = parameters.attendance === "yes";
  const events = yes ? [...new Set(multiple.events || [])] : [];
  if (yes && (!events.length || events.some((event) => !["solemnization", "tea_lunch", "dinner"].includes(event)))) throw new Error("Please choose the celebrations you’ll attend.");
  const count = yes ? Number(parameters.guests) : 0;
  if (yes && (!Number.isInteger(count) || count < 1 || count > 10)) throw new Error("Please check the number of guests.");
  const otherNames = yes && count > 1 ? text_(parameters.otherGuests, "the other guest names", 700, true) : "";
  const dietary = yes ? text_(parameters.dietary, "the dietary requirements", 700, false) : "";
  const message = text_(parameters.message, "your message", 1000, false);
  return { requestId, name, email, yes, events, count, otherNames, dietary, message };
}

// Preserve guest input as text, including strings that resemble formulas.
function cellText_(value) {
  return /^[=+\-@\t\r]/.test(value) ? "'" + value : value;
}

function saveRsvp_(entry) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sheet = SpreadsheetApp.openById(RSVP_SETTINGS.spreadsheetId).getSheetByName(RSVP_SETTINGS.sheetName);
    if (!sheet) throw new Error("The response sheet has not been set up.");
    checkHeaders_(sheet);
    const lastRow = sheet.getLastRow();
    if (lastRow > 1 && sheet.getRange(2, 2, lastRow - 1, 1).createTextFinder(entry.requestId).matchEntireCell(true).findNext()) return;
    const cache = CacheService.getScriptCache();
    const digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, entry.email);
    const key = "rsvp:" + Utilities.base64EncodeWebSafe(digest);
    if (cache.get(key)) throw new Error("Please wait a moment before sending another response.");
    const row = [new Date(), entry.requestId, cellText_(entry.name), cellText_(entry.email), entry.yes ? "Yes" : "No", entry.count,
      entry.events.includes("solemnization") ? "Yes" : "No", entry.events.includes("tea_lunch") ? "Yes" : "No", entry.events.includes("dinner") ? "Yes" : "No",
      cellText_(entry.otherNames), cellText_(entry.dietary), cellText_(entry.message)];
    sheet.appendRow(row);
    SpreadsheetApp.flush();
    cache.put(key, "1", 30);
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
  try {
    const entry = validateRsvp_(parameters, event.parameters || {});
    saveRsvp_(entry);
    return receipt_(origin, { channel: "gabna-rsvp", requestId: entry.requestId, ok: true });
  } catch (error) {
    // Only validation and rate-limit errors are shown to guests; never expose sheet details.
    const message = /^(Please |We couldn’t)/.test(error.message || "") ? error.message : "We couldn’t save your RSVP. Please try again in a moment.";
    return receipt_(origin, { channel: "gabna-rsvp", requestId, ok: false, message });
  }
}

function doGet() {
  return HtmlService.createHtmlOutput("The wedding RSVP endpoint is ready. Submit your response from the invitation website.");
}
