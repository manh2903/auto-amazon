/**
 * scenarios/autonomousExplorer.js
 *
 * Kịch bản tự trị (Autonomous Decision Engine):
 * - Tự động nhận diện loại trang hiện tại (Trang chủ, Tìm kiếm, Chi tiết sản phẩm, Danh mục)
 * - Tự đưa ra quyết định hành động ngẫu nhiên phù hợp (search, scroll, read detail, click related, hover, go back, v.v.)
 * - Tự động phát hiện vòng lặp bị kẹt và tự thoát
 * - Tự phục hồi lỗi (chụp ảnh màn hình lỗi, quay lại hoặc về trang chủ để tiếp tục chạy)
 * - Khám phá liên tục vô tận trên một trình duyệt duy nhất không bao giờ đóng
 */

import { goToAmazon, goBack, isCaptchaPage } from '../actions/navigate.js';
import { searchRandom } from '../actions/search.js';
import { browseProductPage, clickSearchResult } from '../actions/browseProduct.js';
import { scrollCategoryPage, goToNextPage, clickRandomFilter } from '../actions/browseCategory.js';
import { humanClick, humanHover, idleFidget } from '../core/humanMouse.js';
import { humanScrollPage } from '../core/humanScroll.js';
import { sleep } from '../utils/sleep.js';
import { randomBetween, randomBool, randomInt, randomPick } from '../utils/random.js';
import { logger } from '../utils/logger.js';
import config from '../config.js';

/**
 * Chạy kịch bản tự trị vô tận
 * @param {import('playwright').Page} page
 */
