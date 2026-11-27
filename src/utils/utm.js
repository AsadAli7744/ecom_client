/**
 * UTM Campaign Attribution Utilities for Marketing & Sales Tracking.
 */

const UTM_STORAGE_KEY = 'ecom_active_utm_campaign';

export function captureUtmParameters() {
  if (typeof window === 'undefined') return null;

  const urlParams = new URLSearchParams(window.location.search);
  const utmSource = urlParams.get('utm_source');
  const utmMedium = urlParams.get('utm_medium');
  const utmCampaign = urlParams.get('utm_campaign');
  const utmTerm = urlParams.get('utm_term');
  const utmContent = urlParams.get('utm_content');

  // If any UTM parameter is present in the current URL, save it
  if (utmSource || utmCampaign || utmMedium) {
    const utmData = {
      utmSource: utmSource || null,
      utmMedium: utmMedium || null,
      utmCampaign: utmCampaign || null,
      utmTerm: utmTerm || null,
      utmContent: utmContent || null,
      capturedAt: new Date().toISOString(),
    };
    try {
      sessionStorage.setItem(UTM_STORAGE_KEY, JSON.stringify(utmData));
    } catch {
      // Storage unavailable or quota exceeded
    }
    return utmData;
  }

  return getStoredUtm();
}

export function getStoredUtm() {
  if (typeof window === 'undefined') return {};
  try {
    const raw = sessionStorage.getItem(UTM_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function clearStoredUtm() {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.removeItem(UTM_STORAGE_KEY);
  } catch {
    // ignore
  }
}
