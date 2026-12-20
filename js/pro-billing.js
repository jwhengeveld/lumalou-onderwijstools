/**
 * LumaLink — 100% Free App with Voluntary Supporter Donation (Tip Jar)
 * - All features are 100% free with zero locks or ads.
 * - Shows a gentle, occasional support popup until the parent has donated.
 * - Native Android & iOS: uses RevenueCat (@revenuecat/purchases-capacitor) for Apple StoreKit 2 & Google Play Billing.
 * - Web PWA: optional external donation link (webDonationUrl) or built-in preview/thank-you flow.
 */

export const DONATION_CONFIG = {
  revenueCatAppleApiKey: '',   // e.g. 'appl_xxxxxxxxxxxxxxxxxxxx'
  revenueCatGoogleApiKey: '',  // e.g. 'goog_xxxxxxxxxxxxxxxxxxxx'
  entitlementId: 'supporter',  // Optional RevenueCat entitlement granted on any tip product
  webDonationUrl: '',          // Optional Web-only URL (e.g. 'https://buymeacoffee.com/...' or Stripe Payment Link)
  tiers: [
    { id: 'small',  productId: 'lumalink_tip_small',  fallbackPrice: '€ 1,99', icon: 'coffee' },
    { id: 'medium', productId: 'lumalink_tip_medium', fallbackPrice: '€ 4,99', icon: 'moon', popular: true },
    { id: 'large',  productId: 'lumalink_tip_large',  fallbackPrice: '€ 9,99', icon: 'star' },
  ],
  // Polite prompt schedule (only when not yet donated)
  actionsBeforeFirstPrompt: 6,
  daysBetweenPrompts: 3,
  actionsBetweenPrompts: 8,
};

const STORAGE_DONATED_KEY = 'lumalink_donated_v1';
const STORAGE_META_KEY = 'lumalink_support_meta_v1';

export class SupportBillingManager extends EventTarget {
  constructor() {
    super();
    this.hasDonated = this._readDonated();
    this.meta = this._readMeta();
    this.isLiveStore = false;
    this.packagesByTier = {};
    this.pricesByTier = Object.fromEntries(DONATION_CONFIG.tiers.map((t) => [t.id, t.fallbackPrice]));
    this.initialized = false;
    this.promptedThisSession = false;
  }

  _readDonated() {
    try {
      return localStorage.getItem(STORAGE_DONATED_KEY) === '1';
    } catch {
      return false;
    }
  }

  _writeDonated(val) {
    try {
      if (val) localStorage.setItem(STORAGE_DONATED_KEY, '1');
      else localStorage.removeItem(STORAGE_DONATED_KEY);
    } catch { /* ignore */ }
  }

  _readMeta() {
    try {
      const raw = localStorage.getItem(STORAGE_META_KEY);
      if (raw) return JSON.parse(raw);
    } catch { /* ignore */ }
    return { interactions: 0, lastPromptAt: 0, promptsShown: 0 };
  }

  _writeMeta() {
    try {
      localStorage.setItem(STORAGE_META_KEY, JSON.stringify(this.meta));
    } catch { /* ignore */ }
  }

  _getNativePurchases() {
    if (typeof window === 'undefined') return null;
    if (!window.Capacitor?.isNativePlatform?.()) return null;
    return window.Capacitor?.Plugins?.Purchases || null;
  }

  _getPlatformApiKey() {
    const platform = window.Capacitor?.getPlatform?.();
    if (platform === 'ios') return DONATION_CONFIG.revenueCatAppleApiKey;
    if (platform === 'android') return DONATION_CONFIG.revenueCatGoogleApiKey;
    return '';
  }

  async init() {
    if (this.initialized) return;
    this.initialized = true;

    const Purchases = this._getNativePurchases();
    const apiKey = this._getPlatformApiKey();

    if (!Purchases || !apiKey) {
      this.isLiveStore = false;
      this.dispatchEvent(new CustomEvent('change', { detail: this.getStatus() }));
      return;
    }

    try {
      await Purchases.configure({ apiKey });
      this.isLiveStore = true;

      const infoRes = await Purchases.getCustomerInfo();
      this._applyCustomerInfo(infoRes?.customerInfo || infoRes);

      const offeringsRes = await Purchases.getOfferings();
      const current = offeringsRes?.current || offeringsRes?.offerings?.current;
      const pkgs = current?.availablePackages || [];

      for (const tier of DONATION_CONFIG.tiers) {
        const match = pkgs.find((p) => p?.product?.identifier === tier.productId);
        if (match) {
          this.packagesByTier[tier.id] = match;
          if (match.product?.priceString) {
            this.pricesByTier[tier.id] = match.product.priceString;
          }
        }
      }
    } catch {
      this.isLiveStore = false;
    }

    this.dispatchEvent(new CustomEvent('change', { detail: this.getStatus() }));
  }

