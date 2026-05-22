/**
 * utils/logger.js - Enhanced colored console logger with log rotation & session stats
 */

import chalk from 'chalk';
import config from '../config.js';
import fs from 'fs';
import path from 'path';

const LEVELS = { debug: 0, info: 1, warn: 2, error: 3 };

// ─── Session Statistics Tracker ──────────────────────────────────────────────
const sessionStats = {
  startTime: Date.now(),
  totalActions: 0,
  searches: 0,
  productsViewed: 0,
  pagesScrolled: 0,
  errorsRecovered: 0,
  sessionsRestarted: 0,
  pagesVisited: new Set(),
};

function timestamp() {
  return new Date().toLocaleTimeString('en-US', { hour12: false });
}

function datestamp() {
  return new Date().toISOString().split('T')[0];
}

function format(level, msg) {
  const ts = chalk.gray(`[${timestamp()}]`);
  switch (level) {
    case 'debug': return `${ts} ${chalk.cyan('DEBUG')} ${msg}`;
    case 'info':  return `${ts} ${chalk.green(' INFO')} ${msg}`;
    case 'warn':  return `${ts} ${chalk.yellow(' WARN')} ${msg}`;
    case 'error': return `${ts} ${chalk.red('ERROR')} ${msg}`;
  }
}

/**
 * Rotate log file nếu quá lớn
 */
function rotateLogIfNeeded() {
  if (!config.logging.logFile) return;
  try {
    const logFile = path.resolve(config.logging.logFile);
    if (fs.existsSync(logFile)) {
      const stats = fs.statSync(logFile);
      if (stats.size > (config.logging.maxLogFileSize || 10 * 1024 * 1024)) {
        const rotatedName = logFile.replace(/\.log$/, '') + `_${datestamp()}_${Date.now()}.log`;
        fs.renameSync(logFile, rotatedName);
      }
    }
  } catch (err) {
    // Silently ignore rotation errors
  }
}

function writeToFile(level, msg) {
  if (!config.logging.logFile) return;
  try {
    rotateLogIfNeeded();
    const logFile = path.resolve(config.logging.logFile);
    const dir = path.dirname(logFile);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const ts = `[${timestamp()}]`;
    let lvlStr = level.toUpperCase();
    if (lvlStr === 'INFO' || lvlStr === 'WARN') {
      lvlStr = ' ' + lvlStr;
    }
    const cleanMsg = typeof msg === 'string' ? msg.replace(/\u001b\[[0-9;]*m/g, '') : String(msg);
    const line = `${ts} ${lvlStr} ${cleanMsg}\n`;
    fs.appendFileSync(logFile, line, 'utf8');
  } catch (err) {
    console.error(`[logger] Failed to write to log file: ${err.message}`);
  }
}

/**
 * Format uptime thành chuỗi dễ đọc
 */
function formatUptime(ms) {
  const seconds = Math.floor(ms / 1000) % 60;
  const minutes = Math.floor(ms / 60000) % 60;
  const hours = Math.floor(ms / 3600000);
  if (hours > 0) return `${hours}h ${minutes}m ${seconds}s`;
  if (minutes > 0) return `${minutes}m ${seconds}s`;
  return `${seconds}s`;
}

export const logger = {
  debug(msg) {
    if (LEVELS[config.logging.level] <= LEVELS.debug) {
      console.log(format('debug', msg));
      writeToFile('debug', msg);
    }
  },
  info(msg) {
    if (LEVELS[config.logging.level] <= LEVELS.info) {
      console.log(format('info', msg));
      writeToFile('info', msg);
    }
  },
  warn(msg) {
    if (LEVELS[config.logging.level] <= LEVELS.warn) {
      console.warn(format('warn', msg));
      writeToFile('warn', msg);
    }
  },
  error(msg) {
    if (LEVELS[config.logging.level] <= LEVELS.error) {
      console.error(format('error', msg));
      writeToFile('error', msg);
    }
  },

  /**
   * Chụp ảnh màn hình khi có lỗi
   * @param {import('playwright').Page} page
   * @param {string} name
   */
  async screenshot(page, name) {
    if (!config.logging.screenshotOnError) return;
    try {
      if (page.isClosed()) return;
      const dir = config.logging.screenshotDir;
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      const file = path.join(dir, `${name}_${Date.now()}.png`);
      await page.screenshot({ path: file, fullPage: false, timeout: 5000 });
      logger.info(`📸 Screenshot saved: ${file}`);
    } catch (e) {
      logger.debug(`Failed to save screenshot: ${e.message}`);
    }
  },

  // ─── Session Stats ───────────────────────────────────────────────────────
  get stats() {
    return sessionStats;
  },

  trackAction(type) {
    sessionStats.totalActions++;
    if (type === 'search') sessionStats.searches++;
    else if (type === 'product') sessionStats.productsViewed++;
    else if (type === 'scroll') sessionStats.pagesScrolled++;
    else if (type === 'error') sessionStats.errorsRecovered++;
  },

  trackPage(url) {
    sessionStats.pagesVisited.add(url);
  },

  trackSessionRestart() {
    sessionStats.sessionsRestarted++;
  },

  resetStats() {
    sessionStats.startTime = Date.now();
    sessionStats.totalActions = 0;
    sessionStats.searches = 0;
    sessionStats.productsViewed = 0;
    sessionStats.pagesScrolled = 0;
    sessionStats.errorsRecovered = 0;
    sessionStats.sessionsRestarted = 0;
    sessionStats.pagesVisited.clear();
  },

  /**
   * Hiển thị thống kê phiên làm việc
   */
  printStats() {
    const uptime = formatUptime(Date.now() - sessionStats.startTime);
    const divider = '─'.repeat(45);
    logger.info(`\n${divider}`);
    logger.info(`📊 THỐNG KÊ PHIÊN LÀM VIỆC`);
    logger.info(`   ⏱️  Thời gian chạy  : ${uptime}`);
    logger.info(`   🎯 Tổng hành động   : ${sessionStats.totalActions}`);
    logger.info(`   🔍 Lượt tìm kiếm    : ${sessionStats.searches}`);
    logger.info(`   📦 Sản phẩm đã xem  : ${sessionStats.productsViewed}`);
    logger.info(`   📜 Trang đã cuộn     : ${sessionStats.pagesScrolled}`);
    logger.info(`   🌐 Trang đã ghé thăm: ${sessionStats.pagesVisited.size}`);
    logger.info(`   🩹 Lỗi đã phục hồi  : ${sessionStats.errorsRecovered}`);
    logger.info(`   🔄 Phiên đã restart  : ${sessionStats.sessionsRestarted}`);
    logger.info(`${divider}\n`);
  },
};

export default logger;