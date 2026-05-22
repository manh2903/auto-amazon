/**
 * actions/browseCategory.js
 * Duyệt danh mục trên Amazon:
 * - Hover qua menu categories
 * - Click vào danh mục
 * - Scroll qua danh sách sản phẩm
 * - Filter ngẫu nhiên
 */

import config from '../config.js';
import { humanClick, humanHover, idleFidget } from '../core/humanMouse.js';
import { humanScrollPage, scrollToTop } from '../core/humanScroll.js';
import { dismissPopups } from './navigate.js';
import { sleep } from '../utils/sleep.js';
import { randomBetween, randomBool, randomInt, randomPick } from '../utils/random.js';
import { logger } from '../utils/logger.js';

/**
 * Hover qua navigation menu
 * @param {import('playwright').Page} page
 */
export async function hoverNavMenu(page) {
  await dismissPopups(page);
  
  // Hover qua hamburger menu "All"
  try {
    const allMenu = page.locator('#nav-hamburger-menu, #nav-link-shopall').first();
    if (await allMenu.count() > 0) {
      logger.debug(`  🍔 Hovering All menu`);
      await humanHover(page, allMenu);
      await sleep(randomBetween(500, 1500));
    }
  } catch (e) {}

  await idleFidget(page);
}

/**
 * Scroll qua trang listing products trong category
 * @param {import('playwright').Page} page
 */
export async function scrollCategoryPage(page) {
  logger.info(`📂 Scrolling category listing`);

  // Scroll qua danh sách sản phẩm
  await humanScrollPage(page, {
    maxPercent: randomBool(0.5) ? 0.6 : 0.85,
    sections: randomInt(2, 5),
  });

  // Hover qua vài sản phẩm - dùng fallback selectors
  const RESULT_SELECTORS = [
    '[data-component-type="s-search-result"]',
    '[data-asin]:not([data-asin=""])',
    '.s-result-item[data-asin]:not([data-asin=""])',
  ];

  let items = null;
  let count = 0;
  for (const sel of RESULT_SELECTORS) {
    const loc = page.locator(sel);
    count = await loc.count();
    if (count > 0) { items = loc; break; }
  }

  if (items && count > 0) {
    const hoverCount = Math.min(randomInt(2, 4), count);
    const indices = new Set();
    while (indices.size < hoverCount) indices.add(randomInt(0, count - 1));

    for (const idx of indices) {
      const item = items.nth(idx);
      try {
        await item.scrollIntoViewIfNeeded({ timeout: 3000 });
        if (await item.isVisible()) {
          await humanHover(page, item);
          await sleep(randomBetween(300, 900));
        }
      } catch (e) { /* ignore */ }
    }
  }
}

/**
 * Click vào một filter/refinement ngẫu nhiên
 * @param {import('playwright').Page} page
 */
export async function clickRandomFilter(page) {
  try {
    // Các bộ lọc thường có: brand, rating, price range
    const filterSelectors = [
      '[id^="p_72"] a',   // Customer reviews
      '[id^="p_36"] a',   // Price range
      '.a-checkbox-label', // Checkboxes
    ];

    for (const sel of filterSelectors) {
      const filters = await page.locator(sel).all();
      if (filters.length > 0 && randomBool(0.3)) {
        const filter = randomPick(filters);
        if (await filter.isVisible()) {
          logger.debug(`  🔧 Clicking filter`);
          
          await filter.scrollIntoViewIfNeeded({ timeout: 3000 });
          await sleep(randomBetween(500, 1000));
          
          await humanHover(page, filter);
          await sleep(randomBetween(300, 600));
          
          // Thỉnh thoảng click filter thật, thỉnh thoảng chỉ hover
          if (randomBool(0.5)) {
            await humanClick(page, filter);
            await page.waitForLoadState('domcontentloaded', { timeout: 20000 });
            await sleep(randomBetween(1500, 3000));
          }
          
          break;
        }
      }
    }
  } catch (e) {}
}

/**
 * Chuyển sang trang kết quả tiếp theo
 * @param {import('playwright').Page} page
 * @returns {boolean} Có trang tiếp theo không
 */
export async function goToNextPage(page) {
  try {
    // Scroll xuống cuối trang trước khi bấm Next
    await humanScrollPage(page, { maxPercent: 0.95, sections: 2 });
    
    const nextBtn = page.locator(config.amazon.selectors.nextPage).first();
  
    if (await nextBtn.count() === 0 || await nextBtn.isDisabled()) {
      logger.debug(`  📄 No next page`);
      return false;
    }
  
    logger.info(`  📄 Going to next page`);
    await humanClick(page, nextBtn);
    await page.waitForLoadState('domcontentloaded', { timeout: 20000 });
    
    // Dismiss popup and idle
    await dismissPopups(page);
    await idleFidget(page);
    await sleep(randomBetween(1500, 3500));
    
    return true;
  } catch (e) {
    logger.warn(`⚠️ Failed to go to next page: ${e.message}`);
    return false;
  }
}