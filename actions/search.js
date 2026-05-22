/**
 * actions/search.js
 * Tìm kiếm trên Amazon:
 * - Di chuột đến search box
 * - Click
 * - Clear nội dung cũ
 * - Gõ từ khóa kiểu người thật
 * - Submit và đợi kết quả
 */

import config from '../config.js';
import { humanClick, idleFidget } from '../core/humanMouse.js';
import { humanType, humanClearInput } from '../core/humanKeyboard.js';
import { dismissPopups, isCaptchaPage } from './navigate.js';
import { sleep } from '../utils/sleep.js';
import { randomBetween, randomPick } from '../utils/random.js';
import { logger } from '../utils/logger.js';

/**
 * Thực hiện tìm kiếm
 * @param {import('playwright').Page} page
 * @param {string} keyword - Từ khóa tìm kiếm
 */
export async function searchAmazon(page, keyword) {
  logger.info(`🔍 Searching: "${keyword}"`);

  try {
    // Dismiss popup phòng hờ che mất search bar
    await dismissPopups(page);

    // Tìm search box
    const searchBox = page.locator(config.amazon.selectors.searchBox);
    await searchBox.waitFor({ state: 'visible', timeout: 10000 });

    // Idle fidget nhẹ trước khi hành động
    await idleFidget(page);

    // Di chuột và click vào search box
    await humanClick(page, searchBox);
    await sleep(randomBetween(200, 500));

    // Xóa chữ cũ nếu có
    const currentVal = await searchBox.inputValue();
    if (currentVal) {
      logger.debug(`  🧹 Clearing old search: "${currentVal}"`);
      await humanClearInput(page);
    }

    // Gõ từ khóa
    await humanType(page, keyword);
    await sleep(randomBetween(300, 800));

    // Nhấn Enter hoặc click nút search
    const submitBtn = page.locator(config.amazon.selectors.searchSubmit);
    const useButton = Math.random() > 0.4; // 60% dùng button, 40% dùng Enter

    if (useButton) {
      await humanClick(page, submitBtn);
    } else {
      logger.debug(`  ⌨️  Using Enter key`);
      await page.keyboard.press('Enter');
    }

    // Đợi kết quả load
    await page.waitForLoadState('domcontentloaded', { timeout: 20000 });

    if (await isCaptchaPage(page)) {
      logger.warn(`🤖 CAPTCHA hit after search!`);
      throw new Error('CAPTCHA hit');
    }

    await sleep(randomBetween(config.timing.afterPageLoad.min, config.timing.afterPageLoad.max));
    logger.info(`  ✅ Search results loaded for: ${keyword}`);

  } catch (e) {
    logger.error(`❌ Search failed: ${e.message}`);
    throw e;
  }
}

/**
 * Tìm kiếm với từ khóa ngẫu nhiên từ config
 * @param {import('playwright').Page} page
 */
export async function searchRandom(page) {
  const keyword = randomPick(config.amazon.searchKeywords);
  await searchAmazon(page, keyword);
  return keyword;
}