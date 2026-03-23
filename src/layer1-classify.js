#!/usr/bin/env node

/**
 * Catalyst Layer 1 Classifier — Optional local LLM analysis.
 * Reads flagged interactions from observations (corrections, failures, ambiguous outcomes)
 * and classifies them using whatever local model is available via Ollama.
 *
 * Gracefully degrades: if no local model, exits with status 0 and a note.
 *
 * Usage:
 *   node layer1-classify.js          # Classify and append to insights
 *   node layer1-classify.js --dry    # Show what would be classified, don't call LLM
 */

const fs = require('fs');
const path = require('path');
const http = require('http');
const os = require('os');

const WORKSPACE = process.env.OPENCLAW_WORKSPACE ||
  path.join(os.homedir(), '.openclaw', 'workspace');
const CATALYST_DATA = path.join(WORKSPACE, 'catalyst-data');
const OBS_LOG = path.join(CATALYST_DATA, 'catalyst-observations.log');
const ANALYSIS_FILE = path.join(CATALYST_DATA, 'catalyst-analysis.json');
const INSIGHTS_FILE = path.join(CATALYST_DATA, 'catalyst-insights.json');
const SESSIONS_DIR = path.join(os.homedir(), '.openclaw', 'agents', 'main', 'sessions');

const OPENCLAW_CONFIG = path.join(os.homedir(), '.openclaw', 'openclaw.json');
const DRY_RUN = process.argv.includes('--dry');

// ── Find Ollama endpoint ───────────────────────────────────────────

function getOllamaConfig() {
  try {
    const config = JSON.parse(fs.readFileSync(OPENCLAW_CONFIG, 'utf8'));
    const ollama = config.models?.providers?.ollama;
    if (!ollama?.baseUrl) return null;

    // Find the first available model
    const models = ollama.models || [];
    const modelId = models.length > 0 ? models[0].id : null;
    if (!modelId) return null;

    const url = new URL(ollama.baseUrl);
    return {
      host: url.hostname,
      port: parseInt(url.port, 10) || 11434,
      model: modelId
    };
  } catch {
    return null;
  }
}

// ── Call local model ───────────────────────────────────────────────

function callOllama(config, prompt) {
  return new Promise((resolve, reject) => {
    const payload = JSON.stringify({
      model: config.model,
      prompt: prompt,
      stream: false,
      options: { temperature: 0.1, num_predict: 500 }
    });

    const req = http.request({
      hostname: config.host,
      port: config.port,
      path: '/api/generate',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      timeout: 60000
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const result = JSON.parse(data);
          resolve(result.response || '');
        } catch {
          reject(new Error('Invalid Ollama response'));
        }
      });
    });

    req.on('error', reject);
    req.on('timeout', () => { req.destroy(); reject(new Error('Ollama timeout')); });
    req.write(payload);
    req.end();
  });
}

// ── Test Ollama connectivity ───────────────────────────────────────

function testOllama(config) {
  return new Promise((resolve) => {
    const req = http.request({
      hostname: config.host,
      port: config.port,
      path: '/api/tags',
      method: 'GET',
      timeout: 5000
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve(true));
    });
    req.on('error', () => resolve(false));
    req.on('timeout', () => { req.destroy(); resolve(false); });
    req.end();
  });
}

// ── Extract flagged interactions from session data ─────────────────

function extractFlaggedInteractions() {
  // Load observations that indicate issues
  if (!fs.existsSync(OBS_LOG)) return [];

  const lines = fs.readFileSync(OBS_LOG, 'utf8').trim().split('\n');
  const flagged = [];

  for (const line of lines) {
    try {
      const obs = JSON.parse(line);
      if (obs.correction_detected || obs.rapid_followup) {
        flagged.push(obs);
      }
    } catch { /* skip */ }
  }

  // Also check analysis for capability gaps
  if (fs.existsSync(ANALYSIS_FILE)) {
    try {
      const analysis = JSON.parse(fs.readFileSync(ANALYSIS_FILE, 'utf8'));
      if (analysis.capability_gaps?.length > 0) {
        for (const gap of analysis.capability_gaps) {
          flagged.push({
            type: 'capability_gap',
            tool: gap.tool,
            failures: gap.failures,
            rate: gap.rate
          });
        }
      }
    } catch { /* skip */ }
  }

  return flagged;
}

// ── Get conversation excerpt for a flagged observation ──────────────

function getConversationExcerpt(obs) {
  if (!obs.session || !obs.timestamp) return null;
  const filepath = path.join(SESSIONS_DIR, obs.session);
  if (!fs.existsSync(filepath)) return null;

  try {
    const content = fs.readFileSync(filepath, 'utf8');
    const lines = content.trim().split('\n');
    const messages = [];

    for (const line of lines) {
      try {
        const entry = JSON.parse(line);
        if (entry.type === 'message' && entry.message) {
          messages.push(entry);
        }
      } catch { /* skip */ }
    }

    // Find the message closest to the observation timestamp
    const obsTime = new Date(obs.timestamp).getTime();
    let closest = -1;
    let minDiff = Infinity;
    for (let i = 0; i < messages.length; i++) {
      const msgTime = new Date(messages[i].timestamp).getTime();
      const diff = Math.abs(msgTime - obsTime);
      if (diff < minDiff) { minDiff = diff; closest = i; }
    }

    if (closest < 0) return null;

    // Get 2 messages before and 2 after for context
    const start = Math.max(0, closest - 2);
    const end = Math.min(messages.length, closest + 3);
    const excerpt = messages.slice(start, end).map(m => {
      const role = m.message.role;
      const text = extractText(m.message.content);
      return `[${role}]: ${text.slice(0, 300)}`;
    });

    return excerpt.join('\n');
  } catch {
    return null;
  }
}

