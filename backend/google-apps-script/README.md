# Phone-first RSVP lookup and updates

Each phone number identifies one RSVP. The form checks the number before asking for a name. A recognised number loads the saved name, attendance, celebrations and dietary requirements; saving replaces that response row. An unknown number starts an empty reply and creates a row on save.

Spaces, brackets, dashes and an international `+` / `00` prefix do not change a numeric identifier. Eight-digit local numbers use Singapore's `65` country code, so `8123 4567`, `+65 8123 4567`, and `006581234567` match. This does not validate the number or send an SMS. Free-form values remain accepted.

Phone numbers act as the only identifier: someone who knows a number can load and change the associated reply. People who share a number also share a response. Lookup does not return the full guest list.

## Upgrade the existing Google Apps Script deployment

1. Open the existing Apps Script project attached to your RSVP sheet.
2. Keep a copy of the existing `spreadsheetId` value from its `RSVP_SETTINGS` block.
3. Replace `Code.gs` with this folder's updated `Code.gs`, then put that same spreadsheet ID back in `RSVP_SETTINGS.spreadsheetId`. Keep the existing sheet name if it differs from `RSVP Responses`.
4. Save, then choose **Deploy → Manage deployments**. Edit the existing web app deployment, select **New version**, and deploy. Keep **Execute as: Me** and **Who has access: Anyone**. Editing the deployment preserves the `/exec` URL already configured on the website.
5. Open the `/exec` URL in a signed-out browser. The endpoint's readiness message should include `version 2`.
6. Publish the frontend after the backend upgrade. The old form remains compatible with the upgraded backend while the website is being published. The new form stops at the phone lookup if it receives an old backend response.

Existing sheet columns and saved rows are retained; no migration or clearing of responses is needed. `setupRsvpSheet` is only needed for initial setup, not this upgrade. Saves format phone cells as text and preserve the original submission timestamp.

If multiple historical rows already share a number, lookup and save return a contact-the-couple message rather than guessing which row to overwrite. Consolidate those duplicates manually in Sheets before that number can update. A script lock protects the find-and-save operation so simultaneous new submissions for the same phone do not append duplicate rows. Retries reuse a request ID and do not write the same submission again.

## Checks

Run the backend tests from the repository root:

```sh
node --test tests/rsvp-backend.test.cjs
```

For browser checks, serve the site at `http://127.0.0.1:8765`, open a fresh page in `agent-browser`, and evaluate `tests/rsvp-ui.browser.js`. The browser test intercepts all submission transport and uses simulated responses; it does not send real RSVPs. The backend tests run against an in-memory Sheets substitute, not Google Sheets.

After upgrading and publishing, use a clearly labelled test number to create a reply, reopen the form with the same number, change its answers and confirm the same sheet row is updated. Remove that test row afterwards.
