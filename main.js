/**
 * main.js - Entry point for Amazon Autonomous Explorer Bot
 *
 * Usage:
 *   node main.js                              → Chạy tự trị treo trình duyệt vô hạn
 *   node main.js --headless                   → Chạy ẩn (không hiện browser)
 */

import 'dotenv/config';
import { program } from 'commander';
import { createBrowser, closeBrowser } from './core/browser.js';
import { runAutonomousExplorer } from './scenarios/autonomousExplorer.js';
import { logger } from './utils/logger.js';
import { sleep } from './utils/sleep.js';

// ─── CLI Arguments ────────────────────────────────────────────────────────────
program
  .name('auuto-amazon')
  .description('Amazon human-like autonomous browser automation')
  .option('--headless', 'Run in headless mode (no browser window)')
  .parse();

const opts = program.opts();

// Override headless từ CLI flag
if (opts.headless) process.env.HEADLESS = 'true';

// ─── Main ─────────────────────────────────────────────────────────────────────
async function main() {
  logger.info('');
  logger.info('╔══════════════════════════════════════════════════╗');
  logger.info('║       Amazon Human-Like Automation Bot           ║');
  logger.info('║       ⛔ Will NOT purchase anything ⛔           ║');
  logger.info('╚══════════════════════════════════════════════════╝');
  logger.info('');
  logger.info(`  Mode     : Autonomous Explorer (Continuous Hang)`);
  logger.info(`  Headless : ${process.env.HEADLESS === 'true' ? 'Yes' : 'No'}`);
  logger.info('');

  let browser = null;
  let page = null;
  let sessionCount = 0;

  // Handle graceful shutdown
  process.on('SIGINT', async () => {
    logger.info('\n🛑 Nhận tín hiệu dừng (SIGINT). Đang đóng trình duyệt an toàn...');
    if (browser) {
      try {
        await closeBrowser(browser);
        logger.info('✅ Đã đóng trình duyệt.');
      } catch (e) {
        logger.error(`❌ Lỗi khi đóng: ${e.message}`);
      }
    }
    process.exit(0);
  });

  while (true) {
    sessionCount++;
    try {
      if (sessionCount > 1) {
        logger.info(`\n🔄 [Tự Hồi Phục] Đang khởi động lại phiên làm việc mới (Phiên #${sessionCount})...`);
      }

      // 1. Khởi tạo browser
      ({ browser, page } = await createBrowser());

      // 2. Chạy bộ não tự trị vô tận
      await runAutonomousExplorer(page);

    } catch (err) {
      logger.error(`💥 Lỗi phiên làm việc của Bot: ${err.message}`);
      logger.info('🩹 [Tự Hồi Phục] Sẽ tự động dọn dẹp và mở trình duyệt mới sau 10 giây...');
      
      // Cleanup browser nếu bị crash nửa chừng
      try {
        if (browser) {
          await closeBrowser(browser);
        }
      } catch (cleanupErr) {
        logger.debug(`Ignored error during session cleanup: ${cleanupErr.message}`);
      }
      
      browser = null;
      page = null;
      
      await sleep(10000);
    }
  }
}

main();