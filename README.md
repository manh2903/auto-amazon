# Amazon Autonomous Explorer (Human-Like Bot)

Bot tự động treo máy duyệt Amazon.com liên tục mô phỏng hành vi của người thật một cách hoàn hảo. Bot được thiết kế để tự động lướt web vô hạn, tương tác tự nhiên và qua mặt các hệ thống phát hiện bot (anti-bot) phức tạp.

## 🌟 Tính Năng Nổi Bật

- **🧠 Bộ Não Tự Trị (Autonomous Explorer)**: Tự động phân tích cấu trúc trang hiện tại (Trang chủ, Tìm kiếm, Chi tiết sản phẩm, Danh mục), tự quyết định hành động ngẫu nhiên tiếp theo (cuộn trang đọc thông tin, di chuột xem ảnh phụ, đọc đánh giá, click sản phẩm gợi ý liên quan bên dưới để chuyển tiếp qua trang mới...) để tạo chuỗi dạo chơi vô tận.
- **🛡️ Qua Mặt Anti-Bot (Stealth Mode)**: 
  - Khởi tạo Canvas/WebGL fingerprint giả ngẫu nhiên.
  - Vô hiệu hóa webdriver flag, chèn fake plugins và languages.
  - Tự động thay đổi User-Agent linh hoạt.
  - Tích hợp logic nhận diện và xử lý khi gặp CAPTCHA (tự động ngủ đông và phục hồi).
- **🙋 Mô Phỏng Người Thật (Human-like Interactions)**:
  - **Chuột (Mouse)**: Di chuột theo đường cong Bezier cong mượt, tự động rung chuột (jitter) khi dừng lại (idle fidgeting), cố ý click lệch tâm các nút bấm.
  - **Cuộn Trang (Scroll)**: Cuộn trang tự nhiên có gia tốc/giảm tốc, cuộn theo từng khối nội dung, thi thoảng cuộn ngược lên để "đọc lại".
  - **Gõ Phím (Keyboard)**: Gõ phím với tốc độ không đồng đều (như người thật), có tỉ lệ gõ sai (typo) rồi tự động xóa và sửa lại.
- **🔄 Tự Phục Hồi & Không Bao Giờ Chết**: Giữ nguyên một trình duyệt duy nhất chạy liên tục không tắt. Tự động phát hiện khi bị kẹt vòng lặp (loop detection), tự động reload trang, quay lại hoặc về trang chủ khi gặp lỗi (Graceful Recovery).
- **🔒 Bảo Mật & An Toàn 100%**: Tuyệt đối **KHÔNG bao giờ click các nút mua hàng** (Buy Now, Add to Cart). Các selector của nút mua hàng được cấu hình trong danh sách đen (`FORBIDDEN_URLS` / `FORBIDDEN_SELECTORS`).

---

## 🚀 Cài Đặt

1. Cài đặt các thư viện Node.js:
   ```bash
   npm install
   ```
2. Cài đặt trình duyệt giả lập Playwright (Chromium):
   ```bash
   npx playwright install chromium
   ```

---

## 💻 Cách Chạy Bot

```bash
# Treo bot tự trị dạo chơi liên tục (hiển thị cửa sổ trình duyệt để quan sát)
node main.js

# Treo bot ẩn dưới nền (không hiện cửa sổ trình duyệt, thích hợp chạy trên VPS/Server)
node main.js --headless
```

**Dừng bot an toàn:** Nhấn `Ctrl + C` trong terminal. Bot sẽ tự động dọn dẹp và đóng trình duyệt gọn gàng (Graceful Shutdown).

---

## ⚙️ Tùy Chỉnh Cấu Hình

Bạn có thể tinh chỉnh mọi hành vi của bot thông qua 2 file: `.env` và `config.js`.

### 1. File `.env`
Tạo file `.env` (hoặc copy từ `.env.example` nếu có) để cấu hình môi trường:
```env
HEADLESS=false        # true = mặc định chạy ẩn dưới nền
PROXY_SERVER=         # Cấu hình proxy nếu cần (ví dụ: http://username:password@ip:port)
```

