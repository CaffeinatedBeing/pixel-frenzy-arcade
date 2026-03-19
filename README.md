# Pixel Frenzy Arcade

Retro games. Maximum chaos. Ship to iOS + Android.

## Games

| Game | Type | Price | Monetization |
|------|------|-------|--------------|
| Floppy Bird | Tap arcade | Free | Interstitial + Rewarded ads |
| Crack Whip | Whip simulator | $1.99 | Premium (no ads) |
| Tower Stack | Block stacking | Free | Interstitial + Rewarded ads |

## Tech Stack

- **Engine**: Phaser 3 (HTML5 game framework)
- **Build**: Vite + TypeScript
- **Native**: Capacitor 6 (iOS + Android)
- **Ads**: AdMob (via Capacitor plugin)
- **IAP**: In-app purchases (via Capacitor plugin)

## Quick Start

```bash
npm install
npm run dev        # Local dev server at :3000
npm run build      # Production build
```

## Deploy to Mobile

```bash
# iOS
npm run build
npx cap add ios
npx cap sync ios
npx cap open ios   # Opens Xcode

# Android
npm run build
npx cap add android
npx cap sync android
npx cap open android   # Opens Android Studio
```

## Monetization Strategy

- **Interstitial ads** every 3 game overs
- **Rewarded video ads** for bonus coins
- **Banner ads** during gameplay
- **IAP**: Remove ads ($2.99), coin packs
- **Premium games**: Crack Whip is a paid app

## Adding a New Game

1. Create `src/games/your-game/YourGame.ts`
2. Export a Phaser scene and config creator function
3. Add to the `GAMES` array in `src/main.ts`
4. Ship it

## Store Metadata

- **Studio**: Pixel Frenzy Games
- **App ID**: com.pixelfrenzy.arcade
- **Category**: Games > Casual
