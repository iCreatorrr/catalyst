#!/usr/bin/env node

/**
 * Catalyst Hardware Detector
 * Detects RAM, CPU, GPU, storage, OS, and existing local models.
 * Outputs JSON to stdout for consumption by SKILL.md.
 * Human-readable report to stderr.
 */

const { exec } = require('child_process');
const util = require('util');
const os = require('os');
const fs = require('fs');
const path = require('path');

const execAsync = util.promisify(exec);

async function safeExec(cmd, opts = {}) {
  try {
    const { stdout } = await execAsync(cmd, { timeout: 10000, ...opts });
    return stdout.trim();
  } catch {
    return '';
  }
}

async function detectRAM() {
  const totalBytes = os.totalmem();
  const freeBytes = os.freemem();
  return {
    total_gb: Math.round(totalBytes / (1024 ** 3)),
    free_gb: Math.round(freeBytes / (1024 ** 3))
  };
}

function detectCPU() {
  const cpus = os.cpus();
  return {
    cores: cpus.length,
    model: cpus[0]?.model?.trim() || 'Unknown'
  };
}

async function detectGPU() {
  const result = { present: false, model: '', vram_gb: 0 };

  if (process.platform === 'linux') {
    const lspci = await safeExec('lspci 2>/dev/null | grep -iE "vga|3d|display"');
    if (lspci) {
      result.present = true;
      const match = lspci.match(/:\s+(.+)$/m);
      result.model = match ? match[1].trim() : 'Unknown GPU';
    }
    const nvidiaMem = await safeExec('nvidia-smi --query-gpu=memory.total --format=csv,noheader,nounits 2>/dev/null');
    if (nvidiaMem) {
      result.vram_gb = Math.round(parseInt(nvidiaMem, 10) / 1024);
    }
  } else if (process.platform === 'darwin') {
    const spDisplay = await safeExec('system_profiler SPDisplaysDataType 2>/dev/null | grep "Chipset Model"');
    if (spDisplay) {
      result.present = true;
      const match = spDisplay.match(/:\s+(.+)$/m);
      result.model = match ? match[1].trim() : 'Apple GPU';
    } else {
      result.present = true;
      result.model = 'Apple GPU (integrated)';
    }
  }

  return result;
}

async function detectStorage() {
  const homeDf = await safeExec('df -BG /home 2>/dev/null || df -BG / 2>/dev/null');
  const lines = homeDf.split('\n');
  if (lines.length > 1) {
    const parts = lines[1].split(/\s+/);
    const avail = parts[3];
    if (avail) {
      const gb = parseInt(avail.replace('G', ''), 10);
      if (!isNaN(gb)) return { available_gb: gb };
    }
  }
  return { available_gb: 0 };
}

function detectOS() {
  return {
    platform: process.platform,
    arch: process.arch,
    release: os.release(),
    is_wsl: os.release().toLowerCase().includes('wsl') || os.release().toLowerCase().includes('microsoft')
  };
}

async function checkExistingModels() {
  const models = [];
  const ollamaList = await safeExec('ollama list 2>/dev/null');
  if (ollamaList) {
    const lines = ollamaList.split('\n').slice(1);
    for (const line of lines) {
      const name = line.split(/\s+/)[0];
      if (name) models.push(name);
    }
  }
  return models;
}