function extractText(content) {
  if (!content) return '';
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) {
    return content.filter(c => c.type === 'text').map(c => c.text || '').join(' ');
  }
  return '';
}

// ── Build classification prompt ────────────────────────────────────

function buildPrompt(flaggedItems) {
  const items = flaggedItems.slice(0, 5); // Limit to 5 per run to control cost

  let prompt = `You are analyzing an AI agent's interactions to improve its performance.
Below are flagged interactions where the user may have been unsatisfied.
For each, classify:
1. What the user likely wanted
2. What went wrong (format mismatch, wrong answer, missing capability, too verbose, wrong tone)
3. A specific SOUL.md instruction that would prevent this in the future

Respond as JSON array with objects: {"index": N, "issue_type": "...", "what_user_wanted": "...", "what_went_wrong": "...", "soul_instruction": "..."}

Flagged interactions:
`;

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (item.type === 'capability_gap') {
      prompt += `\n[${i}] CAPABILITY GAP: Tool "${item.tool}" failed ${item.failures} times (${(item.rate * 100).toFixed(0)}% failure rate)\n`;
    } else {
      const excerpt = getConversationExcerpt(item);
      prompt += `\n[${i}] ${item.correction_detected ? 'CORRECTION' : 'RAPID FOLLOWUP'}:\n`;
      if (excerpt) {
        prompt += excerpt + '\n';
      } else {
        prompt += `(no excerpt available, session: ${item.session})\n`;
      }
    }
  }

  return prompt;
}

// ── Main ───────────────────────────────────────────────────────────

async function main() {
  const ollamaConfig = getOllamaConfig();

  if (!ollamaConfig) {
    process.stdout.write('[layer1] No Ollama config found. Skipping classification (this is fine).\n');
    process.exit(0);
  }

  process.stdout.write(`[layer1] Found Ollama at ${ollamaConfig.host}:${ollamaConfig.port} with model ${ollamaConfig.model}\n`);

  const flagged = extractFlaggedInteractions();
  process.stdout.write(`[layer1] Found ${flagged.length} flagged interactions\n`);

  if (flagged.length === 0) {
    process.stdout.write('[layer1] Nothing to classify. Agent is performing well.\n');
    process.exit(0);
  }

  if (DRY_RUN) {
    process.stdout.write('[layer1] Dry run — would classify these:\n');
    for (const item of flagged.slice(0, 5)) {
      if (item.type === 'capability_gap') {
        process.stdout.write(`  - Capability gap: ${item.tool} (${item.failures} failures)\n`);
      } else {
        process.stdout.write(`  - ${item.correction_detected ? 'Correction' : 'Rapid followup'} in ${item.session}\n`);
      }
    }
    process.exit(0);
  }

  // Test connectivity
  const reachable = await testOllama(ollamaConfig);
  if (!reachable) {
    process.stdout.write(`[layer1] Ollama not reachable at ${ollamaConfig.host}:${ollamaConfig.port}. Skipping.\n`);
    process.exit(0);
  }

  const prompt = buildPrompt(flagged);
  process.stdout.write(`[layer1] Sending ${flagged.slice(0, 5).length} items to ${ollamaConfig.model}...\n`);

  try {
    const response = await callOllama(ollamaConfig, prompt);
    process.stdout.write(`[layer1] Got response (${response.length} chars)\n`);

    // Try to parse as JSON
    let insights = [];
    try {
      // Find JSON array in response
      const jsonMatch = response.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        insights = JSON.parse(jsonMatch[0]);
      }
    } catch {
      // If not valid JSON, store raw response as a single insight
      insights = [{ raw_response: response, parsed: false }];
    }

    // Load existing insights or start fresh
    let existingInsights = { entries: [], generated_at: '' };
    if (fs.existsSync(INSIGHTS_FILE)) {
      try {
        existingInsights = JSON.parse(fs.readFileSync(INSIGHTS_FILE, 'utf8'));
      } catch { /* fresh */ }
    }

    // Append new insights
    existingInsights.entries.push({
      classified_at: new Date().toISOString(),
      model: ollamaConfig.model,
      flagged_count: flagged.length,
      classified_count: insights.length,
      insights: insights
    });
    existingInsights.generated_at = new Date().toISOString();

    // Keep last 30 entries
    if (existingInsights.entries.length > 30) {
      existingInsights.entries = existingInsights.entries.slice(-30);
    }

    fs.writeFileSync(INSIGHTS_FILE, JSON.stringify(existingInsights, null, 2));
    process.stdout.write(`[layer1] Saved ${insights.length} insights to ${INSIGHTS_FILE}\n`);

  } catch (e) {
    process.stdout.write(`[layer1] Classification failed: ${e.message}. Skipping.\n`);
    process.exit(0); // Graceful degradation — never crash
  }
}

main();
