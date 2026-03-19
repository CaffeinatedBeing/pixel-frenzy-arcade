import Phaser from 'phaser';
import { COLORS } from '../../shared/constants';
import { Storage } from '../../shared/storage';
import { Ads } from '../../shared/ads';
import { Haptics } from '../../shared/haptics';

const GRAVITY = 800;
const FLAP_VELOCITY = -300;
const PIPE_SPEED = -200;
const PIPE_GAP = 150;
const PIPE_INTERVAL = 1800;
const BIRD_X = 80;

export class FloppyBirdScene extends Phaser.Scene {
  private bird!: Phaser.GameObjects.Rectangle;
  private birdVisuals!: Phaser.GameObjects.Container;
  private wing!: Phaser.GameObjects.Triangle;
  private pipes: Phaser.GameObjects.Rectangle[] = [];
  private scoreText!: Phaser.GameObjects.Text;
  private highScoreText!: Phaser.GameObjects.Text;
  private score = 0;
  private isAlive = false;
  private graceTimer = 0;
  private pipeTimer?: Phaser.Time.TimerEvent;
  private ground!: Phaser.GameObjects.Rectangle;
  private passedPipes = new Set<Phaser.GameObjects.Rectangle>();

  constructor() {
    super({ key: 'FloppyBirdScene' });
  }

  create() {
    const { width, height } = this.scale;

    this.createBackground(width, height);

    this.ground = this.add.rectangle(width / 2, height - 30, width, 60, 0x2d5a1e);
    this.physics.add.existing(this.ground, true);

    this.createBird(height);

    this.scoreText = this.add.text(width / 2, 60, '0', {
      fontSize: '48px',
      fontFamily: '"Press Start 2P", monospace',
      color: '#ffffff',
      stroke: '#000000',
      strokeThickness: 6,
    }).setOrigin(0.5).setDepth(100);

    this.highScoreText = this.add.text(width / 2, 110, '', {
      fontSize: '14px',
      fontFamily: 'monospace',
      color: COLORS.accent,
    }).setOrigin(0.5).setDepth(100);

    this.showStartScreen(width, height);

    this.input.on('pointerdown', () => this.flap());
    this.input.keyboard?.on('keydown-SPACE', () => this.flap());
  }

  private createBackground(width: number, height: number) {
    this.add.rectangle(width / 2, height / 2, width, height, 0x1a1a3e);

    for (let i = 0; i < 40; i++) {
      const x = Phaser.Math.Between(0, width);
      const y = Phaser.Math.Between(0, height - 100);
      const size = Phaser.Math.Between(1, 3);
      const star = this.add.circle(x, y, size, 0xffffff, Phaser.Math.FloatBetween(0.3, 1));
      this.tweens.add({
        targets: star,
        alpha: Phaser.Math.FloatBetween(0.1, 0.5),
        duration: Phaser.Math.Between(1000, 3000),
        yoyo: true,
        repeat: -1,
      });
    }

    for (let i = 0; i < 5; i++) {
      const bx = Phaser.Math.Between(0, width);
      const by = Phaser.Math.Between(40, height / 3);
      this.add.ellipse(bx, by, Phaser.Math.Between(60, 120), 30, 0x2a2a5e, 0.4);
    }
  }

