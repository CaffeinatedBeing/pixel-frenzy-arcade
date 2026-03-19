import Phaser from 'phaser';
import { COLORS } from '../../shared/constants';
import { Storage } from '../../shared/storage';
import { Ads } from '../../shared/ads';
import { Haptics } from '../../shared/haptics';

const BLOCK_HEIGHT = 32;
const INITIAL_WIDTH = 200;
const BASE_SPEED = 150;

export class TowerStackScene extends Phaser.Scene {
  private stack: { block: Phaser.GameObjects.Rectangle; width: number }[] = [];
  private movingBlock!: Phaser.GameObjects.Rectangle;
  private movingWidth = INITIAL_WIDTH;
  private movingDirection = 1;
  private movingSpeed = BASE_SPEED;
  private isPlaying = false;
  private score = 0;
  private scoreText!: Phaser.GameObjects.Text;
  private highScoreText!: Phaser.GameObjects.Text;
  private perfectStreak = 0;
  private perfectText!: Phaser.GameObjects.Text;
  private cameraOffset = 0;
  private blockContainer!: Phaser.GameObjects.Container;
  private bgStars: Phaser.GameObjects.Arc[] = [];

  constructor() {
    super({ key: 'TowerStackScene' });
  }

  create() {
    const { width, height } = this.scale;

    this.createBackground(width, height);
    this.blockContainer = this.add.container(0, 0).setDepth(10);

    this.scoreText = this.add.text(width / 2, 50, '0', {
      fontSize: '48px',
      fontFamily: '"Press Start 2P", monospace',
      color: '#ffffff',
      stroke: '#000',
      strokeThickness: 6,
    }).setOrigin(0.5).setDepth(100);

    this.highScoreText = this.add.text(width / 2, 100, '', {
      fontSize: '14px',
      fontFamily: '"Press Start 2P", monospace',
      color: COLORS.accent,
    }).setOrigin(0.5).setDepth(100);

    this.perfectText = this.add.text(width / 2, height / 2 - 50, '', {
      fontSize: '20px',
      fontFamily: '"Press Start 2P", monospace',
      color: COLORS.accent,
      stroke: '#000',
      strokeThickness: 4,
    }).setOrigin(0.5).setDepth(100).setAlpha(0);

    this.showStartScreen(width, height);

    this.input.on('pointerdown', () => this.handleTap());
    this.input.keyboard?.on('keydown-SPACE', () => this.handleTap());
  }

  private createBackground(width: number, height: number) {
    const bg = this.add.graphics().setDepth(0);
    bg.fillGradientStyle(0x0a0a2e, 0x0a0a2e, 0x1a0a3e, 0x1a0a3e);
    bg.fillRect(0, 0, width, height);

    for (let i = 0; i < 50; i++) {
      const star = this.add.circle(
        Phaser.Math.Between(0, width),
        Phaser.Math.Between(0, height),
        Phaser.Math.Between(1, 2),
        0xffffff,
        Phaser.Math.FloatBetween(0.2, 0.8)
      ).setDepth(1);
      this.bgStars.push(star);
    }
  }

  private showStartScreen(width: number, height: number) {
    const overlay = this.add.container(0, 0).setDepth(200);

    const title = this.add.text(width / 2, height / 3, 'TOWER\nSTACK', {
      fontSize: '38px',
      fontFamily: '"Press Start 2P", monospace',
      color: COLORS.secondary,
      stroke: '#000',
      strokeThickness: 8,
      align: 'center',
      lineSpacing: 12,
    }).setOrigin(0.5);

    const tap = this.add.text(width / 2, height / 2 + 40, 'TAP TO START', {
      fontSize: '16px',
      fontFamily: '"Press Start 2P", monospace',
      color: '#ffffff',
    }).setOrigin(0.5);

    this.tweens.add({
      targets: tap,
      alpha: 0.3,
      duration: 600,
      yoyo: true,
      repeat: -1,
    });

    const hs = Storage.getHighScore('tower-stack');
    if (hs > 0) {
      overlay.add(this.add.text(width / 2, height / 2 + 80, `BEST: ${hs}`, {
        fontSize: '14px',
        fontFamily: '"Press Start 2P", monospace',
        color: COLORS.accent,
      }).setOrigin(0.5));
    }

    overlay.add([title, tap]);
    (this as any)._startOverlay = overlay;
  }

