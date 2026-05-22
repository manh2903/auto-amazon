/**
 * utils/sleep.js - Sleep utilities
 */

/**
 * Sleep một khoảng thời gian cố định (ms)
 * @param {number} ms
 */
export function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Sleep ngẫu nhiên trong khoảng [min, max] ms
 * @param {number} min
 * @param {number} max
 */
export function sleepRandom(min, max) {
  const ms = Math.random() * (max - min) + min;
  return sleep(ms);
}
