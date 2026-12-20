/**
 * LumaLink — 100% Free App with Voluntary Supporter Donation (Tip Jar)
 * - All features are 100% free with zero locks, zero subscriptions, and zero ads.
 * - Shows a gentle, occasional support popup until the parent has donated.
 * - Native iOS: Direct Apple StoreKit 2 via @capgo/native-purchases (no third-party billing SDK).
 * - Native Android: Direct Google Play Billing Library via @capgo/native-purchases.
 * - Web PWA: Live Stripe Payment Links (redirecting back to /?donated=1 to stop prompts forever).
 */

export const DONATION_CONFIG = {
  // Web-only Stripe Payment Links (NEVER opened inside native iOS/Android App Store / Play Store builds)
  webStripeLinks: {
    small: 'https://donate.stripe.com/aFa4gzef0gLy1t4gQA5sA03',
    medium: 'https://donate.stripe.com/fZu14n3Ambre0p0fMw5sA04',
    large: 'https://donate.stripe.com/dRmeVdfj41QEgnYasc5sA05',
  },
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
const TIER_PRODUCT_IDS = DONATION_CONFIG.tiers.map((t) => t.productId);
const TIER_PRODUCT_SET = new Set(TIER_PRODUCT_IDS);

function isUserCancelledError(err) {
  if (!err) return false;
  if (err.userCancelled) return true;
  const code = String(err.code ?? '').toLowerCase();
  const msg = String(err.message ?? err ?? '').toLowerCase();
  return (
    code === '1' ||
    code === 'user_canceled' ||
    code === 'user_cancelled' ||
    msg.includes('cancel') ||
    msg.includes('annule')
  );
}

function isValidSupporterTransaction(tx) {
  if (!tx || !TIER_PRODUCT_SET.has(tx.productIdentifier)) return false;
  if (tx.revocationDate) return false;
  // Android purchaseState: "1" = PURCHASED, "0" = PENDING
  if (tx.purchaseState !== undefined && tx.purchaseState !== null && String(tx.purchaseState) !== '1') {
    return false;
  }
  return true;
}

export class SupportBillingManager extends EventTarget {
  constructor() {
    super();
    this.hasDonated = this._readDonated();
    this.meta = this._readMeta();
    this.isNative = false;
    this.isLiveStore = false;
    this.isLiveWebStripe = false;
    this.storeProductsByTier = {};
    this.pricesByTier = Object.fromEntries(DONATION_CONFIG.tiers.map((t) => [t.id, t.fallbackPrice]));
    this.initialized = false;
    this.promptedThisSession = false;
    this.justDonated = false;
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

  _isNativePlatform() {
    return Boolean(typeof window !== 'undefined' && window.Capacitor?.isNativePlatform?.());
  }

  _getNativePurchases() {
    if (!this._isNativePlatform()) return null;
    return window.Capacitor?.Plugins?.NativePurchases || null;
  }

  _hasWebStripeLinks() {
    return Object.values(DONATION_CONFIG.webStripeLinks).some((u) => typeof u === 'string' && u.startsWith('https://'));
  }

  _checkWebStripeReturn() {
    if (this._isNativePlatform() || typeof window === 'undefined') return false;
    try {
      const url = new URL(window.location.href);
      const donatedParam = url.searchParams.get('donated');
      if (donatedParam === '1' || donatedParam === 'true') {
        this.hasDonated = true;
        this.justDonated = true;
        this._writeDonated(true);
        url.searchParams.delete('donated');
        url.searchParams.delete('tier');
        const cleanUrl = url.pathname + (url.search ? url.search : '') + url.hash;
        window.history.replaceState({}, '', cleanUrl);
        return true;
      }
    } catch { /* ignore */ }
    return false;
  }

  async _syncNativePurchases(NativePurchases) {
    try {
      const res = await NativePurchases.getPurchases({ productType: 'inapp' });
      const purchases = Array.isArray(res?.purchases) ? res.purchases : [];
      if (purchases.some(isValidSupporterTransaction)) {
        this.hasDonated = true;
        this._writeDonated(true);
        return true;
      }
    } catch { /* ignore */ }
    return this.hasDonated;
  }

  async init() {
    if (this.initialized) return;
    this.initialized = true;
    this.isNative = this._isNativePlatform();

    // Web PWA flow: Stripe Payment Links + ?donated=1 redirect detection
    if (!this.isNative) {
      this.isLiveStore = false;
      this.isLiveWebStripe = this._hasWebStripeLinks();
      const returnedFromStripe = this._checkWebStripeReturn();
      this.dispatchEvent(new CustomEvent('change', { detail: this.getStatus() }));
      if (returnedFromStripe) {
        this.dispatchEvent(new CustomEvent('donated', { detail: { source: 'stripe' } }));
      }
      return;
    }

    // Native iOS (StoreKit 2) & Android (Google Play Billing) via @capgo/native-purchases
    const NativePurchases = this._getNativePurchases();
    if (!NativePurchases) {
      this.isLiveStore = false;
      this.dispatchEvent(new CustomEvent('change', { detail: this.getStatus() }));
      return;
    }

    try {
      const supportRes = await NativePurchases.isBillingSupported();
      if (!supportRes?.isBillingSupported) {
        this.isLiveStore = false;
        this.dispatchEvent(new CustomEvent('change', { detail: this.getStatus() }));
        return;
      }

      this.isLiveStore = true;

      // Load localized prices directly from Apple StoreKit 2 / Google Play Billing
      try {
        const productsRes = await NativePurchases.getProducts({
          productIdentifiers: TIER_PRODUCT_IDS,
          productType: 'inapp',
        });
        const products = Array.isArray(productsRes?.products) ? productsRes.products : [];
        for (const tier of DONATION_CONFIG.tiers) {
          const match = products.find((p) => p?.identifier === tier.productId);
          if (match) {
            this.storeProductsByTier[tier.id] = match;
            if (match.priceString) {
              this.pricesByTier[tier.id] = match.priceString;
            }
          }
        }
      } catch {
        // Products may not yet be published in App Store Connect / Play Console during pre-release testing
      }

      // Check existing non-consumable tip purchases (survives app reinstall)
      await this._syncNativePurchases(NativePurchases);

      // Listen for iOS StoreKit 2 Transaction.updates (Ask-to-Buy / background completions)
      if (typeof NativePurchases.addListener === 'function') {
        NativePurchases.addListener('transactionUpdated', (tx) => {
          if (isValidSupporterTransaction(tx) && !this.hasDonated) {
            this.hasDonated = true;
            this._writeDonated(true);
            this.dispatchEvent(new CustomEvent('change', { detail: this.getStatus() }));
            this.dispatchEvent(new CustomEvent('donated', { detail: { source: 'storekit', transaction: tx } }));
          }
        }).catch(() => {});
      }
    } catch {
      this.isLiveStore = false;
    }

    this.dispatchEvent(new CustomEvent('change', { detail: this.getStatus() }));
  }

  getStatus() {
    return {
      hasDonated: this.hasDonated,
      isNative: this.isNative,
      isLiveStore: this.isLiveStore,
      isLiveWebStripe: this.isLiveWebStripe,
      isLivePayment: this.isLiveStore || this.isLiveWebStripe,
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
    const tier = DONATION_CONFIG.tiers.find((t) => t.id === tierId);
    if (!tier) throw new Error('Unknown support tier.');

    // 1. Native iOS (StoreKit 2) & Android (Google Play Billing)
    if (this._isNativePlatform()) {
      const NativePurchases = this._getNativePurchases();
      if (!NativePurchases || !this.isLiveStore) {
        throw new Error('In-app purchases are currently unavailable on this device.');
      }
      try {
        const tx = await NativePurchases.purchaseProduct({
          productIdentifier: tier.productId,
          productType: 'inapp',
          quantity: 1,
          isConsumable: false,
          autoAcknowledgePurchases: true,
        });

        // Android pending transaction (e.g. cash/voucher awaiting confirmation)
        if (tx?.purchaseState !== undefined && String(tx.purchaseState) === '0') {
          return { status: 'pending', transaction: tx };
        }

        this.hasDonated = true;
        this._writeDonated(true);
        this.dispatchEvent(new CustomEvent('change', { detail: this.getStatus() }));
        return { status: 'completed', transaction: tx };
      } catch (err) {
        if (isUserCancelledError(err)) {
          const cancelErr = new Error('Purchase cancelled');
          cancelErr.userCancelled = true;
          throw cancelErr;
        }
        throw err;
      }
    }

    // 2. Web PWA: redirect to live Stripe Payment Link (returns to /?donated=1 after payment)
    const stripeUrl = DONATION_CONFIG.webStripeLinks[tierId];
    if (stripeUrl && stripeUrl.startsWith('https://')) {
      window.location.assign(stripeUrl);
      return { status: 'redirecting', url: stripeUrl };
    }

    // 3. Fallback local preview when Stripe links are not yet configured
    this.hasDonated = true;
    this._writeDonated(true);
    this.dispatchEvent(new CustomEvent('change', { detail: this.getStatus() }));
    return { status: 'completed' };
  }

  async restoreSupport() {
    if (this._isNativePlatform()) {
      const NativePurchases = this._getNativePurchases();
      if (!NativePurchases || !this.isLiveStore) return false;
      try {
        await NativePurchases.restorePurchases();
      } catch {
        // Continue to getPurchases check
      }
      const restored = await this._syncNativePurchases(NativePurchases);
      this.dispatchEvent(new CustomEvent('change', { detail: this.getStatus() }));
      return restored;
    }

    this.hasDonated = this._readDonated();
    this.dispatchEvent(new CustomEvent('change', { detail: this.getStatus() }));
    return this.hasDonated;
  }

  resetPreview() {
    if (this.isLiveStore || this.isLiveWebStripe) return;
    this.hasDonated = false;
    this.promptedThisSession = false;
    this.meta = { interactions: 0, lastPromptAt: 0, promptsShown: 0 };
    this._writeDonated(false);
    this._writeMeta();
    this.dispatchEvent(new CustomEvent('change', { detail: this.getStatus() }));
  }
}
