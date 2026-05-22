/**
 * utils/random.js - Random helper functions
 */

/**
 * Số ngẫu nhiên trong khoảng [min, max]
 */
export function randomBetween(min, max) {
  return Math.random() * (max - min) + min;
}

/**
 * Số nguyên ngẫu nhiên trong khoảng [min, max]
 */
export function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * Trả về true với xác suất probability (0-1)
 */
export function randomBool(probability) {
  return Math.random() < probability;
}

/**
 * Chọn ngẫu nhiên từ mảng
 */
export function randomPick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

/**
 * Shuffle mảng (Fisher-Yates)
 */
export function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Chọn n phần tử ngẫu nhiên từ mảng (không lặp)
 */
export function randomSample(arr, n) {
  return shuffle(arr).slice(0, n);
}
