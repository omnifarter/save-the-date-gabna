const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function backend() {
  const source = fs.readFileSync('backend/google-apps-script/Code.gs', 'utf8');
  const headers = vm.runInNewContext(source + '\nRSVP_HEADERS;');
  const rows = [Array.from(headers)];
  let locked = false;
  let flushes = 0;
  const display = value => typeof value === 'string' && value.startsWith("'") ? value.slice(1) : String(value ?? '');
  const sheet = {
    getLastRow: () => rows.length,
    getRange(row, column, height = 1, width = 1) {
      const values = () => Array.from({ length: height }, (_, i) => Array.from({ length: width }, (_, j) => rows[row + i - 1]?.[column + j - 1] ?? ''));
      return {
        getValues: values,
        getDisplayValues: () => values().map(row => row.map(display)),
        setNumberFormat() {},
        setValues(data) {
          assert.equal(locked, true, 'All response writes must hold the script lock');
          data.forEach((values, i) => {
            rows[row + i - 1] ||= [];
            values.forEach((value, j) => { rows[row + i - 1][column + j - 1] = value; });
          });
        },
      };
    },
  };
  const context = vm.createContext({
    SpreadsheetApp: {
      openById: () => ({ getSheetByName: () => sheet }),
      flush: () => { flushes++; },
    },
    LockService: { getScriptLock: () => ({
      waitLock() { assert.equal(locked, false); locked = true; },
      releaseLock() { locked = false; },
    }) },
    HtmlService: {
      XFrameOptionsMode: { ALLOWALL: 'ALLOWALL' },
      createHtmlOutput: html => ({ html, setXFrameOptionsMode() { return this; } }),
    },
  });
  vm.runInContext(source, context);
  let id = 0;
  function post(parameters, events = []) {
    const body = { returnOrigin: 'https://wedding.gabna.space', requestId: 'test-request-000000000' + (++id), ...parameters };
    const response = context.doPost({ parameter: body, parameters: { events } });
    const match = response.html.match(/window\.top\.postMessage\((.*),"https:\/\/wedding\.gabna\.space"\);/);
    return match ? JSON.parse(match[1]) : response.html;
  }
  return { context, rows, post, flushes: () => flushes };
}

const guest = { action: 'save', phone: '+65 8123 4567', fullName: 'Test Guest', attendance: 'yes', dietary: 'Vegetarian' };

test('unknown lookup never writes, then a new phone creates exactly one row', () => {
  const app = backend();
  assert.equal(app.post({ action: 'lookup', phone: guest.phone }).found, false);
  assert.equal(app.rows.length, 1);
  assert.equal(app.flushes(), 0);
  const saved = app.post(guest, ['dinner']);
  assert.equal(saved.ok, true);
  assert.equal(saved.updated, false);
  assert.equal(app.rows.length, 2);
  assert.equal(app.rows[1][5], 1);
  const found = app.post({ action: 'lookup', phone: '8123-4567' });
  assert.deepEqual(found.entry, { fullName: 'Test Guest', attendance: 'yes', events: ['dinner'], dietary: 'Vegetarian' });
  assert.equal(found.protocolVersion, 2);
  assert.equal(found.action, 'lookup');
});

test('formatted phone variants update the same row and preserve original timestamp', () => {
  const app = backend();
  app.post(guest, ['dinner']);
  const timestamp = app.rows[1][0];
  const updated = app.post({ ...guest, phone: '0065 (8123) 4567', fullName: 'Updated Guest' }, ['solemnization', 'tea_lunch']);
  assert.equal(updated.updated, true);
  assert.equal(app.rows.length, 2);
  assert.equal(app.rows[1][0], timestamp);
  assert.equal(app.rows[1][2], 'Updated Guest');
  assert.deepEqual(app.post({ action: 'lookup', phone: '6581234567' }).entry.events, ['solemnization', 'tea_lunch']);
});

test('declining an existing RSVP clears attending details and counts zero', () => {
  const app = backend();
  app.post(guest, ['dinner']);
  assert.equal(app.post({ ...guest, attendance: 'no' }).ok, true);
  assert.equal(app.rows.length, 2);
  assert.equal(app.rows[1][5], 0);
  assert.deepEqual(app.rows[1].slice(6, 10), ['No', 'No', 'No', '']);
  assert.deepEqual(app.post({ action: 'lookup', phone: guest.phone }).entry, { fullName: guest.fullName, attendance: 'no', events: [], dietary: '' });
});

test('retries are idempotent and concurrent new-phone replies resolve to updates', () => {
  const app = backend();
  const requestId = 'same-request-00000000000';
  app.post({ ...guest, requestId }, ['dinner']);
  app.post({ ...guest, requestId }, ['dinner']);
  assert.equal(app.rows.length, 2);
  assert.equal(app.flushes(), 1);
  const raced = app.post({ ...guest, fullName: 'Second tab' }, ['dinner']);
  assert.equal(raced.updated, true);
  assert.equal(app.rows.length, 2);
});

test('existing phone cells stored as numbers can still be recognised', () => {
  const app = backend();
  app.post(guest, ['dinner']);
  app.rows[1][3] = 81234567;
  assert.equal(app.post({ action: 'lookup', phone: '+65 8123 4567' }).found, true);
});

test('historic duplicate phone rows fail safely without overwriting or deleting data', () => {
  const app = backend();
  app.post(guest, ['dinner']);
  app.rows.push([...app.rows[1]]);
  const before = JSON.stringify(app.rows);
  assert.match(app.post({ action: 'lookup', phone: guest.phone }).message, /more than one/);
  assert.match(app.post(guest, ['dinner']).message, /more than one/);
  assert.equal(JSON.stringify(app.rows), before);
});

test('free-form phones stay supported, and cells resembling formulas stay text', () => {
  const app = backend();
  const result = app.post({ ...guest, phone: 'TEST ONLY', fullName: '=1+1', dietary: '@example' }, ['dinner']);
  assert.equal(result.ok, true);
  assert.equal(app.rows[1][2], "'=1+1");
  assert.equal(app.rows[1][9], "'@example");
  assert.equal(app.post({ action: 'lookup', phone: 'test only' }).found, true);
});

test('bad inputs, honeypots, invalid actions and unapproved origins never write', () => {
  const app = backend();
  for (const data of [
    { ...guest, phone: '' },
    { ...guest, website: 'spam' },
    { ...guest, action: 'delete' },
    { ...guest, attendance: 'invalid' },
    { ...guest, requestId: 'bad' },
  ]) assert.equal(app.post(data, ['dinner']).ok, false);
  assert.equal(app.post(guest, []).ok, false);
  assert.equal(app.post({ ...guest, returnOrigin: 'https://unapproved.example' }), 'This invitation origin is not allowed.');
  assert.equal(app.rows.length, 1);
});

test('legacy frontend can save while new backend is deployed first', () => {
  const app = backend();
  assert.equal(app.post({ ...guest, action: '' }, ['dinner']).ok, true);
  assert.equal(app.rows.length, 2);
});