export async function runAutonomousExplorer(page) {
  logger.info(`\n${'═'.repeat(55)}`);
  logger.info(`🧠 BẮT ĐẦU CHẠY KỊCH BẢN TỰ TRỊ (AUTONOMOUS EXPLORER)`);
  logger.info(`   Bot sẽ tự động phân tích và đưa ra quyết định duyệt web.`);
  logger.info(`   🔒 CHẾ ĐỘ AN TOÀN: Tuyệt đối KHÔNG mua hàng.`);
  logger.info(`   🔄 TRÌNH DUYỆT: Giữ nguyên phiên chạy liên tục không đóng.`);
  logger.info(`${'═'.repeat(55)}\n`);

  // Vào trang chủ ban đầu
  await goToAmazon(page);
  await sleep(randomBetween(1500, 3000));

  let actionCount = 0;
  let lastUrl = '';
  let sameUrlCount = 0;
  let captchaWaitTime = 30000;

  while (true) {
    actionCount++;
    const url = page.url();
    
    // Kiểm tra CAPTCHA ngay đầu vòng lặp
    if (await isCaptchaPage(page)) {
       logger.warn(`🤖 CAPTCHA detected! Waiting ${captchaWaitTime/1000}s for manual solve or bot decay...`);
       await sleep(captchaWaitTime);
       captchaWaitTime = Math.min(captchaWaitTime * 1.5, 300000); // Backoff to 5 mins max
       
       if (randomBool(0.5)) {
           await goToAmazon(page);
       } else {
           await page.reload({ timeout: 30000 });
       }
       continue;
    } else {
       captchaWaitTime = 30000; // Reset
    }

    // 1. Chống kẹt vòng lặp: Nếu ở cùng 1 URL quá 15 hành động liên tục
    if (url === lastUrl) {
      sameUrlCount++;
    } else {
      sameUrlCount = 0;
      lastUrl = url;
    }

    if (sameUrlCount >= 10) {
      logger.warn(`🔄 Ở cùng một trang quá lâu (${sameUrlCount} hành động). Thử reset nhẹ bằng reload...`);
      if (sameUrlCount >= 15) {
         logger.warn(`🔄 Kẹt quá nặng. Ép buộc quay về Trang chủ...`);
         await goToAmazon(page);
         await sleep(randomBetween(2500, 5000));
         sameUrlCount = 0;
         continue;
      }
      await page.reload({ timeout: 20000 });
      await sleep(2000);
    }

    // 2. Nhận diện loại trang hiện tại
    let pageType = 'homepage';
    if (url.includes('/dp/') || url.includes('/gp/product/')) {
      pageType = 'product';
    } else if (url.includes('/s?') || url.includes('/search')) {
      pageType = 'search';
    } else if (url.includes('/b?') || url.includes('/node=') || url.includes('/departments')) {
      pageType = 'category';
    } else if (
      url === 'https://www.amazon.com/' ||
      url === 'https://www.amazon.com' ||
      url.endsWith('amazon.com/ref=nav_logo') ||
      url.includes('amazon.com/?ref')
    ) {
      pageType = 'homepage';
    } else {
      pageType = 'other';
    }

    logger.info(`\n[Hành động #${actionCount}] 📍 Loại trang: ${pageType.toUpperCase()}`);
    logger.debug(`   URL hiện tại: ${url}`);

    // 3. Tự đưa ra quyết định hành động ngẫu nhiên dựa trên loại trang
    let decision = 'scroll';
    const rand = Math.random();

    if (pageType === 'homepage') {
      if (rand < 0.35) decision = 'search';
      else if (rand < 0.70) decision = 'click_homepage_link';
      else if (rand < 0.85) decision = 'hover_nav';
      else decision = 'scroll';
    } 
    else if (pageType === 'product') {
      if (rand < 0.35) decision = 'read_details';
      else if (rand < 0.65) decision = 'click_related';
      else if (rand < 0.75) decision = 'click_thumbnail';
      else if (rand < 0.90) decision = 'go_back';
      else decision = 'scroll';
    } 
    else if (pageType === 'search' || pageType === 'category') {
      if (rand < 0.40) decision = 'click_product';
      else if (rand < 0.55) decision = 'filter';
      else if (rand < 0.75) decision = 'scroll_results';
      else if (rand < 0.85) decision = 'next_page';
      else if (rand < 0.95) decision = 'go_back';
      else decision = 'scroll';
    } 
    else {
      if (rand < 0.4) decision = 'go_home';
      else if (rand < 0.85) decision = 'go_back';
      else decision = 'scroll';
    }

    logger.info(`🤖 Bot quyết định hành động: [${decision.toUpperCase()}]`);

    // 4. Thực thi quyết định
    try {
      if (decision === 'search') {
        const keyword = await searchRandom(page);
        logger.info(`🔍 Đã gõ tìm kiếm từ khóa ngẫu nhiên: "${keyword}"`);
      } 
      else if (decision === 'click_homepage_link') {
        const links = await page.locator('a[href*="/dp/"], .a-cardui a, .a-carousel-card a').all();
        const visibleLinks = [];
        for (const link of links.slice(0, 35)) {
          if (await link.isVisible()) visibleLinks.push(link);
        }

        if (visibleLinks.length > 0) {
          const selectedLink = randomPick(visibleLinks);
          logger.info(`👆 Đang di chuột và click vào link sản phẩm trên trang chủ`);
          await humanHover(page, selectedLink);
          await sleep(randomBetween(300, 800));
          await humanClick(page, selectedLink);
          await page.waitForLoadState('domcontentloaded', { timeout: 20000 });
        } else {
          logger.info(`⚠️ Không tìm thấy link trang chủ nào. Tiến hành scroll.`);
          await humanScrollPage(page, { maxPercent: 0.6, sections: 2 });
        }
      } 
      else if (decision === 'hover_nav') {
        logger.info(`👀 Đang di chuột dạo qua thanh menu...`);
        const navItems = await page.locator('#nav-xshop a, #nav-hamburger-menu').all();
        if (navItems.length > 0) {
          const item = randomPick(navItems);
          if (await item.isVisible()) {
            await humanHover(page, item);
            await sleep(randomBetween(1000, 2500));
          }
        }
      } 
      else if (decision === 'read_details') {
        logger.info(`📖 Đang xem chi tiết thông tin sản phẩm...`);
        await browseProductPage(page);
      } 
      else if (decision === 'click_thumbnail') {
        logger.info(`🖼️  Đang xem các ảnh thumbnail phụ của sản phẩm...`);
        const thumbs = await page.locator('.imageThumbnail img, #altImages img').all();
        if (thumbs.length > 1) {
          const thumb = thumbs[randomInt(1, Math.min(thumbs.length - 1, 5))];
          if (await thumb.isVisible()) {
            await humanClick(page, thumb);
            await sleep(randomBetween(1500, 3000));
          }
        } else {
          logger.info(`⚠️ Không tìm thấy ảnh thumbnails nào.`);
        }
      } 
      else if (decision === 'click_related') {
        logger.info(`🔗 Đang tìm sản phẩm gợi ý liên quan bên dưới...`);
        
        // Scroll xuống một chút để load related products
        await humanScrollPage(page, { maxPercent: 0.7, sections: 2 });
        
        const relatedSelectors = [
          '#recommendations a[href*="/dp/"]',
          '.a-carousel-card a[href*="/dp/"]',
          '#desktop-dp-sims_session-similarities-sims-feature a[href*="/dp/"]',
          'a[href*="/dp/"]' // fallback chung
        ];

        let clicked = false;
        for (const sel of relatedSelectors) {
          const links = await page.locator(sel).all();
          const visibleLinks = [];
          for (const link of links.slice(0, 25)) {
            const href = await link.getAttribute('href');
            if (href && !url.includes(href.split('/dp/')[1]?.substring(0, 10))) {
              if (await link.isVisible()) visibleLinks.push(link);
            }
          }

          if (visibleLinks.length > 0) {
            const selected = randomPick(visibleLinks);
            const title = (await selected.textContent())?.trim() || 'Sản phẩm liên quan';
            logger.info(`👉 Click sản phẩm liên quan: "${title.substring(0, 50)}..."`);
            await selected.scrollIntoViewIfNeeded({ timeout: 3000 });
            await humanHover(page, selected);
            await sleep(randomBetween(300, 800));
            await humanClick(page, selected);
            await page.waitForLoadState('domcontentloaded', { timeout: 25000 });
            clicked = true;
            break;
          }
        }

        if (!clicked) {
          logger.info(`⚠️ Không tìm thấy sản phẩm gợi ý. Tiến hành quay lại trang trước.`);
          await goBack(page);
        }
      } 
      else if (decision === 'click_product') {
        logger.info(`🛍️ Đang click vào một sản phẩm từ danh sách kết quả...`);
        const success = await clickSearchResult(page, randomInt(0, 5));
        if (!success) {
          logger.info(`⚠️ Click sản phẩm thất bại. Tiến hành cuộn trang.`);
          await scrollCategoryPage(page);
        }
      } 
      else if (decision === 'filter') {
          logger.info(`🔧 Đang click ngẫu nhiên một filter...`);
          await clickRandomFilter(page);
      }
      else if (decision === 'scroll_results' || decision === 'scroll') {
        logger.info(`📜 Cuộn trang tự nhiên...`);
        await humanScrollPage(page, {
          maxPercent: randomBool(0.5) ? 0.55 : 0.8,
          sections: randomInt(2, 4),
        });
      } 
      else if (decision === 'next_page') {
        logger.info(`📄 Chuyển sang trang kết quả tiếp theo...`);
        const hasNext = await goToNextPage(page);
        if (!hasNext) {
          logger.info(`⚠️ Không có trang tiếp theo. Quay lại trang trước.`);
          await goBack(page);
        }
      } 
      else if (decision === 'go_back') {
        logger.info(`◀️ Quay lại trang trước`);
        await goBack(page);
      } 
      else if (decision === 'go_home') {
        logger.info(`🏠 Đi về Trang chủ Amazon`);
        await goToAmazon(page);
      }

    } catch (err) {
      logger.warn(`⚠️ Gặp lỗi khi thực hiện hành động [${decision.toUpperCase()}]: ${err.message}`);
      
      if (err.message.includes('closed') || err.message.includes('detached') || page.isClosed()) {
        throw err;
      }

      try {
        if (config.logging.screenshotOnError) {
          const timestamp = Date.now();
          await logger.screenshot(page, `err_${decision}_${timestamp}`);
        }
      } catch (e) {}

      try {
        if (randomBool(0.6)) {
          logger.info(`🩹 [Tự hồi phục] Quay lại trang trước...`);
          await goBack(page);
        } else {
          logger.info(`🩹 [Tự hồi phục] Đi về Trang chủ...`);
          await goToAmazon(page);
        }
        await sleep(3000);
      } catch (recoveryErr) {
        logger.error(`💥 Lỗi nghiêm trọng khi cố tự phục hồi: ${recoveryErr.message}`);
      }
    }

    // 5. Nghỉ ngơi thông minh (Gom nhóm hành động liên tiếp)
    // Thực hiện 2-4 hành động liên tiếp một cách nhịp nhàng rồi mới nghỉ dài
    const shouldTakeLongRest = randomBool(0.2) || actionCount % randomInt(3, 5) === 0;

    if (shouldTakeLongRest) {
      await idleFidget(page);
      const restMs = randomBetween(5000, 12000);
      logger.info(`⏸️ Nghỉ ngơi dài sau chuỗi hành động: ${Math.round(restMs / 1000)}s...`);
      await sleep(restMs);
    } else {
      // Chỉ ngừng một nhịp rất ngắn giữa các hành động liên tiếp
      const shortMs = randomBetween(800, 2000);
      logger.debug(`  (Tiếp tục hành động liên tiếp sau ${Math.round(shortMs / 100) / 10}s)`);
      await sleep(shortMs);
    }
  }
}
