#!/usr/bin/env node

/**
 * Catalyst Telegram Alert — Standalone Telegram message sender.
 * Zero dependencies beyond Node.js stdlib.
 * Reads bot token from OpenClaw config. Bypasses the gateway entirely.
 *
 * Usage:
 *   node telegram-alert.js "Your message here"
 *   node telegram-alert.js --test   (sends a test ping)
 */

const https = require('https');
const fs = require('fs');
const path = require('path');

const OPENCLAW_DIR = process.env.OPENCLAW_STATE_DIR ||
  path.join(process.env.HOME || '/home/' + require('os').userInfo().username, '.openclaw');
const CONFIG_PATH = path.join(OPENCLAW_DIR, 'openclaw.json');
const PROFILE_PATH = path.join(
  process.env.OPENCLAW_WORKSPACE || path.join(OPENCLAW_DIR, 'workspace'),
  'catalyst-profile.json'
);

function loadConfig() {
  try {
    const raw = fs.readFileSync(CONFIG_PATH, 'utf8');
    const config = JSON.parse(raw);
    const botToken = config.channels?.telegram?.botToken;
    const allowFrom = config.channels?.telegram?.allowFrom;
    const chatId = allowFrom && allowFrom.length > 0 ? allowFrom[0] : null;
    return { botToken, chatId };
  } catch (e) {
    return { botToken: null, chatId: null, error: e.message };
  }
}

function sendTelegram(botToken, chatId, text) {
  return new Promise((resolve, reject) => {
    const payload = JSON.stringify({
      chat_id: chatId,
      text: text,
      parse_mode: 'Markdown',
      disable_web_page_preview: true
    });

    const options = {
      hostname: 'api.telegram.org',
      port: 443,
      path: `/bot${botToken}/sendMessage`,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(payload)
      }
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => {
        try {
          const result = JSON.parse(data);
          if (result.ok) {
            resolve(result);
          } else {
            reject(new Error(`Telegram API error: ${result.description}`));
          }
        } catch (e) {
          reject(new Error(`Invalid Telegram response: ${data.slice(0, 200)}`));
        }
      });
    });

    req.on('error', (e) => reject(e));
    req.setTimeout(15000, () => { req.destroy(); reject(new Error('Telegram request timeout')); });
    req.write(payload);
    req.end();
  });
}

async function main() {
  const args = process.argv.slice(2);
  const message = args.join(' ').trim();

  if (!message) {
    process.stderr.write('Usage: node telegram-alert.js "message"\n');
    process.exit(1);
  }

  const { botToken, chatId, error } = loadConfig();

  if (error) {
    process.stderr.write(`Config error: ${error}\n`);
    process.exit(1);
  }
  if (!botToken) {
    process.stderr.write('No Telegram bot token found in openclaw.json\n');
    process.exit(1);
  }
  if (!chatId) {
    process.stderr.write('No Telegram chat ID found in openclaw.json (channels.telegram.allowFrom)\n');
    process.exit(1);
  }

  const text = message === '--test'
    ? `*Catalyst* cockroach ping.\nTimestamp: ${new Date().toISOString()}\nHost: ${require('os').hostname()}`
    : message;

  try {
    await sendTelegram(botToken, chatId, text);
    process.stdout.write('OK\n');
  } catch (e) {
    process.stderr.write(`Send failed: ${e.message}\n`);
    process.exit(1);
  }
}

// Export for use by cockroach.js
module.exports = { sendTelegram, loadConfig };

// Run if called directly
if (require.main === module) {
  main();
}
