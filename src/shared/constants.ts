export const BRAND = {
  name: 'Pixel Frenzy',
  studio: 'Pixel Frenzy Games',
  tagline: 'Retro games. Maximum chaos.',
  website: 'https://pixelfrenzy.games',
  appId: 'com.pixelfrenzy.arcade',
} as const;

export const COLORS = {
  bg: '#0a0a1a',
  bgLight: '#141428',
  primary: '#ff2d55',
  secondary: '#ff6b35',
  accent: '#ffd60a',
  text: '#ffffff',
  textMuted: '#8888aa',
  success: '#00e676',
  danger: '#ff1744',
} as const;

export const GAME_IDS = {
  FLOPPY_BIRD: 'floppy-bird',
  CRACK_WHIP: 'crack-whip',
  TOWER_STACK: 'tower-stack',
} as const;

export const AD_UNITS = {
  banner: 'ca-app-pub-XXXXXXX/YYYYYYY',
  interstitial: 'ca-app-pub-XXXXXXX/ZZZZZZZ',
  rewarded: 'ca-app-pub-XXXXXXX/WWWWWWW',
} as const;

export const IAP_PRODUCTS = {
  removeAds: 'com.pixelfrenzy.arcade.removeads',
  premiumBundle: 'com.pixelfrenzy.arcade.premium',
  coinPack100: 'com.pixelfrenzy.arcade.coins100',
  coinPack500: 'com.pixelfrenzy.arcade.coins500',
} as const;
