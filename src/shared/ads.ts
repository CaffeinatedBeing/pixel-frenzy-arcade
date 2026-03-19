import { Storage } from './storage';

/**
 * Ad manager with aggressive monetization strategy:
 * - Banner ad always visible during gameplay
 * - Interstitial every 3 deaths / game overs
 * - Rewarded video for continue / double coins
 * - No ads if user purchased removal
 */

let gamesUntilInterstitial = 3;
let adProvider: AdProvider | null = null;

interface AdProvider {
  showBanner(): Promise<void>;
  hideBanner(): Promise<void>;
  showInterstitial(): Promise<boolean>;
  showRewarded(): Promise<boolean>;
}

class WebAdProvider implements AdProvider {
  async showBanner() {
    console.log('[Ads] Banner shown (web stub)');
  }
  async hideBanner() {
    console.log('[Ads] Banner hidden (web stub)');
  }
  async showInterstitial() {
    console.log('[Ads] Interstitial shown (web stub)');
    return true;
  }
  async showRewarded() {
    console.log('[Ads] Rewarded video shown (web stub)');
    return true;
  }
}

function getProvider(): AdProvider {
  if (!adProvider) {
    adProvider = new WebAdProvider();
  }
  return adProvider;
}

export const Ads = {
  async init() {
    getProvider();
    if (!Storage.hasRemovedAds()) {
      await this.showBanner();
    }
  },

  async showBanner() {
    if (Storage.hasRemovedAds()) return;
    await getProvider().showBanner();
  },

  async hideBanner() {
    await getProvider().hideBanner();
  },

  async onGameOver() {
    if (Storage.hasRemovedAds()) return;
    gamesUntilInterstitial--;
    if (gamesUntilInterstitial <= 0) {
      gamesUntilInterstitial = 3;
      await getProvider().showInterstitial();
    }
  },

  async showInterstitialNow() {
    if (Storage.hasRemovedAds()) return false;
    return getProvider().showInterstitial();
  },

  async showRewardedVideo(): Promise<boolean> {
    return getProvider().showRewarded();
  },
};
