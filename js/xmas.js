// Christmas Day mode: on 25 December (visitor's local date) the site celebrates.
// Add ?xmas=1 to any URL to preview it on other days.
const now = new Date();
export const IS_XMAS =
  (now.getMonth() === 11 && now.getDate() === 25) ||
  new URLSearchParams(location.search).has("xmas");
