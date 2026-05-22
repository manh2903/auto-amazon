/**
 * core/humanMouse.js
 * Di chuột theo đường cong Bezier bậc 3 - mô phỏng chuyển động tay người thật
 *
 * Tính năng:
 * 1. Đường cong Bezier với control points ngẫu nhiên
 * 2. Jitter (run tay nhẹ) + micro-pause giữa đường
 * 3. Easing tự nhiên (chậm đầu → nhanh giữa → chậm cuối)
 * 4. Overshoot (vượt điểm rồi kéo về)
 * 5. Idle fidget (di chuột lung tung khi chờ)
 */

import config from '../config.js';
import { randomBetween, randomBool } from '../utils/random.js';
import { sleep } from '../utils/sleep.js';
import { logger } from '../utils/logger.js';

/**
 * Tính điểm trên đường cong Bezier bậc 3
 */
function cubicBezier(t, p0, p1, p2, p3) {
  const u = 1 - t;
  return {
    x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
    y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y,
  };
}

/**
 * Ease function - tốc độ chậm đầu, nhanh giữa, chậm cuối
 */
function easeInOut(t) {
  return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
}

/**
 * Sinh control points ngẫu nhiên để chuột không đi đường thẳng
 */
function generateControlPoints(start, end) {
  const cfg = config.mouse;
  const offset = randomBetween(cfg.bezierOffset.min, cfg.bezierOffset.max);
  const sign1 = Math.random() > 0.5 ? 1 : -1;
  const sign2 = Math.random() > 0.5 ? 1 : -1;

  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const dist = Math.sqrt(dx * dx + dy * dy + 0.001);

  // Perpendicular direction để tạo độ cong
  const perpX = -dy / dist;
  const perpY = dx / dist;

  // Giảm offset cho khoảng cách ngắn
  const scaledOffset = Math.min(offset, dist * 0.5);

  return {
    cp1: {
      x: start.x + dx * 0.25 + perpX * scaledOffset * sign1 + randomBetween(-20, 20),
      y: start.y + dy * 0.25 + perpY * scaledOffset * sign1 + randomBetween(-20, 20),
    },
    cp2: {
      x: start.x + dx * 0.75 + perpX * scaledOffset * sign2 + randomBetween(-20, 20),
      y: start.y + dy * 0.75 + perpY * scaledOffset * sign2 + randomBetween(-20, 20),
    },
  };
}

/**
 * Di chuột từ vị trí hiện tại đến (targetX, targetY) theo đường Bezier
 * @param {import('playwright').Page} page
 * @param {number} targetX
 * @param {number} targetY
 */
export async function humanMouseMove(page, targetX, targetY) {
  const cfg = config.mouse;

  // Lấy vị trí chuột hiện tại từ browser
  let currentPos;
  try {
    currentPos = await page.evaluate(() => ({
      x: window._mouseX ?? Math.random() * window.innerWidth * 0.5 + 100,
      y: window._mouseY ?? Math.random() * window.innerHeight * 0.3 + 100,
    }));
  } catch (e) {
    currentPos = { x: 400, y: 300 };
  }

  const start = { x: currentPos.x, y: currentPos.y };
  const end = { x: targetX, y: targetY };

  logger.debug(`🖱️  Mouse: (${Math.round(start.x)},${Math.round(start.y)}) → (${Math.round(end.x)},${Math.round(end.y)})`);

  // Tính số bước dựa trên khoảng cách
  const distance = Math.sqrt((end.x - start.x) ** 2 + (end.y - start.y) ** 2);
  const baseSteps = Math.floor(randomBetween(cfg.steps.min, cfg.steps.max));
  const steps = Math.max(10, Math.floor(baseSteps * Math.min(distance / 500, 1.5)));

  const { cp1, cp2 } = generateControlPoints(start, end);

  // Di chuyển theo đường cong
  for (let i = 0; i <= steps; i++) {
    const rawT = i / steps;
    const t = easeInOut(rawT);
    const point = cubicBezier(t, start, cp1, cp2, end);

    // Jitter - rung tay nhẹ (giảm dần về cuối)
    const jitterScale = 1 - rawT * 0.7; // giảm jitter khi gần đích
    const jitter = randomBetween(cfg.jitter.min, cfg.jitter.max) * jitterScale;
    const jx = (Math.random() - 0.5) * jitter * 2;
    const jy = (Math.random() - 0.5) * jitter * 2;

    await page.mouse.move(point.x + jx, point.y + jy);

    // Delay không đều - giữa đường đi nhanh hơn đầu/cuối
    const speedFactor = 1 - Math.abs(rawT - 0.5) * 0.6;
    const delay = randomBetween(cfg.stepDelay.min, cfg.stepDelay.max) / speedFactor;
    await sleep(delay);

    // Micro-pause giữa đường (tay người dừng nhẹ)
    if (randomBool(cfg.microPauseChance)) {
      const pauseMs = randomBetween(cfg.microPauseDuration.min, cfg.microPauseDuration.max);
      await sleep(pauseMs);
    }
  }

  // Overshoot: đôi khi đi quá rồi kéo về
  if (randomBool(cfg.overshootChance)) {
    const overshoot = randomBetween(cfg.overshootAmount.min, cfg.overshootAmount.max);
    const angle = Math.atan2(end.y - start.y, end.x - start.x);
    await page.mouse.move(
      end.x + Math.cos(angle) * overshoot,
      end.y + Math.sin(angle) * overshoot
    );
    await sleep(randomBetween(50, 150));
    // Kéo về đúng vị trí
    await page.mouse.move(end.x, end.y);
  }

  // Lưu vị trí chuột vào browser state
  try {
    await page.evaluate(
      ({ x, y }) => { window._mouseX = x; window._mouseY = y; },
      { x: end.x, y: end.y }
    );
  } catch (e) {}
}