  private getBlockColor(index: number): number {
    const colors = [
      0xff2d55, 0xff6b35, 0xffd60a, 0x00e676,
      0x00bcd4, 0x7c4dff, 0xff4081, 0xff9100,
      0x76ff03, 0x18ffff, 0xea80fc, 0xff6e40,
    ];
    return colors[index % colors.length];
  }

  private startGame() {
    this.isPlaying = true;
    this.score = 0;
    this.perfectStreak = 0;
    this.movingWidth = INITIAL_WIDTH;
    this.movingSpeed = BASE_SPEED;
    this.cameraOffset = 0;
    this.scoreText.setText('0');
    this.stack = [];

    (this as any)._startOverlay?.destroy();
    (this as any)._deathOverlay?.destroy();

    this.blockContainer.removeAll(true);

    const { width, height } = this.scale;

    const baseY = height - 60;
    const base = this.add.rectangle(width / 2, baseY, INITIAL_WIDTH, BLOCK_HEIGHT, this.getBlockColor(0));
    base.setStrokeStyle(2, 0xffffff, 0.3);
    this.blockContainer.add(base);
    this.stack.push({ block: base, width: INITIAL_WIDTH });

    this.highScoreText.setText(`BEST: ${Storage.getHighScore('tower-stack')}`);

    this.spawnMovingBlock();
  }

  private spawnMovingBlock() {
    const { width, height } = this.scale;
    const topBlock = this.stack[this.stack.length - 1];
    const y = height - 60 - this.stack.length * BLOCK_HEIGHT + this.cameraOffset;

    this.movingBlock = this.add.rectangle(
      -this.movingWidth / 2,
      y,
      this.movingWidth,
      BLOCK_HEIGHT,
      this.getBlockColor(this.stack.length)
    );
    this.movingBlock.setStrokeStyle(2, 0xffffff, 0.3);
    this.blockContainer.add(this.movingBlock);
    this.movingDirection = 1;
  }

  private handleTap() {
    if (!this.isPlaying) {
      this.startGame();
      return;
    }

    this.placeBlock();
  }

  private placeBlock() {
    const topBlock = this.stack[this.stack.length - 1];
    const topX = topBlock.block.x;
    const currentX = this.movingBlock.x;

    const overlap = this.movingWidth - Math.abs(currentX - topX);

    if (overlap <= 0) {
      this.gameOver();
      return;
    }

    const perfectThreshold = 8;
    const isPerfect = Math.abs(currentX - topX) < perfectThreshold;

    if (isPerfect) {
      this.perfectStreak++;
      this.movingBlock.x = topX;

      if (this.perfectStreak >= 2) {
        this.movingWidth = Math.min(this.movingWidth + 4, INITIAL_WIDTH);
        this.showPerfect();
      }

      Haptics.notification('SUCCESS');
    } else {
      this.perfectStreak = 0;

      const cutWidth = this.movingWidth - overlap;
      const cutX = currentX > topX
        ? currentX + overlap / 2
        : currentX - overlap / 2;

      const cutPiece = this.add.rectangle(cutX, this.movingBlock.y, cutWidth, BLOCK_HEIGHT,
        this.getBlockColor(this.stack.length), 0.7);
      this.blockContainer.add(cutPiece);

      this.tweens.add({
        targets: cutPiece,
        y: cutPiece.y + 400,
        alpha: 0,
        rotation: Phaser.Math.FloatBetween(-0.5, 0.5),
        duration: 600,
        onComplete: () => cutPiece.destroy(),
      });

      this.movingWidth = overlap;
      const newX = currentX > topX
        ? currentX - cutWidth / 2
        : currentX + cutWidth / 2;
      this.movingBlock.x = newX;
      this.movingBlock.width = overlap;
      this.movingBlock.setDisplaySize(overlap, BLOCK_HEIGHT);

      Haptics.light();
    }

    this.score++;
    this.scoreText.setText(String(this.score));
    this.stack.push({ block: this.movingBlock, width: this.movingWidth });

    this.movingSpeed = BASE_SPEED + this.score * 3;

    if (this.score % 5 === 0) {
      Storage.addCoins(1);
    }

    if (this.stack.length > 10) {
      this.cameraOffset += BLOCK_HEIGHT;
      this.tweens.add({
        targets: this.blockContainer,
        y: this.cameraOffset,
        duration: 200,
        ease: 'Sine.easeOut',
      });
    }

    this.spawnMovingBlock();
  }

