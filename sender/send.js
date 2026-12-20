// Sends one vocab push with probability from config.json, only 09:00-21:00 Warsaw time.
// Usage: node send.js [--force]   one run (launchd calls this every 10 min)
//        node send.js --loop      run forever, one roll at every 10-minute mark (container mode)
// Data files live in DATA_DIR (default: this folder).
const fs = require('fs');
const path = require('path');
const webpush = require('web-push');

const dir = process.env.DATA_DIR || __dirname;
const read = (name) => JSON.parse(fs.readFileSync(path.join(dir, name), 'utf8'));
const loopMode = process.argv.includes('--loop');

function log(line) {
  const text = new Date().toISOString() + ' ' + line;
  if (loopMode) console.log(text); // docker logs
  try { fs.appendFileSync(path.join(dir, 'push.log'), text + '\n'); } catch (e) { /* read-only data dir: stdout only */ }
}

// 09:00 <= Warsaw local time < 21:00, independent of the machine time zone.
function inWindow(date) {
  const h = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Warsaw', hour: '2-digit', hourCycle: 'h23' }).format(date));
  return h >= 9 && h < 21;
}

// Returns true on success (or skip), false on a failed send.
async function runOnce(force) {
  const config = read('config.json');
  if (!force && !inWindow(new Date())) return true;
  if (!force && Math.random() >= config.probability) return true; // silent skip keeps the log small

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
    if (force && !loopMode) console.log('sent word #' + i + ', status ' + res.statusCode);
    return true;
  } catch (err) {
    const code = err.statusCode;
    if (code === 404 || code === 410) {
      log('SUBSCRIPTION EXPIRED (' + code + '): reopen the app, tap Copy, replace subscription.json');
    } else {
      log('ERROR ' + (code || '') + ' ' + (err.body || err.message).toString().trim());
    }
    console.error('push failed: ' + (code || err.message));
    return false;
  }
}

// Milliseconds until the next wall-clock mark divisible by 10 minutes.
function msToNextMark(now) {
  const step = 10 * 60 * 1000;
  return step - (now % step);
}

function loop() {
  log('loop started, data dir ' + dir);
  let timer;
  const stop = () => { clearTimeout(timer); process.exit(0); };
  process.on('SIGTERM', stop);
  process.on('SIGINT', stop);
  const tick = async () => {
    try { await runOnce(false); } catch (err) { log('ERROR ' + err.message); }
    timer = setTimeout(tick, msToNextMark(Date.now()) + 1000); // +1s so we land just after the mark
  };
  timer = setTimeout(tick, msToNextMark(Date.now()) + 1000);
}

if (require.main === module) {
  if (loopMode) {
    loop();
  } else {
    runOnce(process.argv.includes('--force'))
      .then((ok) => { if (!ok) process.exitCode = 1; })
      .catch((err) => { log('ERROR ' + err.message); console.error(err.message); process.exitCode = 1; });
  }
}
module.exports = { inWindow, msToNextMark };