/**
 * Idle fidget - di chuột lung tung nhẹ khi đang chờ (simulate người thật)
 * @param {import('playwright').Page} page
 */
export async function idleFidget(page) {
  const cfg = config.mouse;
  if (!randomBool(cfg.idleFidgetChance)) return;

  try {
    const currentPos = await page.evaluate(() => ({
      x: window._mouseX ?? 400,
      y: window._mouseY ?? 300,
    }));

    const fidgetSteps = Math.floor(randomBetween(cfg.idleFidgetSteps.min, cfg.idleFidgetSteps.max));
    logger.debug(`🖱️  Idle fidget (${fidgetSteps} micro-moves)`);

    for (let i = 0; i < fidgetSteps; i++) {
      const radius = randomBetween(cfg.idleFidgetRadius.min, cfg.idleFidgetRadius.max);
      const angle = Math.random() * Math.PI * 2;
      const fx = currentPos.x + Math.cos(angle) * radius;
      const fy = currentPos.y + Math.sin(angle) * radius;
      await page.mouse.move(fx, fy);
      await sleep(randomBetween(30, 120));
    }
  } catch (e) {}
}

/**
 * Di chuột đến element và click (human-like)
 * @param {import('playwright').Page} page
 * @param {import('playwright').Locator} locator
 */
export async function humanClick(page, locator) {
  let box;
  try {
    box = await locator.boundingBox({ timeout: 5000 });
  } catch (e) {
    box = null;
  }

  if (!box) {
    logger.warn('⚠️  Element không có boundingBox, dùng click thường');
    try {
      await locator.click({ timeout: 5000 });
    } catch (e) {
      logger.debug(`Click fallback failed: ${e.message}`);
    }
    return;
  }

  // Click vào vùng ngẫu nhiên trong element (không phải chính giữa cứng nhắc)
  const targetX = box.x + randomBetween(box.width * 0.2, box.width * 0.8);
  const targetY = box.y + randomBetween(box.height * 0.2, box.height * 0.8);

  await sleep(randomBetween(config.timing.beforeClick.min, config.timing.beforeClick.max));
  await humanMouseMove(page, targetX, targetY);
  await sleep(randomBetween(50, 200)); // dừng nhẹ trước khi nhấn
  await page.mouse.click(targetX, targetY);
  await sleep(randomBetween(config.timing.afterClick.min, config.timing.afterClick.max));

  logger.debug(`✅ Clicked at (${Math.round(targetX)}, ${Math.round(targetY)})`);
}

/**
 * Di chuột hover qua element (không click)
 * @param {import('playwright').Page} page
 * @param {import('playwright').Locator} locator
 */
export async function humanHover(page, locator) {
  let box;
  try {
    box = await locator.boundingBox({ timeout: 5000 });
  } catch (e) {
    box = null;
  }
  if (!box) return;

  const targetX = box.x + randomBetween(box.width * 0.2, box.width * 0.8);
  const targetY = box.y + randomBetween(box.height * 0.2, box.height * 0.8);

  await humanMouseMove(page, targetX, targetY);
  await sleep(randomBetween(config.timing.hover.min, config.timing.hover.max));
}