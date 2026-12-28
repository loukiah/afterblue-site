// Afterblue enquiry form: saves each enquiry to a Google Sheet,
// sends the couple an automatic reply, and emails Loukia a copy.
// Runs as a Google Apps Script web app (free).

const FROM = 'hello@afterblueweddings.com';
const NOTIFY = 'hello@afterblueweddings.com';
const SITE = 'https://afterblueweddings.com';

function doPost(e) {
  const p = (e && e.parameter) || {};
  if (p.website) return done(); // spam trap
  // Real enquiries come through the page script, which adds a check value and the time spent on the form.
  const year = new Date().getFullYear();
  if (p.k !== 'ab-' + year && p.k !== 'ab-' + (year - 1)) return done();
  if (!(Number(p.t) > 4000)) return done();
  const names = clean(p.names);
  const email = clean(p.email);
  if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return done();
  // A wedding date in a past year is a bot.
  const y = String(p.date || '').match(/(19|20)\d\d/);
  if (y && Number(y[0]) < year) return done();
  // One automatic reply per address every six hours.
  const cache = CacheService.getScriptCache();
  const key = 'e:' + email.toLowerCase();
  if (cache.get(key)) return done();
  cache.put(key, '1', 21600);

  const sh = sheet();
  sh.appendRow([new Date(), names, email, clean(p.date), clean(p.place),
    clean(p.guests), clean(p.collection), clean(p.message), 'New']);
  const row = sh.getLastRow();

  try {
    const opts = { name: 'Loukia, Afterblue', replyTo: FROM };
    if (GmailApp.getAliases().indexOf(FROM) > -1) opts.from = FROM;
    GmailApp.sendEmail(email, 'Thank you for writing', reply(names, clean(p.date)), opts);
  } catch (err) {
    sh.getRange(row, 9).setValue('New (automatic reply failed: ' + err.message + ')');
  }

  try {
  MailApp.sendEmail({
    to: NOTIFY,
    replyTo: email,
    subject: 'New enquiry: ' + names + (p.date ? ', ' + clean(p.date) : ''),
    body: [
      'Names: ' + names,
      'Email: ' + email,
      'Date: ' + clean(p.date),
      'Place: ' + clean(p.place),
      'Guests: ' + clean(p.guests),
      'Collection: ' + clean(p.collection),
      '',
      clean(p.message),
      '',
      'All enquiries: ' + sh.getParent().getUrl()
    ].join('\n')
  });
  } catch (err) {
    sh.getRange(row, 10).setValue('Notification failed: ' + err.message);
  }
  return done();
}

function reply(names, date) {
  const hi = names ? 'Hi ' + names + ',' : 'Hi,';
  const when = date ? ' for ' + date : '';
  return [
    hi,
    '',
    'Thank you for telling me about your day. I have your message, and I will write back to you myself within two days, once I have checked my calendar' + when + '.',
    '',
    'This is how it usually goes from here:',
    '',
    '1. I send you the collection that fits your day, with everything that is included.',
    '2. If you like, we have a short call to get to know each other.',
    '3. You sign online, and the date is yours.',
    '',
    'The collections and a few full weddings are on ' + SITE + '.',
    '',
    'Talk soon,',
    'Loukia',
    'Afterblue'
  ].join('\n');
}

function sheet() {
  const props = PropertiesService.getScriptProperties();
  let id = props.getProperty('SHEET_ID');
  let ss;
  if (id) {
    ss = SpreadsheetApp.openById(id);
  } else {
    ss = SpreadsheetApp.create('Afterblue enquiries');
    props.setProperty('SHEET_ID', ss.getId());
    const s = ss.getSheets()[0];
    s.setName('Enquiries');
    s.appendRow(['Received', 'Names', 'Email', 'Date', 'Place', 'Guests', 'Collection', 'Message', 'Status']);
    s.setFrozenRows(1);
  }
  return ss.getSheetByName('Enquiries');
}

function clean(v) {
  return String(v || '').trim().slice(0, 2000);
}

function done() {
  return ContentService.createTextOutput('ok');
}

// Run once from the editor to grant permissions and create the Sheet.
function setup() {
  Logger.log(sheet().getParent().getUrl());
}

// Shows how many emails the script can still send today.
function quota() {
  Logger.log('Emails left today: ' + MailApp.getRemainingDailyQuota());
}

// Removes the rows from the RobertIdody spam run on 28 Dec 2026.
function removeSpamRows() {
  const sh = sheet();
  const vals = sh.getDataRange().getValues();
  let n = 0;
  for (let i = vals.length - 1; i >= 1; i--) {
    if (String(vals[i][1]).trim() === 'RobertIdody') { sh.deleteRow(i + 1); n++; }
  }
  Logger.log('Removed ' + n + ' rows, ' + (sh.getLastRow() - 1) + ' left');
}
