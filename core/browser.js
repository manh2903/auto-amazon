/**
 * core/browser.js
 * Khởi tạo Playwright browser với anti-detection nâng cao:
 * - User agent thật, viewport ngẫu nhiên
 * - Tắt webdriver flag, fake plugins/languages
 * - Canvas & WebGL fingerprint spoofing
 * - Chặn tracking/analytics
 * - Cookie consent auto-dismiss
 * - CAPTCHA detection
 */

import { chromium } from 'playwright';
import config from '../config.js';
import { logger } from '../utils/logger.js';
import { randomBetween } from '../utils/random.js';

function randomPick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

/**
 * Tạo browser instance với anti-detection nâng cao
 * @returns {{ browser, context, page }}
 */
export async function createBrowser() {
  const cfg = config.browser;
  const viewport = randomPick(cfg.viewports);
  const userAgent = randomPick(cfg.userAgents);

  logger.info(`🌐 Launching browser...`);
  logger.info(`   Viewport : ${viewport.width}x${viewport.height}`);
  logger.info(`   UA       : ${userAgent.substring(0, 60)}...`);

  const launchOptions = {
    headless: cfg.headless,
    slowMo: cfg.slowMo,
    args: [
      '--no-sandbox',
      '--disable-blink-features=AutomationControlled',
      '--disable-infobars',
      '--disable-dev-shm-usage',
      '--disable-background-timer-throttling',
      '--disable-backgrounding-occluded-windows',
      '--disable-renderer-backgrounding',
      `--window-size=${viewport.width},${viewport.height}`,
      '--lang=en-US',
    ],
  };

  if (cfg.proxy) {
    launchOptions.proxy = { server: cfg.proxy };
    logger.info(`   Proxy    : ${cfg.proxy}`);
  }

  const browser = await chromium.launch(launchOptions);

  // Timezone & locale ngẫu nhiên từ các vùng US phổ biến
  const timezones = [
    { id: 'America/New_York', geo: { longitude: -73.935242, latitude: 40.730610 } },
    { id: 'America/Chicago', geo: { longitude: -87.629799, latitude: 41.878114 } },
    { id: 'America/Los_Angeles', geo: { longitude: -118.243685, latitude: 34.052234 } },
    { id: 'America/Denver', geo: { longitude: -104.990251, latitude: 39.739236 } },
  ];
  const tz = randomPick(timezones);

  const contextOptions = {
    viewport,
    userAgent,
    locale: 'en-US',
    timezoneId: tz.id,
    geolocation: tz.geo,
    permissions: ['geolocation'],
    colorScheme: randomPick(['light', 'light', 'light', 'dark']), // 75% light
    deviceScaleFactor: randomPick([1, 1, 1, 1.25, 1.5, 2]),
    hasTouch: false,
    extraHTTPHeaders: {
      'Accept-Language': 'en-US,en;q=0.9',
      'Accept-Encoding': 'gzip, deflate, br',
      'sec-ch-ua': '"Chromium";v="125", "Google Chrome";v="125", "Not.A/Brand";v="24"',
      'sec-ch-ua-mobile': '?0',
      'sec-ch-ua-platform': '"Windows"',
    },
  };

  const context = await browser.newContext(contextOptions);

  // Inject anti-detection scripts
  await context.addInitScript(() => {
    // ── Xóa dấu hiệu webdriver ──
    Object.defineProperty(navigator, 'webdriver', { get: () => undefined });

    // ── Fake plugins như browser thật ──
    Object.defineProperty(navigator, 'plugins', {
      get: () => {
        const plugins = [
          { name: 'Chrome PDF Plugin', filename: 'internal-pdf-viewer', description: 'Portable Document Format' },
          { name: 'Chrome PDF Viewer', filename: 'mhjfbmdgcfjbbpaeojofohoefgiehjai', description: '' },
          { name: 'Native Client', filename: 'internal-nacl-plugin', description: '' },
        ];
        plugins.length = 3;
        return plugins;
      },
    });

    // ── Fake languages ──
    Object.defineProperty(navigator, 'languages', { get: () => ['en-US', 'en'] });
    Object.defineProperty(navigator, 'language', { get: () => 'en-US' });

    // ── Fake hardware concurrency (CPU cores) ──
    const cores = [4, 8, 12, 16];
    Object.defineProperty(navigator, 'hardwareConcurrency', {
      get: () => cores[Math.floor(Math.random() * cores.length)],
    });

    // ── Fake device memory ──
    Object.defineProperty(navigator, 'deviceMemory', { get: () => 8 });

    // ── Fake maxTouchPoints ──
    Object.defineProperty(navigator, 'maxTouchPoints', { get: () => 0 });

    // ── Fake connection info ──
    if (navigator.connection) {
      Object.defineProperty(navigator.connection, 'effectiveType', { get: () => '4g' });
    }

    // ── Lưu vị trí chuột & Hiển thị con trỏ ảo ──
    window._mouseX = Math.random() * 400 + 200;
    window._mouseY = Math.random() * 200 + 100;

    const initCursor = () => {
      if (document.getElementById('pw-virtual-cursor') || !document.body) return;
      const cursor = document.createElement('div');
      cursor.id = 'pw-virtual-cursor';
      // Tạo hình ảnh mũi tên chuột màu đỏ nổi bật
      cursor.innerHTML = '<svg width="28" height="28" viewBox="0 0 24 24" fill="red" stroke="white" stroke-width="1.5" xmlns="http://www.w3.org/2000/svg"><path d="M5.5 3.21V20.8c0 .45.54.67.85.35l4.86-4.86a.5.5 0 0 1 .35-.15h6.87c.45 0 .67-.54.35-.85L6.35 2.86a.5.5 0 0 0-.85.35z"/></svg>';
      cursor.style.position = 'fixed';
      cursor.style.top = '0';
      cursor.style.left = '0';
      cursor.style.zIndex = '2147483647';
      cursor.style.pointerEvents = 'none';
      cursor.style.transform = `translate(${window._mouseX}px, ${window._mouseY}px)`;
      document.body.appendChild(cursor);
    };

    document.addEventListener('DOMContentLoaded', initCursor);

    document.addEventListener('mousemove', (e) => {
      window._mouseX = e.clientX;
      window._mouseY = e.clientY;
      const cursor = document.getElementById('pw-virtual-cursor');
      if (cursor) {
        cursor.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
      } else {
        initCursor();
      }
    });

    // Hiệu ứng click chuột (thu nhỏ mũi tên khi nhấn)
    document.addEventListener('mousedown', () => {
      const cursor = document.getElementById('pw-virtual-cursor');
      if (cursor) cursor.style.transform = `translate(${window._mouseX}px, ${window._mouseY}px) scale(0.8)`;
    });
    
    document.addEventListener('mouseup', () => {
      const cursor = document.getElementById('pw-virtual-cursor');
      if (cursor) cursor.style.transform = `translate(${window._mouseX}px, ${window._mouseY}px) scale(1)`;
    });

    // ── Fake chrome runtime ──
    if (!window.chrome) {
      window.chrome = {};
    }
    if (!window.chrome.runtime) {
      window.chrome.runtime = {
        onConnect: { addListener: () => {} },
        onMessage: { addListener: () => {} },
        connect: () => {},
        sendMessage: () => {},
      };
    }

    // ── Fake Notification permission ──
    if (window.Notification) {
      Object.defineProperty(Notification, 'permission', { get: () => 'default' });
    }

    // ── Prevent iframe detection ──
    Object.defineProperty(window, 'top', { get: () => window });
    Object.defineProperty(window, 'parent', { get: () => window });

    // ── Canvas fingerprint noise ──
    const origToDataURL = HTMLCanvasElement.prototype.toDataURL;
    HTMLCanvasElement.prototype.toDataURL = function (type) {
      if (type === 'image/png' || type === undefined) {
        const ctx = this.getContext('2d');
        if (ctx) {
          const imageData = ctx.getImageData(0, 0, Math.min(this.width, 16), Math.min(this.height, 16));
          for (let i = 0; i < imageData.data.length; i += 4) {
            imageData.data[i] = imageData.data[i] ^ 1; // subtle noise
          }
          ctx.putImageData(imageData, 0, 0);
        }
      }
      return origToDataURL.apply(this, arguments);
    };

    // ── WebGL fingerprint noise ──
    const getParameterOrig = WebGLRenderingContext.prototype.getParameter;
    WebGLRenderingContext.prototype.getParameter = function (parameter) {
      // UNMASKED_VENDOR_WEBGL
      if (parameter === 37445) return 'Google Inc. (NVIDIA)';
      // UNMASKED_RENDERER_WEBGL
      if (parameter === 37446) return 'ANGLE (NVIDIA, NVIDIA GeForce GTX 1660 SUPER Direct3D11 vs_5_0 ps_5_0, D3D11)';
      return getParameterOrig.call(this, parameter);
    };

    // ── Permissions API ──
    const origQuery = window.navigator.permissions?.query;
    if (origQuery) {
      window.navigator.permissions.query = (parameters) => {
        if (parameters.name === 'notifications') {
          return Promise.resolve({ state: Notification.permission });
        }
        return origQuery.call(window.navigator.permissions, parameters);
      };
    }
  });

  const page = await context.newPage();

  // Chặn các request tracking/analytics để tăng tốc & giảm footprint
  await page.route('**/{google-analytics,googletagmanager,doubleclick,facebook,amazon-adsystem,adsystem,pixel,tracking,beacon}**', (route) => {
    route.abort();
  });

  // Chặn font nặng không cần thiết (optional performance boost)
  await page.route('**/*.{woff2,woff}', (route) => {
    if (Math.random() < 0.3) route.abort(); // chặn 30% fonts
    else route.continue();
  });

  logger.info(`   Timezone : ${tz.id}`);
  logger.info(`✅ Browser ready`);
  return { browser, context, page };
}

