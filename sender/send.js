// Sends one vocab push. Run every 10 min by launchd; sends with probability from config.json.
// Usage: node send.js [--force]
const fs = require('fs');
const path = require('path');
const webpush = require('web-push');

const dir = __dirname;
const read = (name) => JSON.parse(fs.readFileSync(path.join(dir, name), 'utf8'));
const log = (line) => fs.appendFileSync(path.join(dir, 'push.log'), new Date().toISOString() + ' ' + line + '\n');

// 09:00 <= Warsaw local time < 21:00, independent of the Mac time zone.
function inWindow(date) {
  const h = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Warsaw', hour: '2-digit', hourCycle: 'h23' }).format(date));
  return h >= 9 && h < 21;
}

async function main() {
  const config = read('config.json');
  const force = process.argv.includes('--force');
  if (!force && !inWindow(new Date())) return;
  if (!force && Math.random() >= config.probability) return; // silent skip keeps the log small

  const words = read('words.json');
  const vapid = read('vapid.json');
  const subscription = read('subscription.json');
  const i = Math.floor(Math.random() * words.length);
  const { ru, ro } = words[i];
  const payload = JSON.stringify({ title: config.titleTemplate.replace('{ru}', ru), body: config.body, ru, ro });

  webpush.setVapidDetails(vapid.subject, vapid.publicKey, vapid.privateKey);
  try {
    const res = await webpush.sendNotification(subscription, payload, { TTL: 3600, urgency: 'normal' });
    log('sent ' + i + ' status ' + res.statusCode + (force ? ' (force)' : ''));
    if (force) console.log('sent word #' + i + ', status ' + res.statusCode);
  } catch (err) {
    const code = err.statusCode;
    if (code === 404 || code === 410) {
      log('SUBSCRIPTION EXPIRED (' + code + '): reopen the app, tap Copy, replace sender/subscription.json');
    } else {
      log('ERROR ' + (code || '') + ' ' + (err.body || err.message).toString().trim());
    }
    console.error('push failed: ' + (code || err.message));
    process.exitCode = 1;
  }
}

if (require.main === module) {
  main().catch((err) => { log('ERROR ' + err.message); console.error(err.message); process.exitCode = 1; });
}
module.exports = { inWindow };
