// Meta Pixel placeholder hooks
// TODO: Replace PIXEL_ID and uncomment window.fbq initialization in index.html when connecting live Meta Pixel.

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
  }
}

export function trackPageView(): void {
  // TODO: Ensure Meta Pixel base snippet is loaded before calling fbq('track', 'PageView')
  if (typeof window !== 'undefined' && typeof window.fbq === 'function') {
    window.fbq('track', 'PageView');
  }
}

export function trackInitiateCheckout(payload: {
  packageId: string;
  packageName: string;
  value: number;
  currency?: string;
}): void {
  // TODO: Verify InitiateCheckout event payload in Meta Events Manager
  if (typeof window !== 'undefined' && typeof window.fbq === 'function') {
    window.fbq('track', 'InitiateCheckout', {
      content_ids: [payload.packageId],
      content_name: payload.packageName,
      value: payload.value,
      currency: payload.currency ?? 'BDT',
    });
  }
}

export function trackPurchase(payload: {
  orderId: string;
  packageId: string;
  packageName: string;
  value: number;
  currency?: string;
}): void {
  // TODO: Move Purchase conversion tracking to server-side Conversions API (CAPI) after real payment verification
  if (typeof window !== 'undefined' && typeof window.fbq === 'function') {
    window.fbq('track', 'Purchase', {
      content_ids: [payload.packageId],
      content_name: payload.packageName,
      value: payload.value,
      currency: payload.currency ?? 'BDT',
      order_id: payload.orderId,
    });
  }
}
