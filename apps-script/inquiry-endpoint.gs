/**
 * Portfolio Inquiry Endpoint — Google Sheets + Instant Email Alert
 *
 * Deploy steps (once, in a Google Sheet you own):
 * 1. Open your Inquiries Google Sheet -> Extensions -> Apps Script -> paste this file.
 * 2. Deploy -> New deployment -> Web app (Execute as: Me | Who has access: Anyone).
 * 3. Paste the /exec URL into INQUIRY_ENDPOINT inside js/app.js.
 */

var INQUIRY_NOTIFY_EMAIL = "muhammad.essam811@gmail.com";
var INQUIRY_SHEET_NAME = "Inquiries";

function doGet() {
  return jsonResponse({ ok: true, service: "portfolio-inquiry-endpoint" });
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);

  try {
    var payload = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    var scope = String(payload.scope || "General Inquiry").trim().slice(0, 80);
    var name = String(payload.name || "").trim().slice(0, 120);
    var email = String(payload.email || "").trim().slice(0, 160);
    var preferredTime = String(payload.preferredTime || "").trim().slice(0, 120);
    var notes = String(payload.notes || "").trim().slice(0, 1200);
    var pageUrl = String(payload.pageUrl || payload.page || "").trim().slice(0, 300);

    if (!name || !email) {
      return jsonResponse({ ok: false, error: "Name and email are required." });
    }

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName(INQUIRY_SHEET_NAME) || ss.insertSheet(INQUIRY_SHEET_NAME);
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(["Timestamp", "Scope", "Name", "Email", "Preferred Time", "Notes", "Source Page"]);
      sheet.getRange(1, 1, 1, 7).setFontWeight("bold");
    }

    sheet.appendRow([new Date(), scope, name, email, preferredTime, notes, pageUrl]);

    MailApp.sendEmail({
      to: INQUIRY_NOTIFY_EMAIL,
      replyTo: email,
      subject: "Portfolio Inquiry: " + scope + " (" + name + ")",
      body:
        "New inquiry received from your portfolio:\n\n" +
        "Scope: " + scope + "\n" +
        "Name: " + name + "\n" +
        "Email: " + email + "\n" +
        "Preferred Time: " + preferredTime + "\n" +
        "Notes:\n" + (notes || "(none)") + "\n\n" +
        "Page: " + pageUrl
    });

    return jsonResponse({ ok: true });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