  _applyCustomerInfo(customerInfo) {
    const active = customerInfo?.entitlements?.active || {};
    const purchasedIds = customerInfo?.allPurchasedProductIdentifiers || [];
    const tierProductIds = new Set(DONATION_CONFIG.tiers.map((t) => t.productId));
    const boughtAnyTier = Array.isArray(purchasedIds) && purchasedIds.some((id) => tierProductIds.has(id));
    if (active[DONATION_CONFIG.entitlementId] || boughtAnyTier) {
      this.hasDonated = true;
      this._writeDonated(true);
    }
  }

  getStatus() {
    return {
      hasDonated: this.hasDonated,
      isLiveStore: this.isLiveStore,
      pricesByTier: { ...this.pricesByTier },
    };
  }

  /**
   * Call on meaningful user actions (scene tap, color pick, save schedule, etc.).
   * Returns true when it's a polite moment to show the occasional support popup.
   */
  recordInteraction() {
    if (this.hasDonated || this.promptedThisSession) return false;
    this.meta.interactions = (this.meta.interactions || 0) + 1;
    this._writeMeta();

    const now = Date.now();
    const daysSinceLast = this.meta.lastPromptAt
      ? (now - this.meta.lastPromptAt) / (1000 * 60 * 60 * 24)
      : Infinity;

    const firstTimeReady =
      this.meta.promptsShown === 0 &&
      this.meta.interactions >= DONATION_CONFIG.actionsBeforeFirstPrompt;

    const repeatReady =
      this.meta.promptsShown > 0 &&
      daysSinceLast >= DONATION_CONFIG.daysBetweenPrompts &&
      this.meta.interactions >= DONATION_CONFIG.actionsBetweenPrompts;

    if (firstTimeReady || repeatReady) {
      this.promptedThisSession = true;
      this.meta.lastPromptAt = now;
      this.meta.promptsShown = (this.meta.promptsShown || 0) + 1;
      this.meta.interactions = 0;
      this._writeMeta();
      return true;
    }
    return false;
  }

  markDismissed() {
    this.promptedThisSession = true;
    this.meta.lastPromptAt = Date.now();
    this.meta.interactions = 0;
    this._writeMeta();
  }

  async donate(tierId) {
    if (this.isLiveStore) {
      const Purchases = this._getNativePurchases();
      const pkg = this.packagesByTier[tierId];
      if (!Purchases || !pkg) {
        throw new Error('Store tip product not configured yet.');
      }
      const res = await Purchases.purchasePackage({ aPackage: pkg });
      this._applyCustomerInfo(res?.customerInfo || res);
      if (!this.hasDonated) {
        this.hasDonated = true;
        this._writeDonated(true);
      }
      this.dispatchEvent(new CustomEvent('change', { detail: this.getStatus() }));
      return true;
    }

    // Optional external web donation link (never used inside native iOS/Android apps)
    if (!window.Capacitor?.isNativePlatform?.() && DONATION_CONFIG.webDonationUrl) {
      window.open(DONATION_CONFIG.webDonationUrl, '_blank', 'noopener,noreferrer');
    }

    // Mark donated so the occasional popup never appears again
    this.hasDonated = true;
    this._writeDonated(true);
    this.dispatchEvent(new CustomEvent('change', { detail: this.getStatus() }));
    return true;
  }

  async restoreSupport() {
    if (this.isLiveStore) {
      const Purchases = this._getNativePurchases();
      if (!Purchases) return false;
      const res = await Purchases.restorePurchases();
      this._applyCustomerInfo(res?.customerInfo || res);
      this.dispatchEvent(new CustomEvent('change', { detail: this.getStatus() }));
      return this.hasDonated;
    }
    this.hasDonated = this._readDonated();
    this.dispatchEvent(new CustomEvent('change', { detail: this.getStatus() }));
    return this.hasDonated;
  }

  resetPreview() {
    if (this.isLiveStore) return;
    this.hasDonated = false;
    this.promptedThisSession = false;
    this.meta = { interactions: 0, lastPromptAt: 0, promptsShown: 0 };
    this._writeDonated(false);
    this._writeMeta();
    this.dispatchEvent(new CustomEvent('change', { detail: this.getStatus() }));
  }
}
