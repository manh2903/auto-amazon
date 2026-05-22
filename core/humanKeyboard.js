/**
 * core/humanKeyboard.js
 * Gõ phím mô phỏng người thật:
 * - Tốc độ gõ không đều giữa các ký tự
 * - Đôi khi gõ nhầm rồi xóa sửa (typo simulation)
 * - Đôi khi dừng lại suy nghĩ giữa chừng
 * - Double key (gõ 2 lần liên tiếp do ngón tay nảy)
 * - Burst typing (gõ nhanh vài chữ rồi chậm lại)
 */

import config from '../config.js';
import { sleep } from '../utils/sleep.js';
import { randomBetween, randomBool } from '../utils/random.js';
import { logger } from '../utils/logger.js';

// Bảng phím lân cận cho typo - ký tự gần nhau trên bàn phím QWERTY
const NEARBY_KEYS = {
  a: 'sqwz', b: 'vghn', c: 'xdfv', d: 'sfce', e: 'rdws',
  f: 'dgcv', g: 'fhtb', h: 'gjyn', i: 'ujko', j: 'hkun',
  k: 'jlim', l: 'kop', m: 'njk', n: 'bhjm', o: 'iplk',
  p: 'ol', q: 'wa', r: 'etdf', s: 'adwxz', t: 'rfgy',
  u: 'yhji', v: 'cfgb', w: 'qase', x: 'zsdc', y: 'tghu',
  z: 'xsa', ' ': ' ',
};

/**
 * Lấy ký tự typo gần kề trên bàn phím
 * @param {string} char
 * @returns {string}
 */
function getNearbyTypo(char) {
  const lower = char.toLowerCase();
  const nearby = NEARBY_KEYS[lower];
  if (!nearby || nearby.length === 0) return char;
  const typoChar = nearby[Math.floor(Math.random() * nearby.length)];
  return char === char.toUpperCase() ? typoChar.toUpperCase() : typoChar;
}

/**
 * Gõ một chuỗi ký tự kiểu người thật
 * @param {import('playwright').Page} page
 * @param {string} text - Chuỗi cần gõ
 */
export async function humanType(page, text) {
  const cfg = config.keyboard;

  logger.debug(`⌨️  Typing: "${text}"`);

  let burstCounter = 0; // đếm burst typing
  const burstThreshold = Math.floor(randomBetween(3, 7)); // sau bao nhiêu ký tự thì chậm lại

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    burstCounter++;

    // 1. Typo: đôi khi gõ nhầm rồi xóa sửa
    if (randomBool(cfg.typoChance) && char !== ' ') {
      const typoChar = getNearbyTypo(char);
      logger.debug(`  ❌ Typo: '${typoChar}' → fix → '${char}'`);

      // Gõ ký tự sai
      await page.keyboard.press(typoChar);
      await sleep(randomBetween(cfg.typoDelay.notice.min, cfg.typoDelay.notice.max)); // nhận ra lỗi

      // Xóa ký tự sai
      await page.keyboard.press('Backspace');
      await sleep(randomBetween(cfg.typoDelay.fix.min, cfg.typoDelay.fix.max)); // sửa lại

      // Gõ ký tự đúng
      await page.keyboard.press(char);
    }
    // 2. Double key: đôi khi gõ 2 lần liên tiếp do ngón tay nảy
    else if (randomBool(cfg.doubleKeyChance) && char !== ' ') {
      logger.debug(`  🔁 Double key: '${char}${char}' → fix`);

      await page.keyboard.press(char);
      await sleep(randomBetween(20, 60)); // rất nhanh
      await page.keyboard.press(char);
      await sleep(randomBetween(cfg.typoDelay.notice.min, cfg.typoDelay.notice.max));

      // Xóa ký tự thừa
      await page.keyboard.press('Backspace');
      await sleep(randomBetween(40, 100));
    }
    // 3. Gõ bình thường
    else {
      await page.keyboard.press(char);
    }

    // 4. Delay giữa các ký tự - tốc độ không đều
    let delay;
    if (char === ' ') {
      // Dừng lâu hơn giữa các từ
      delay = randomBetween(cfg.wordDelay.min, cfg.wordDelay.max);
    } else if (burstCounter > burstThreshold) {
      // Chậm lại sau một burst
      delay = randomBetween(cfg.charDelay.max * 0.8, cfg.charDelay.max * 1.5);
      burstCounter = 0; // reset
    } else {
      delay = randomBetween(cfg.charDelay.min, cfg.charDelay.max);
    }
    await sleep(delay);

    // 5. Đôi khi dừng suy nghĩ giữa chừng
    if (randomBool(cfg.thinkPauseChance)) {
      const thinkMs = randomBetween(cfg.thinkPauseDuration.min, cfg.thinkPauseDuration.max);
      logger.debug(`  💭 Thinking pause: ${Math.round(thinkMs)}ms`);
      await sleep(thinkMs);
    }
  }

  logger.debug(`  ✅ Finished typing "${text}"`);
}

/**
 * Xóa nội dung input hiện tại kiểu người thật (select all + delete)
 * @param {import('playwright').Page} page
 */
export async function humanClearInput(page) {
  // Ctrl+A rồi Delete
  await page.keyboard.down('Control');
  await sleep(randomBetween(30, 80));
  await page.keyboard.press('a');
  await page.keyboard.up('Control');
  await sleep(randomBetween(100, 300));
  await page.keyboard.press('Backspace');
  await sleep(randomBetween(100, 200));
}