### 2. File `config.js`
Nơi chứa toàn bộ DNA của bot. Bạn có thể điều chỉnh:
- **`browser`**: Thời gian timeout, số lần retry khi lỗi mạng.
- **`mouse`**: Số bước di chuyển (steps), độ cong (bezier), độ rung chuột (jitter).
- **`scroll`**: Số dòng cuộn mỗi lần, độ trễ giữa các lần cuộn.
- **`keyboard`**: Tốc độ gõ tối thiểu/tối đa, xác suất gõ nhầm chữ (`mistakeProbability`).
- **`timing`**: Khoảng thời gian nghỉ ngơi (ngủ) ngẫu nhiên giữa các hành động (đọc bài, load trang, nghỉ giữa hiệp).
- **`amazon.searchKeywords`**: Danh sách từ khóa bot sẽ dùng để tìm kiếm ngẫu nhiên.
- **`amazon.selectors.FORBIDDEN`**: Danh sách các nút tuyệt đối không được click (Buy, Cart).

---

## 📁 Cấu Trúc Thư Mục

```
├── main.js                 # Entry point khởi chạy bot & quản lý vòng đời
├── config.js               # Tất cả cấu hình hành vi, tham số anti-bot & selectors
├── .env                    # Biến môi trường (proxy, headless mode)
├── core/                   # Các module cốt lõi (Core Engine)
│   ├── browser.js          # Khởi tạo Playwright ẩn danh (Stealth), inject fake fingerprints
│   ├── humanMouse.js       # Thuật toán di chuột Bezier, Jitter, Click lệch tâm
│   ├── humanScroll.js      # Thuật toán cuộn trang mượt mà (Ease-in/out)
│   └── humanKeyboard.js    # Thuật toán gõ phím ngẫu nhiên, tạo typo & sửa lỗi
├── actions/                # Các hành động cụ thể trên trang (Page Actions)
│   ├── navigate.js         # Điều hướng URL an toàn, check CAPTCHA, dismiss Popups
│   ├── search.js           # Thực hiện tìm kiếm (nhập liệu, xóa nội dung cũ, click search)
│   ├── browseProduct.js    # Xem chi tiết sản phẩm (scroll ảnh, đọc review, click thumbnail)
│   └── browseCategory.js   # Duyệt danh mục (hover menu, click filter, chuyển trang)
├── scenarios/
│   └── autonomousExplorer.js  # "Bộ não" tự trị: Phân tích trang, quyết định hành động, chống kẹt loop
└── utils/                  # Các tiện ích dùng chung
    ├── logger.js           # Ghi log ra màn hình và file đẹp mắt
    ├── sleep.js            # Hàm tạm dừng ngẫu nhiên
    └── random.js           # Các hàm random số, boolean, chọn phần tử mảng
```

---

## 💡 Cơ Chế Tự Phục Hồi (Self-Healing)

Bot được thiết kế để chạy hàng tuần liền mà không cần can thiệp:
1. **Loop Detection**: Nếu bot nhận thấy nó đang ở cùng 1 URL quá 10 lần liên tiếp, nó sẽ tự động `reload` trang. Nếu kẹt quá 15 lần, nó sẽ tự thoát về trang chủ.
2. **Crash Recovery**: Nếu Playwright bị crash hoặc mất kết nối mạng, `main.js` sẽ tự bắt lỗi, dọn dẹp tiến trình cũ và khởi tạo lại phiên làm việc (Session) mới sau 10 giây.
3. **CAPTCHA Avoidance**: Khi bị Amazon ném CAPTCHA, bot không cố giải mã mà sẽ "ngủ đông" (sleep) từ 30 giây đến 5 phút rồi tự động tải lại trang để chờ CAPTCHA tự phân rã, bắt chước hành vi của một người dùng bình thường bỏ đi chỗ khác khi gặp lỗi.