function recommendModel(ram, cpu, gpu, osInfo) {
  let model = null;
  let tasks = [];
  let savings = '0%';
  let setup_minutes = 0;

  if (osInfo.platform === 'darwin' && cpu.cores >= 8 && ram.total_gb >= 16) {
    model = 'qwen2.5:7b';
    tasks = ['news-aggregation', 'price-monitoring', 'memory-indexing', 'draft-generation'];
    savings = '60-70%';
    setup_minutes = 5;
  } else if (gpu.present && gpu.vram_gb >= 8) {
    model = 'qwen2.5:7b';
    tasks = ['news-aggregation', 'price-monitoring', 'memory-indexing', 'draft-generation', 'real-time-analysis'];
    savings = '60-70%';
    setup_minutes = 8;
  } else if (ram.total_gb >= 48) {
    model = 'qwen2.5:14b';
    tasks = ['news-aggregation', 'price-monitoring', 'memory-indexing', 'draft-generation', 'data-processing', 'report-generation'];
    savings = '70-80%';
    setup_minutes = 8;
  } else if (ram.total_gb >= 32) {
    model = 'qwen2.5:7b';
    tasks = ['news-aggregation', 'price-monitoring', 'memory-indexing', 'draft-generation'];
    savings = '60-70%';
    setup_minutes = 5;
  } else if (ram.total_gb >= 16) {
    model = 'qwen2.5:3b';
    tasks = ['news-aggregation', 'price-monitoring', 'basic-drafting'];
    savings = '40-50%';
    setup_minutes = 3;
  }

  return {
    model: model,
    can_run_local: model !== null,
    local_tasks: tasks,
    estimated_savings: savings,
    setup_minutes: setup_minutes
  };
}

async function main() {
  const ram = await detectRAM();
  const cpu = detectCPU();
  const gpu = await detectGPU();
  const storage = await detectStorage();
  const osInfo = detectOS();
  const existingModels = await checkExistingModels();
  const recommendation = recommendModel(ram, cpu, gpu, osInfo);

  const report = {
    ram,
    cpu,
    gpu,
    storage,
    os: osInfo,
    existing_models: existingModels,
    recommendation
  };

  // JSON to stdout (for programmatic use)
  console.log(JSON.stringify(report, null, 2));

  // Human-readable to stderr (for display)
  const r = recommendation;
  process.stderr.write('\n--- Hardware Detection Report ---\n');
  process.stderr.write(`RAM:     ${ram.total_gb} GB (${ram.free_gb} GB free)\n`);
  process.stderr.write(`CPU:     ${cpu.cores} cores (${cpu.model})\n`);
  process.stderr.write(`GPU:     ${gpu.present ? `Yes (${gpu.model})` : 'No dedicated GPU'}`);
  if (gpu.vram_gb > 0) process.stderr.write(` -- ${gpu.vram_gb} GB VRAM`);
  process.stderr.write('\n');
  process.stderr.write(`Storage: ${storage.available_gb} GB available\n`);
  process.stderr.write(`OS:      ${osInfo.platform} ${osInfo.arch}${osInfo.is_wsl ? ' (WSL)' : ''}\n`);
  if (existingModels.length > 0) {
    process.stderr.write(`Models:  ${existingModels.join(', ')}\n`);
  }
  process.stderr.write('\n');
  if (r.can_run_local) {
    process.stderr.write(`Recommendation: ${r.model}\n`);
    process.stderr.write(`Setup time:     ~${r.setup_minutes} minutes\n`);
    process.stderr.write(`API savings:    ${r.estimated_savings}\n`);
    process.stderr.write(`Local tasks:    ${r.local_tasks.join(', ')}\n`);
  } else {
    process.stderr.write('Recommendation: Cloud-only (insufficient RAM for local model)\n');
  }
  process.stderr.write('--------------------------------\n\n');
}

main().catch(err => {
  // Fallback: output minimal JSON even on error
  const fallback = {
    ram: { total_gb: Math.round(os.totalmem() / (1024 ** 3)), free_gb: 0 },
    cpu: { cores: os.cpus().length, model: 'Unknown' },
    gpu: { present: false, model: '', vram_gb: 0 },
    storage: { available_gb: 0 },
    os: { platform: process.platform, arch: process.arch, release: os.release(), is_wsl: false },
    existing_models: [],
    recommendation: { model: null, can_run_local: false, local_tasks: [], estimated_savings: '0%', setup_minutes: 0 },
    error: err.message
  };
  console.log(JSON.stringify(fallback, null, 2));
  process.exit(1);
});
