import Phaser from 'phaser';
import { createFloppyBirdConfig } from './games/floppy-bird/FloppyBirdGame';
import { createCrackWhipConfig } from './games/crack-whip/CrackWhipGame';
import { createTowerStackConfig } from './games/tower-stack/TowerStackGame';
import { COLORS } from './shared/constants';
import { Storage } from './shared/storage';
import { Ads } from './shared/ads';

let currentGame: Phaser.Game | null = null;

const GAMES = [
  {
    id: 'floppy-bird',
    title: 'FLOPPY BIRD',
    subtitle: 'Tap to fly. Don\'t die.',
    emoji: '🐤',
    color: COLORS.accent,
    createConfig: createFloppyBirdConfig,
    free: true,
  },
  {
    id: 'crack-whip',
    title: 'CRACK WHIP',
    subtitle: 'Swipe to crack. Feel the snap.',
    emoji: '🔥',
    color: COLORS.primary,
    createConfig: createCrackWhipConfig,
    free: false,
  },
  {
    id: 'tower-stack',
    title: 'TOWER STACK',
    subtitle: 'Stack blocks. Build high.',
    emoji: '🏗️',
    color: COLORS.secondary,
    createConfig: createTowerStackConfig,
    free: true,
  },
];

function showMenu() {
  if (currentGame) {
    currentGame.destroy(true);
    currentGame = null;
  }

  const app = document.getElementById('app')!;
  const coins = Storage.getCoins();
  const totalGames = Storage.getTotalGamesPlayed();

  app.innerHTML = `
    <div class="menu">
      <div class="menu-header">
        <div class="logo-container">
          <div class="logo-bolt">⚡</div>
          <h1 class="logo-text">PIXEL<br>FRENZY</h1>
        </div>
        <p class="tagline">RETRO GAMES. MAXIMUM CHAOS.</p>
      </div>

      <div class="stats-bar">
        <div class="stat">🪙 ${coins}</div>
        <div class="stat">🎮 ${totalGames} played</div>
      </div>

      <div class="game-list">
        ${GAMES.map(g => {
          const hs = Storage.getHighScore(g.id);
          return `
            <button class="game-card" data-game="${g.id}" style="--card-color: ${g.color}">
              <div class="game-card-emoji">${g.emoji}</div>
              <div class="game-card-info">
                <div class="game-card-title">${g.title}</div>
                <div class="game-card-subtitle">${g.subtitle}</div>
                ${hs > 0 ? `<div class="game-card-score">BEST: ${hs}</div>` : ''}
              </div>
              <div class="game-card-arrow">▶</div>
              ${!g.free ? '<div class="game-card-badge">PREMIUM</div>' : '<div class="game-card-badge free">FREE</div>'}
            </button>
          `;
        }).join('')}
      </div>

      <div class="menu-footer">
        <button class="btn-secondary" id="btn-remove-ads">
          ${Storage.hasRemovedAds() ? '✅ ADS REMOVED' : '🚫 REMOVE ADS - $2.99'}
        </button>
        <p class="footer-text">PIXEL FRENZY GAMES © 2026</p>
      </div>
    </div>
  `;

  document.querySelectorAll('.game-card').forEach(card => {
    card.addEventListener('click', () => {
      const gameId = (card as HTMLElement).dataset.game!;
      launchGame(gameId);
    });
  });
}

function launchGame(gameId: string) {
  const game = GAMES.find(g => g.id === gameId);
  if (!game) return;

  const app = document.getElementById('app')!;
  app.innerHTML = `
    <div class="game-wrapper">
      <div class="game-top-bar">
        <button class="btn-back" id="btn-back">◀ BACK</button>
        <div class="top-coins">🪙 ${Storage.getCoins()}</div>
      </div>
      <div id="game-container"></div>
    </div>
  `;

  document.getElementById('btn-back')!.addEventListener('click', () => {
    showMenu();
  });

  const config = game.createConfig('game-container');
  currentGame = new Phaser.Game(config);
  Ads.init();
}

document.addEventListener('DOMContentLoaded', showMenu);
