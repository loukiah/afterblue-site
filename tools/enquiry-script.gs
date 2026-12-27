// Afterblue enquiry form: saves each enquiry to a Google Sheet,
// sends the couple an automatic reply, and emails Loukia a copy.
// Runs as a Google Apps Script web app (free).

const FROM = 'hello@afterblueweddings.com';
const NOTIFY = 'hello@afterblueweddings.com';
const SITE = 'https://afterblueweddings.com';

function doPost(e) {
  const p = (e && e.parameter) || {};
  if (p.website) return done(); // spam trap
  const names = clean(p.names);
  const email = clean(p.email);
  if (!email || email.indexOf('@') < 0) return done();

  sheet().appendRow([new Date(), names, email, clean(p.date), clean(p.place),
    clean(p.guests), clean(p.collection), clean(p.message), 'New']);

  const opts = { name: 'Loukia, Afterblue', replyTo: FROM };
  if (GmailApp.getAliases().indexOf(FROM) > -1) opts.from = FROM;
  GmailApp.sendEmail(email, 'Thank you for writing', reply(names, clean(p.date)), opts);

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
      'All enquiries: ' + sheet().getParent().getUrl()
    ].join('\n')
  });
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
