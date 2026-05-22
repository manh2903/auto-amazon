/**
 * actions/navigate.js
 * Điều hướng URL với:
 * - URL safety check (chặn FORBIDDEN_URLS)
 * - Retry logic khi navigation fail
 * - Timing tự nhiên sau khi load
 * - Popup/cookie dismiss tự động
 */

import config from '../config.js';
import { sleep } from '../utils/sleep.js';
import { randomBetween } from '../utils/random.js';
import { logger } from '../utils/logger.js';

/**
 * Kiểm tra URL có bị cấm không
 * @param {string} url
 * @returns {boolean}
 */
export function isForbiddenUrl(url) {
  if (!url) return false;
  const forbidden = config.amazon.selectors.FORBIDDEN_URLS;
  return forbidden.some(pattern => url.includes(pattern));
}

/**
 * Tự động dismiss popup/cookie consent nếu có
 * @param {import('playwright').Page} page
 */
export async function dismissPopups(page) {
  const selectors = [
    config.amazon.selectors.cookieAccept,
    config.amazon.selectors.dismissPopup,
  ];

  for (const sel of selectors) {
    try {
      const el = page.locator(sel).first();
      if (await el.isVisible({ timeout: 500 })) {
        await el.click({ timeout: 2000 });
        logger.debug(`  🍪 Dismissed popup: ${sel}`);
        await sleep(randomBetween(300, 800));
      }
    } catch (e) { /* no popup */ }
  }
}

/**
 * Kiểm tra trang có phải CAPTCHA không
 * @param {import('playwright').Page} page
 * @returns {boolean}
 */
export async function isCaptchaPage(page) {
  try {
    const captcha = page.locator(config.amazon.selectors.captchaForm);
    return (await captcha.count()) > 0;
  } catch (e) {
    return false;
  }
}

/**
 * Điều hướng đến URL và đợi trang load (có retry)
 * @param {import('playwright').Page} page
 * @param {string} url
 */
export async function navigateTo(page, url) {
  // Safety check
  if (isForbiddenUrl(url)) {
    logger.warn(`🛡️ BLOCKED forbidden URL: ${url}`);
    return;
  }

  const maxRetries = config.browser.navigationRetries;

  for (let attempt = 1; attempt <= maxRetries + 1; attempt++) {
    try {
      logger.info(`🔗 Navigating to: ${url}${attempt > 1 ? ` (retry ${attempt - 1})` : ''}`);
      await page.goto(url, {
        waitUntil: 'domcontentloaded',
        timeout: config.browser.navigationTimeout,
      });

      // Đợi thêm để trang render xong
      const waitMs = randomBetween(
        config.timing.afterPageLoad.min,
        config.timing.afterPageLoad.max
      );
      logger.debug(`  ⏳ Waiting ${Math.round(waitMs)}ms after page load`);
      await sleep(waitMs);

      // Dismiss popups nếu có
      await dismissPopups(page);

      // Check CAPTCHA
      if (await isCaptchaPage(page)) {
        logger.warn(`🤖 CAPTCHA detected! Waiting 30s then retrying...`);
        await sleep(30000);
        continue;
      }

      logger.info(`  ✅ Page loaded: ${await page.title()}`);
      return; // success
    } catch (err) {
      logger.warn(`⚠️ Navigation attempt ${attempt} failed: ${err.message}`);
      if (attempt > maxRetries) throw err;
      await sleep(randomBetween(2000, 5000));
    }
  }
}

/**
 * Quay lại trang trước (có safety check)
 * @param {import('playwright').Page} page
 */
export async function goBack(page) {
  logger.info(`◀️  Going back`);
  try {
    await page.goBack({ waitUntil: 'domcontentloaded', timeout: 20000 });
    await sleep(randomBetween(1000, 2500));

    // Check nếu quay lại trang forbidden → go home
    if (isForbiddenUrl(page.url())) {
      logger.warn(`🛡️ Went back to forbidden URL, redirecting home`);
      await goToAmazon(page);
    }

    await dismissPopups(page);
  } catch (err) {
    logger.warn(`⚠️ goBack failed: ${err.message}, going home instead`);
    await goToAmazon(page);
  }
}

/**
 * Mở Amazon homepage
 * @param {import('playwright').Page} page
 */
export async function goToAmazon(page) {
  await navigateTo(page, config.amazon.baseUrl);
}