  private showPerfect() {
    const texts = ['PERFECT!', 'AMAZING!', 'INCREDIBLE!', 'GODLIKE!', 'UNSTOPPABLE!'];
    const idx = Math.min(this.perfectStreak - 2, texts.length - 1);

    this.perfectText.setText(texts[idx]);
    this.perfectText.setAlpha(1);
    this.perfectText.setScale(1.5);

    this.tweens.add({
      targets: this.perfectText,
      scale: 1,
      duration: 200,
    });
    this.tweens.add({
      targets: this.perfectText,
      alpha: 0,
      delay: 600,
      duration: 400,
    });

    this.cameras.main.flash(100, 255, 215, 0, false, undefined, this);
  }

  private gameOver() {
    this.isPlaying = false;

    Haptics.heavy();

    this.tweens.add({
      targets: this.movingBlock,
      y: this.movingBlock.y + 500,
      alpha: 0,
      rotation: 0.3,
      duration: 500,
    });

    Storage.setHighScore('tower-stack', this.score);
    Storage.incrementGamesPlayed();
    Ads.onGameOver();

    this.cameras.main.shake(200, 0.015);
    this.time.delayedCall(600, () => this.showDeathScreen());
  }

  private showDeathScreen() {
    const { width, height } = this.scale;
    const overlay = this.add.container(0, 0).setDepth(200);

    overlay.add(this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.7));

    overlay.add(this.add.text(width / 2, height / 3 - 20, 'GAME OVER', {
      fontSize: '28px',
      fontFamily: '"Press Start 2P", monospace',
      color: COLORS.primary,
      stroke: '#000',
      strokeThickness: 4,
    }).setOrigin(0.5));

    overlay.add(this.add.text(width / 2, height / 2 - 30, `HEIGHT: ${this.score}`, {
      fontSize: '20px',
      fontFamily: '"Press Start 2P", monospace',
      color: '#ffffff',
    }).setOrigin(0.5));

    const best = Storage.getHighScore('tower-stack');
    overlay.add(this.add.text(width / 2, height / 2 + 10, `BEST: ${best}`, {
      fontSize: '14px',
      fontFamily: '"Press Start 2P", monospace',
      color: COLORS.accent,
    }).setOrigin(0.5));

    const tapRestart = this.add.text(width / 2, height / 2 + 80, 'TAP TO RETRY', {
      fontSize: '14px',
      fontFamily: '"Press Start 2P", monospace',
      color: '#ffffff',
    }).setOrigin(0.5);
    this.tweens.add({ targets: tapRestart, alpha: 0.3, duration: 600, yoyo: true, repeat: -1 });
    overlay.add(tapRestart);

    const watchAd = this.add.text(width / 2, height / 2 + 130, '🎬 WATCH AD +5 COINS', {
      fontSize: '12px',
      fontFamily: '"Press Start 2P", monospace',
      color: COLORS.success,
      backgroundColor: '#1a1a3e',
      padding: { x: 12, y: 8 },
    }).setOrigin(0.5).setInteractive();

    watchAd.on('pointerdown', async (e: any) => {
      e.stopPropagation?.();
      const watched = await Ads.showRewardedVideo();
      if (watched) {
        Storage.addCoins(5);
        watchAd.setText('✅ +5 COINS!');
        Haptics.notification('SUCCESS');
      }
    });
    overlay.add(watchAd);

    (this as any)._deathOverlay = overlay;
  }

  update(_time: number, delta: number) {
    if (!this.isPlaying || !this.movingBlock) return;

    const { width } = this.scale;
    const halfW = this.movingWidth / 2;

    this.movingBlock.x += this.movingDirection * this.movingSpeed * (delta / 1000);

    if (this.movingBlock.x + halfW > width) {
      this.movingDirection = -1;
    } else if (this.movingBlock.x - halfW < 0) {
      this.movingDirection = 1;
    }
  }
}

export function createTowerStackConfig(parent: string): Phaser.Types.Core.GameConfig {
  return {
    type: Phaser.AUTO,
    parent,
    width: 400,
    height: 700,
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    physics: {
      default: 'arcade',
      arcade: { debug: false },
    },
    scene: TowerStackScene,
    backgroundColor: '#0a0a2e',
  };
}
