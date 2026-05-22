/**
 * config.js - Central configuration for all automation behavior
 * Chỉnh sửa tại đây để điều chỉnh tốc độ, timing, hành vi bot
 */

export const config = {
  // ─── Browser ───────────────────────────────────────────────────────────────
  browser: {
    headless: process.env.HEADLESS === 'true',
    proxy: process.env.PROXY_SERVER || null,
    slowMo: parseInt(process.env.GLOBAL_SLOWMO || '0'),
    // Viewport ngẫu nhiên để tránh detect
    viewports: [
      { width: 1366, height: 768 },
      { width: 1440, height: 900 },
      { width: 1920, height: 1080 },
      { width: 1536, height: 864 },
      { width: 1600, height: 900 },
      { width: 1280, height: 720 },
    ],
    // User agents thật (cập nhật Chrome 125+)
    userAgents: [
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:126.0) Gecko/20100101 Firefox/126.0',
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4.1 Safari/605.1.15',
      'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
    ],
    // Timeout mặc định cho navigation
    navigationTimeout: 30000,
    // Số lần retry khi navigation fail
    navigationRetries: 2,
  },

  // ─── Mouse Movement ────────────────────────────────────────────────────────
  mouse: {
    // Số bước di chuyển dọc đường cong (nhiều hơn = mượt hơn)
    steps: { min: 35, max: 90 },
    // Độ lệch ngẫu nhiên của control points Bezier (px)
    bezierOffset: { min: 20, max: 150 },
    // Jitter: rung nhẹ trong lúc di chuyển (px)
    jitter: { min: 0, max: 2.0 },
    // Delay giữa mỗi bước di chuột (ms)
    stepDelay: { min: 2, max: 14 },
    // Xác suất overshoot (vượt điểm rồi kéo về)
    overshootChance: 0.18,
    overshootAmount: { min: 3, max: 25 },
    // Xác suất micro-pause giữa đường (tay người dừng nhẹ)
    microPauseChance: 0.05,
    microPauseDuration: { min: 30, max: 120 },
    // Xác suất idle fidget (di chuột lung tung khi chờ)
    idleFidgetChance: 0.15,
    idleFidgetRadius: { min: 5, max: 30 },
    idleFidgetSteps: { min: 3, max: 8 },
  },

  // ─── Scrolling ─────────────────────────────────────────────────────────────
  scroll: {
    // Một bước scroll đơn (px) - dùng cho humanScrollDown/Up
    step: { min: 200, max: 600 },
    // Số chunk khi smooth scroll (chia nhỏ lượng scroll)
    chunks: { min: 5, max: 15 },
    // Delay giữa các chunk scroll (ms) - phân biệt nhanh/chậm
    chunkDelay: {
      fast: { min: 15, max: 50 },   // giữa đường cuộn nhanh
      slow: { min: 60, max: 150 },  // đầu/cuối cuộn chậm
    },
    // Pause đọc bài sau mỗi section (ms)
    readPause: { min: 800, max: 3000 },
    // Xác suất scroll ngược lên (người thật hay đọc lại)
    reverseScrollChance: 0.14,
    reverseScrollAmount: { min: 60, max: 280 },
    // Xác suất dừng đọc lâu giữa chừng
    longPauseChance: 0.10,
    longPauseDuration: { min: 2000, max: 6000 },
  },

  // ─── Keyboard ──────────────────────────────────────────────────────────────
  keyboard: {
    // Delay giữa mỗi ký tự (ms)
    charDelay: { min: 35, max: 180 },
    // Delay giữa các từ (khi gõ dấu cách)
    wordDelay: { min: 80, max: 250 },
    // Xác suất gõ sai ký tự rồi xóa
    typoChance: 0.05,
    // Delay khi gõ sai: nhận ra lỗi + sửa lỗi
    typoDelay: {
      notice: { min: 200, max: 600 },  // thời gian nhận ra lỗi
      fix: { min: 80, max: 200 },      // thời gian sửa lại
    },
    // Xác suất gõ đôi (double key press - ngón tay nảy)
    doubleKeyChance: 0.02,
    // Xác suất dừng suy nghĩ giữa chừng khi gõ
    thinkPauseChance: 0.08,
    thinkPauseDuration: { min: 300, max: 1200 },
  },

  // ─── General Timing ────────────────────────────────────────────────────────
  timing: {
    // Pause sau khi load trang (ms)
    afterPageLoad: { min: 1500, max: 4500 },
    // Pause trước khi click (ms) - người thật nhìn rồi mới click
    beforeClick: { min: 150, max: 900 },
    // Pause sau khi click (ms)
    afterClick: { min: 400, max: 2200 },
    // Pause khi đọc nội dung (ms)
    reading: { min: 800, max: 6000 },
    // Pause khi hover qua element
    hover: { min: 250, max: 1400 },
    // Nghỉ ngơi giữa các hành động lớn (ms)
    betweenActions: { min: 3000, max: 10000 },
    // Nghỉ dài sau nhiều hành động (micro-break)
    microBreakInterval: { min: 15, max: 30 }, // sau bao nhiêu hành động
    microBreakDuration: { min: 15000, max: 45000 },
    // Nghỉ lớn (major break - như người đi vệ sinh/uống nước)
    majorBreakInterval: { min: 80, max: 150 },
    majorBreakDuration: { min: 60000, max: 180000 },
  },

  // ─── Amazon ────────────────────────────────────────────────────────────────
  amazon: {
    baseUrl: 'https://www.amazon.com',
    // Từ khóa tìm kiếm mẫu (mở rộng danh sách)
    searchKeywords: [
      'wireless headphones',
      'laptop stand',
      'mechanical keyboard',
      'usb hub',
      'monitor',
      'gaming mouse',
      'desk lamp',
      'phone case',
      'bluetooth speaker',
      'webcam',
      'ergonomic chair',
      'backpack',
      'water bottle',
      'running shoes',
      'sunglasses',
      'portable charger',
      'smart watch',
      'noise cancelling earbuds',
      'desk organizer',
      'led strip lights',
      'yoga mat',
      'kindle books',
      'coffee maker',
      'air purifier',
    ],
    // Danh mục để khám phá
    categories: [
      'Electronics',
      'Computers',
      'Home & Kitchen',
      'Books',
      'Sports & Outdoors',
      'Clothing',
      'Tools & Home Improvement',
      'Toys & Games',
      'Health & Household',
    ],
    // Selector quan trọng
    selectors: {
      searchBox: '#twotabsearchtextbox',
      searchSubmit: '#nav-search-submit-button',
      productItems: '[data-component-type="s-search-result"]',
      productTitle: 'h2 a.a-link-normal',
      nextPage: '.s-pagination-next',
      // Cookie consent / popup selectors
      cookieAccept: '#sp-cc-accept, #a-autoid-0-announce',
      dismissPopup: '[data-action="a-popover-close"], .a-close-button',
      captchaForm: 'form[action="/errors/validateCaptcha"]',
      // Các nút KHÔNG được click (bảo vệ khỏi mua hàng)
      FORBIDDEN: [
        '#buy-now-button',
        '#add-to-cart-button',
        '#submit.a-button-input',
        '[name="submit.buy-now"]',
        '[name="submit.add-to-cart"]',
        '.a-button-buybox',
        '#one-click-button',
        '#sc-buy-box-ptc-button',
        '#turbo-checkout-pyo-button',
        'input[name="proceedToRetailCheckout"]',
        '#hlb-ptc-btn-native',
        '#attach-sidesheet-checkout-button',
      ],
      // URL patterns bị cấm (không navigate tới)
      FORBIDDEN_URLS: [
        '/gp/buy/',
        '/gp/cart/',
        '/checkout/',
        '/signin',
        '/ap/signin',
        '/gp/yourstore/pn/',
        '/cpe/yourpayments/',
      ],
    },
  },

  // ─── Session ──────────────────────────────────────────────────────────────
  session: {
    // Số hành động tối đa mỗi phiên trước khi restart browser (tránh memory leak)
    maxActionsPerSession: parseInt(process.env.MAX_ACTIONS || '500'),
    // Thời gian chờ trước khi restart session (ms)
    restartDelay: 10000,
    // Xác suất clear cookies/state giữa phiên
    clearStateChance: 0.1,
  },

  // ─── Logging ──────────────────────────────────────────────────────────────
  logging: {
    level: process.env.LOG_LEVEL || 'info', // 'debug' | 'info' | 'warn' | 'error'
    showTimestamp: true,
    screenshotOnError: true,
    screenshotDir: process.env.SCREENSHOT_DIR || './screenshots',
    logFile: process.env.LOG_FILE || './bot.log',
    // Giới hạn kích thước file log (bytes) - tự rotate khi quá
    maxLogFileSize: 10 * 1024 * 1024, // 10MB
    // Hiển thị session stats mỗi N hành động
    statsInterval: 25,
  },
};

export default config;