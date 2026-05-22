/**
 * core/humanScroll.js
 * Cuộn trang mô phỏng người thật:
 * - Cuộn theo từng đợt có gia tốc/giảm tốc
 * - Đôi khi cuộn ngược lên (đọc lại)
 * - Đôi khi dừng đọc giữa chừng
 * - Cuộn mượt bằng smooth scroll
 */

import config from '../config.js';
import { sleep } from '../utils/sleep.js';
import { randomBetween, randomBool, randomInt } from '../utils/random.js';
import { logger } from '../utils/logger.js';

/**
 * Cuộn một lượng cố định theo kiểu easing (mượt, tự nhiên)
 * @param {import('playwright').Page} page
 * @param {number} totalPx - Số pixel muốn cuộn (dương = xuống, âm = lên)
 */
async function smoothScroll(page, totalPx) {
  const cfg = config.scroll;
  const direction = totalPx >= 0 ? 1 : -1;
  const absPx = Math.abs(totalPx);

  // Chia nhỏ thành nhiều chunk có kích thước thay đổi (gia tốc rồi giảm tốc)
  const chunks = randomInt(cfg.chunks.min, cfg.chunks.max);
  let scrolled = 0;

  for (let i = 0; i < chunks; i++) {
    // Hàm easing: chunk đầu và cuối nhỏ, chunk giữa lớn
    const progress = i / (chunks - 1 || 1);
    const easingFactor = Math.sin(progress * Math.PI) * 0.7 + 0.3;
    const chunkBase = (absPx / chunks) * easingFactor * randomBetween(0.6, 1.4);
    const chunkPx = Math.min(chunkBase, absPx - scrolled);

    if (chunkPx <= 0) break;

    await page.mouse.wheel(0, direction * chunkPx);
    scrolled += chunkPx;

    // Delay giữa các chunk - ngắn giữa đường, dài đầu/cuối
    const delayBase = i === 0 || i === chunks - 1
      ? randomBetween(cfg.chunkDelay.slow.min, cfg.chunkDelay.slow.max)
      : randomBetween(cfg.chunkDelay.fast.min, cfg.chunkDelay.fast.max);
    await sleep(delayBase);
  }
}

/**
 * Cuộn xuống một đoạn tự nhiên
 * @param {import('playwright').Page} page
 * @param {number} [px] - Số pixel muốn cuộn xuống (random nếu không truyền)
 */
export async function humanScrollDown(page, px) {
  const scrollPx = px ?? randomBetween(config.scroll.step.min, config.scroll.step.max);
  logger.debug(`📜 Scroll down ${Math.round(scrollPx)}px`);
  await smoothScroll(page, scrollPx);
  await sleep(randomBetween(200, 500));
}

/**
 * Cuộn lên một đoạn tự nhiên
 * @param {import('playwright').Page} page
 * @param {number} [px]
 */
export async function humanScrollUp(page, px) {
  const scrollPx = px ?? randomBetween(config.scroll.step.min * 0.5, config.scroll.step.max * 0.7);
  logger.debug(`📜 Scroll up ${Math.round(scrollPx)}px`);
  await smoothScroll(page, -scrollPx);
  await sleep(randomBetween(200, 500));
}

/**
 * Cuộn về đầu trang kiểu người thật
 * @param {import('playwright').Page} page
 */
export async function scrollToTop(page) {
  logger.debug(`⬆️  Scrolling to top`);
  const cfg = config.scroll;

  // Scroll nhanh lên nhiều đợt
  const steps = randomInt(3, 6);
  for (let i = 0; i < steps; i++) {
    const px = randomBetween(300, 700);
    await page.mouse.wheel(0, -px);
    await sleep(randomBetween(cfg.chunkDelay.fast.min, cfg.chunkDelay.fast.max));
  }

  // Đảm bảo về đầu
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
  await sleep(randomBetween(500, 1000));
}

/**
 * Cuộn qua toàn bộ trang theo từng section, mô phỏng người đọc bài thật sự
 * @param {import('playwright').Page} page
 * @param {object} [options]
 * @param {number} [options.maxPercent=0.75] - Cuộn tối đa đến bao nhiêu % trang
 * @param {number} [options.sections=3] - Số section muốn cuộn qua
 */
export async function humanScrollPage(page, { maxPercent = 0.75, sections = 3 } = {}) {
  const cfg = config.scroll;

  // Lấy chiều cao trang
  let pageHeight = 3000;
  try {
    pageHeight = await page.evaluate(() => document.body.scrollHeight || document.documentElement.scrollHeight);
  } catch (e) {}

  const targetScrollY = pageHeight * Math.min(maxPercent, 0.95);
  const sectionHeight = targetScrollY / sections;

  logger.debug(`📜 Scrolling page: ${sections} sections → ${Math.round(maxPercent * 100)}% of ${Math.round(pageHeight)}px`);

  for (let s = 0; s < sections; s++) {
    // Cuộn section
    const scrollAmount = sectionHeight * randomBetween(0.7, 1.2);
    await smoothScroll(page, scrollAmount);

    // Dừng đọc sau mỗi section
    const readTime = randomBetween(cfg.readPause.min, cfg.readPause.max);
    logger.debug(`  📖 Reading section ${s + 1}/${sections} for ${Math.round(readTime)}ms`);
    await sleep(readTime);

    // Đôi khi cuộn ngược lên một chút (đọc lại)
    if (randomBool(cfg.reverseScrollChance)) {
      const backPx = randomBetween(cfg.reverseScrollAmount.min, cfg.reverseScrollAmount.max);
      logger.debug(`  ↩️  Scroll back ${Math.round(backPx)}px to re-read`);
      await smoothScroll(page, -backPx);
      await sleep(randomBetween(800, 2000));
      await smoothScroll(page, backPx * 0.6); // scroll xuống lại (ít hơn)
    }

    // Đôi khi dừng lại lâu hơn (người dùng đang đọc kỹ)
    if (randomBool(cfg.longPauseChance)) {
      const longWait = randomBetween(cfg.longPauseDuration.min, cfg.longPauseDuration.max);
      logger.debug(`  💭 Long reading pause: ${Math.round(longWait)}ms`);
      await sleep(longWait);
    }
  }
}