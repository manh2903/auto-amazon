/**
 * actions/browseProduct.js
 * Xem trang chi tiết sản phẩm như người thật:
 * - Scroll qua ảnh, mô tả, review
 * - Hover qua các phần tử
 * - KHÔNG click Buy/Add to Cart
 */

import config from '../config.js';
import { humanClick, humanHover, idleFidget } from '../core/humanMouse.js';
import { humanScrollPage, humanScrollDown, scrollToTop } from '../core/humanScroll.js';
import { dismissPopups } from './navigate.js';
import { sleep } from '../utils/sleep.js';
import { randomBetween, randomBool, randomInt } from '../utils/random.js';
import { logger } from '../utils/logger.js';

/**
 * Kiểm tra element có phải là nút bị cấm không
 * @param {import('playwright').Locator} locator
 */
async function isForbidden(locator) {
  for (const selector of config.amazon.selectors.FORBIDDEN) {
    const matching = await locator.page().locator(selector).count();
    if (matching > 0) return true;
  }
  return false;
}

/**
 * Xem trang chi tiết sản phẩm
 * @param {import('playwright').Page} page
 */
export async function browseProductPage(page) {
  logger.info(`📦 Browsing product page: ${(await page.title()).substring(0, 50)}...`);

  // Dismiss popup che màn hình
  await dismissPopups(page);

  // 1. Đọc tiêu đề sản phẩm
  await sleep(randomBetween(1000, 3000));
  await idleFidget(page);

  // 2. Scroll xuống xem ảnh và thông tin
  const scrollSections = randomInt(2, 4);
  await humanScrollPage(page, { maxPercent: 0.7, sections: scrollSections });

  // 3. Hover qua ảnh sản phẩm
  try {
    const productImage = page.locator('#imgTagWrapperId img, #main-image').first();
    if (await productImage.count() > 0) {
      logger.debug(`  🖼️  Hovering product image`);
      await humanHover(page, productImage);
      await sleep(randomBetween(800, 2000));
    }
  } catch (e) { /* image không tìm thấy */ }

  // 4. Đôi khi xem thumbnail ảnh khác
  if (randomBool(0.4)) {
    try {
      const thumbList = await page.locator('.imageThumbnail, #altImages img').all();
      if (thumbList.length > 1) {
        const thumb = thumbList[randomInt(1, Math.min(thumbList.length - 1, 4))];
        logger.debug(`  🖼️  Clicking thumbnail`);
        await humanClick(page, thumb);
        await sleep(randomBetween(1000, 2500));
      }
    } catch (e) { /* thumbnails không tìm thấy */ }
  }

  // 5. Scroll xuống xem mô tả sản phẩm
  await humanScrollDown(page, randomBetween(400, 800));
  await sleep(randomBetween(config.timing.reading.min, config.timing.reading.max));

  // 6. Đôi khi xem phần "About this item"
  if (randomBool(0.6)) {
    try {
      const aboutSection = page.locator('#feature-bullets, #productDescription').first();
      if (await aboutSection.count() > 0) {
        await humanHover(page, aboutSection);
        const readTime = randomBetween(2000, 5000);
        logger.debug(`  📖 Reading description for ${Math.round(readTime)}ms`);
        await sleep(readTime);
      }
    } catch (e) {}
  }

  // 7. Scroll xuống xem reviews
  if (randomBool(0.7)) {
    await humanScrollDown(page, randomBetween(500, 1200));
    try {
      const reviewSection = page.locator('#reviewsMedleyFeature, #averageCustomerReviews').first();
      if (await reviewSection.count() > 0) {
        logger.debug(`  ⭐ Looking at reviews`);
        await humanHover(page, reviewSection);
        await sleep(randomBetween(2000, 5000));

        // Đọc 1-3 reviews cụ thể
        const reviews = await page.locator('[data-hook="review"]').all();
        const reviewCount = Math.min(reviews.length, randomInt(1, 3));
        for (let i = 0; i < reviewCount; i++) {
          await humanHover(page, reviews[i]);
          await sleep(randomBetween(1500, 4000));
        }
      }
    } catch (e) {}
  }

  // 8. ⛔ SAFETY CHECK: Không bao giờ click các nút mua hàng
  logger.debug(`  🛡️  Safety check: NOT clicking any purchase buttons`);
  
  // Đôi khi idle fidget lại trong lúc đọc
  await idleFidget(page);

  // 9. Đôi khi scroll lên đầu trang
  if (randomBool(0.3)) {
    logger.debug(`  ↑ Scrolling back to top`);
    await scrollToTop(page);
    await sleep(randomBetween(500, 1500));
  }

  logger.info(`  ✅ Done browsing product`);
}

/**
 * Click vào một sản phẩm từ trang kết quả tìm kiếm
 * @param {import('playwright').Page} page
 * @param {number} index - Index sản phẩm (0-based)
 * @returns {boolean} Có click thành công không
 */
export async function clickSearchResult(page, index = 0) {
  // Thử nhiều selector vì Amazon hay thay đổi HTML structure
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
    if (count > 0) {
      items = loc;
      logger.debug(`  📋 Found ${count} results with selector: ${sel}`);
      break;
    }
  }

  if (!items || count === 0) {
    logger.warn(`⚠️  No search results found with any known selector`);
    return false;
  }

  const targetIndex = Math.min(index, count - 1);
  const item = items.nth(targetIndex);

  // Scroll item vào viewport trước
  try {
    await item.scrollIntoViewIfNeeded({ timeout: 5000 });
    await sleep(randomBetween(300, 700));
  } catch (e) { /* ignore */ }

  // Hover qua item
  try {
    await humanHover(page, item);
    await sleep(randomBetween(400, 900));
  } catch (e) { /* ignore hover error */ }

  // Thử nhiều selector cho title link
  const TITLE_SELECTORS = [
    'h2 a.a-link-normal',
    'h2 a',
    'a.a-link-normal.s-underline-text',
    'a[href*="/dp/"]',
    '.a-size-medium.a-color-base.a-text-normal',
  ];

  for (const sel of TITLE_SELECTORS) {
    const titleLink = item.locator(sel).first();
    if (await titleLink.count() > 0) {
      const title = (await titleLink.textContent())?.trim() ?? 'Unknown';
      logger.info(`  🛍️  Clicking: "${title.substring(0, 60)}"`);

      // Fake click
      await humanClick(page, titleLink);
      
      try {
        await page.waitForLoadState('domcontentloaded', { timeout: 25000 });
        await dismissPopups(page);
        await sleep(randomBetween(1500, 3000));
        return true;
      } catch (navErr) {
        logger.warn(`⚠️ Error waiting for product page to load: ${navErr.message}`);
        return false;
      }
    }
  }

  logger.warn(`⚠️  Could not find clickable link in result #${targetIndex} (tried ${TITLE_SELECTORS.length} selectors)`);
  return false;
}