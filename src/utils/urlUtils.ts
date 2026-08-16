/**
 * Cleans trailing punctuation from a URL for proper href attribution.
 */
export const cleanUrl = (rawUrl: string): string => {
  let url = rawUrl.trim();
  while (/[.,;:!?*)"'>\]]$/.test(url)) {
    url = url.slice(0, -1);
  }
  return url;
};