/**
 * Đóng browser an toàn
 * @param {import('playwright').Browser} browser
 */
export async function closeBrowser(browser) {
  try {
    if (browser && browser.isConnected()) {
      await browser.close();
      logger.info(`👋 Browser closed`);
    }
  } catch (e) {
    logger.debug(`Browser close error (ignored): ${e.message}`);
  }
}

/**
 * Kiểm tra page có CAPTCHA không
 * @param {import('playwright').Page} page
 * @returns {boolean}
 */
export async function hasCaptcha(page) {
  try {
    const captchaForm = await page.locator(config.amazon.selectors.captchaForm).count();
    if (captchaForm > 0) return true;
    const bodyText = await page.textContent('body', { timeout: 2000 });
    if (bodyText && (bodyText.includes('Enter the characters you see below') || bodyText.includes('Type the characters you see in this image'))) {
      return true;
    }
  } catch (e) {}
  return false;
}

/**
 * Tự động dismiss cookie consent / popups
 * @param {import('playwright').Page} page
 */
export async function dismissPopups(page) {
  try {
    // Cookie consent
    const cookieBtn = page.locator(config.amazon.selectors.cookieAccept).first();
    if (await cookieBtn.count() > 0 && await cookieBtn.isVisible()) {
      await cookieBtn.click({ timeout: 3000 });
      logger.debug(`🍪 Dismissed cookie consent`);
      await new Promise(r => setTimeout(r, randomBetween(500, 1000)));
    }
  } catch (e) {}

  try {
    // Generic popups
    const dismissBtn = page.locator(config.amazon.selectors.dismissPopup).first();
    if (await dismissBtn.count() > 0 && await dismissBtn.isVisible()) {
      await dismissBtn.click({ timeout: 3000 });
      logger.debug(`❌ Dismissed popup`);
      await new Promise(r => setTimeout(r, randomBetween(300, 800)));
    }
  } catch (e) {}
}

/**
 * Kiểm tra URL có bị cấm không
 * @param {string} url
 * @returns {boolean}
 */
export function isForbiddenUrl(url) {
  if (!url) return false;
  return config.amazon.selectors.FORBIDDEN_URLS.some(pattern => url.includes(pattern));
}