  private createBird(height: number) {
    // Physics hitbox — standalone, NOT inside a container
    this.bird = this.add.rectangle(BIRD_X, height / 2, 34, 26, 0xffd60a, 0);
    this.physics.add.existing(this.bird);
    const body = this.bird.body as Phaser.Physics.Arcade.Body;
    body.setGravityY(GRAVITY);
    body.setSize(28, 20);
    body.setCollideWorldBounds(false);
    body.allowGravity = false;

    // Visual container — follows the physics body in update()
    this.birdVisuals = this.add.container(BIRD_X, height / 2).setDepth(50);
    const bodyRect = this.add.rectangle(0, 0, 34, 26, 0xffd60a).setStrokeStyle(2, 0xff8c00);
    this.wing = this.add.triangle(-2, -2, 0, 0, -12, 8, 0, 12, 0xffaa00);
    const eye = this.add.circle(10, -4, 4, 0xffffff);
    const pupil = this.add.circle(12, -4, 2, 0x000000);
    const beak = this.add.triangle(20, 2, 0, 0, 10, 4, 0, 8, 0xff6b35);
    this.birdVisuals.add([this.wing, bodyRect, eye, pupil, beak]);

    this.tweens.add({
      targets: this.birdVisuals,
      y: height / 2 + 15,
      duration: 800,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  private showStartScreen(width: number, height: number) {
    const overlay = this.add.container(0, 0).setDepth(200);

    const title = this.add.text(width / 2, height / 3, 'FLOPPY\nBIRD', {
      fontSize: '42px',
      fontFamily: '"Press Start 2P", monospace',
      color: COLORS.accent,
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

    const hs = Storage.getHighScore('floppy-bird');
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

  private flap() {
    if (!this.isAlive) {
      this.startGame();
      return;
    }

    const body = this.bird.body as Phaser.Physics.Arcade.Body;
    body.setVelocityY(FLAP_VELOCITY);
    Haptics.light();

    this.tweens.add({
      targets: this.wing,
      y: -10,
      duration: 80,
      yoyo: true,
    });
  }

  private startGame() {
    this.isAlive = true;
    this.score = 0;
    this.graceTimer = 400;
    this.scoreText.setText('0');
    this.passedPipes.clear();

    (this as any)._startOverlay?.destroy();
    (this as any)._deathOverlay?.destroy();

    this.tweens.killTweensOf(this.birdVisuals);

    // Reset bird position to center
    this.bird.y = this.scale.height / 2;
    this.birdVisuals.y = this.scale.height / 2;

    const body = this.bird.body as Phaser.Physics.Arcade.Body;
    body.reset(BIRD_X, this.scale.height / 2);
    body.allowGravity = true;
    body.setVelocityY(FLAP_VELOCITY);

    this.pipes.forEach(p => p.destroy());
    this.pipes = [];

    this.pipeTimer = this.time.addEvent({
      delay: PIPE_INTERVAL,
      callback: () => this.spawnPipes(),
      loop: true,
    });

    this.time.delayedCall(600, () => this.spawnPipes());

    this.highScoreText.setText(`BEST: ${Storage.getHighScore('floppy-bird')}`);
  }

  private spawnPipes() {
    if (!this.isAlive) return;

    const { width, height } = this.scale;
    const groundY = height - 60;
    const minY = 100;
    const maxY = groundY - PIPE_GAP - 80;
    const gapY = Phaser.Math.Between(minY, maxY);

    const topPipe = this.add.rectangle(width + 30, gapY / 2, 56, gapY, 0x00cc44);
    topPipe.setStrokeStyle(3, 0x009933);
    this.physics.add.existing(topPipe, false);
    (topPipe.body as Phaser.Physics.Arcade.Body).setVelocityX(PIPE_SPEED);
    (topPipe.body as Phaser.Physics.Arcade.Body).allowGravity = false;
    (topPipe.body as Phaser.Physics.Arcade.Body).setImmovable(true);

    const capTop = this.add.rectangle(width + 30, gapY - 2, 64, 20, 0x00aa33);
    capTop.setStrokeStyle(2, 0x008822);
    this.physics.add.existing(capTop, false);
    (capTop.body as Phaser.Physics.Arcade.Body).setVelocityX(PIPE_SPEED);
    (capTop.body as Phaser.Physics.Arcade.Body).allowGravity = false;

    const bottomY = gapY + PIPE_GAP;
    const bottomH = groundY - bottomY;
    const bottomPipe = this.add.rectangle(width + 30, bottomY + bottomH / 2, 56, bottomH, 0x00cc44);
    bottomPipe.setStrokeStyle(3, 0x009933);
    this.physics.add.existing(bottomPipe, false);
    (bottomPipe.body as Phaser.Physics.Arcade.Body).setVelocityX(PIPE_SPEED);
    (bottomPipe.body as Phaser.Physics.Arcade.Body).allowGravity = false;
    (bottomPipe.body as Phaser.Physics.Arcade.Body).setImmovable(true);

    const capBottom = this.add.rectangle(width + 30, bottomY + 2, 64, 20, 0x00aa33);
    capBottom.setStrokeStyle(2, 0x008822);
    this.physics.add.existing(capBottom, false);
    (capBottom.body as Phaser.Physics.Arcade.Body).setVelocityX(PIPE_SPEED);
    (capBottom.body as Phaser.Physics.Arcade.Body).allowGravity = false;

    this.pipes.push(topPipe, capTop, bottomPipe, capBottom);
    (topPipe as any)._scorePipe = true;
  }

  update(_time: number, delta: number) {
    if (!this.isAlive) return;

    // Sync visuals to physics body
    this.birdVisuals.x = this.bird.x;
    this.birdVisuals.y = this.bird.y;

    const body = this.bird.body as Phaser.Physics.Arcade.Body;
    const rotation = Phaser.Math.Clamp(body.velocity.y / 400, -0.5, 0.8);
    this.birdVisuals.rotation = rotation;

    // Brief grace period after starting so first flap feels right
    if (this.graceTimer > 0) {
      this.graceTimer -= delta;
      return;
    }

    // Boundary death
    if (this.bird.y > this.scale.height - 60 || this.bird.y < -20) {
      this.die();
      return;
    }

    // Pipe collision + scoring
    for (const pipe of this.pipes) {
      const pipeBody = pipe.body as Phaser.Physics.Arcade.Body;
      if (!pipeBody) continue;

      if (this.physics.overlap(this.bird, pipe)) {
        this.die();
        return;
      }

      if ((pipe as any)._scorePipe && !this.passedPipes.has(pipe) &&
          pipe.x + 28 < BIRD_X) {
        this.passedPipes.add(pipe);
        this.score++;
        this.scoreText.setText(String(this.score));
        Haptics.light();

        if (this.score % 5 === 0) {
          Storage.addCoins(1);
        }
      }

      if (pipe.x < -70) {
        pipe.destroy();
      }
    }

    this.pipes = this.pipes.filter(p => p.active);
  }

  private die() {
    if (!this.isAlive) return;
    this.isAlive = false;

    Haptics.heavy();

    this.pipeTimer?.remove();
    this.pipes.forEach(p => {
      const b = p.body as Phaser.Physics.Arcade.Body;
      if (b) b.setVelocityX(0);
    });

    const body = this.bird.body as Phaser.Physics.Arcade.Body;
    body.setVelocityY(-200);
    body.allowGravity = false;

    Storage.setHighScore('floppy-bird', this.score);
    Storage.incrementGamesPlayed();
    Ads.onGameOver();

    this.cameras.main.shake(200, 0.02);

    for (let i = 0; i < 8; i++) {
      const p = this.add.circle(
        this.birdVisuals.x, this.birdVisuals.y,
        Phaser.Math.Between(2, 5), 0xffd60a
      );
      this.tweens.add({
        targets: p,
        x: p.x + Phaser.Math.Between(-60, 60),
        y: p.y + Phaser.Math.Between(-60, 60),
        alpha: 0,
        duration: 400,
        onComplete: () => p.destroy(),
      });
    }

    this.time.delayedCall(800, () => this.showDeathScreen());
  }

  private showDeathScreen() {
    const { width, height } = this.scale;
    const overlay = this.add.container(0, 0).setDepth(200);

    const bg = this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.7);

    const gameOver = this.add.text(width / 2, height / 3 - 20, 'GAME OVER', {
      fontSize: '28px',
      fontFamily: '"Press Start 2P", monospace',
      color: COLORS.primary,
      stroke: '#000',
      strokeThickness: 4,
    }).setOrigin(0.5);

    const scoreLabel = this.add.text(width / 2, height / 2 - 30, `SCORE: ${this.score}`, {
      fontSize: '20px',
      fontFamily: '"Press Start 2P", monospace',
      color: '#ffffff',
    }).setOrigin(0.5);

    const best = Storage.getHighScore('floppy-bird');
    const bestLabel = this.add.text(width / 2, height / 2 + 10, `BEST: ${best}`, {
      fontSize: '14px',
      fontFamily: '"Press Start 2P", monospace',
      color: COLORS.accent,
    }).setOrigin(0.5);

    const tapRestart = this.add.text(width / 2, height / 2 + 80, 'TAP TO RETRY', {
      fontSize: '14px',
      fontFamily: '"Press Start 2P", monospace',
      color: '#ffffff',
    }).setOrigin(0.5);

    this.tweens.add({
      targets: tapRestart,
      alpha: 0.3,
      duration: 600,
      yoyo: true,
      repeat: -1,
    });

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

    overlay.add([bg, gameOver, scoreLabel, bestLabel, tapRestart, watchAd]);
    (this as any)._deathOverlay = overlay;
  }
}

export function createFloppyBirdConfig(parent: string): Phaser.Types.Core.GameConfig {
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
      arcade: { gravity: { x: 0, y: 0 }, debug: false },
    },
    scene: FloppyBirdScene,
    backgroundColor: COLORS.bg,
  };
}
