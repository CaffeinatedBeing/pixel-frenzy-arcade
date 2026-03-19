import Phaser from 'phaser';
import { COLORS } from '../../shared/constants';
import { Storage } from '../../shared/storage';
import { Haptics } from '../../shared/haptics';

interface WhipType {
  id: string;
  name: string;
  color: number;
  price: number;
  unlocked?: boolean;
}

const WHIP_TYPES: readonly WhipType[] = [
  { id: 'classic', name: 'Classic Leather', color: 0x8b4513, price: 0, unlocked: true },
  { id: 'golden', name: 'Golden Whip', color: 0xffd700, price: 50 },
  { id: 'fire', name: 'Fire Whip', color: 0xff4500, price: 100 },
  { id: 'electric', name: 'Thunder Whip', color: 0x00bfff, price: 200 },
  { id: 'neon', name: 'Neon Whip', color: 0xff00ff, price: 300 },
  { id: 'rainbow', name: 'Rainbow Whip', color: 0xff6b35, price: 500 },
];

export class CrackWhipScene extends Phaser.Scene {
  private whipSegments: Phaser.GameObjects.Arc[] = [];
  private swipeStart: { x: number; y: number; time: number } | null = null;
  private crackCount = 0;
  private crackText!: Phaser.GameObjects.Text;
  private speedText!: Phaser.GameObjects.Text;
  private comboText!: Phaser.GameObjects.Text;
  private bestSpeedText!: Phaser.GameObjects.Text;
  private currentWhip = WHIP_TYPES[0];
  private combo = 0;
  private lastCrackTime = 0;
  private trailGraphics!: Phaser.GameObjects.Graphics;
  private targets: Phaser.GameObjects.Container[] = [];
  private targetScore = 0;
  private targetText!: Phaser.GameObjects.Text;

  constructor() {
    super({ key: 'CrackWhipScene' });
  }

  create() {
    const { width, height } = this.scale;

    this.createBackground(width, height);
    this.trailGraphics = this.add.graphics().setDepth(40);

    this.crackText = this.add.text(width / 2, 50, 'CRACKS: 0', {
      fontSize: '18px',
      fontFamily: '"Press Start 2P", monospace',
      color: '#ffffff',
      stroke: '#000',
      strokeThickness: 4,
    }).setOrigin(0.5).setDepth(100);

    this.speedText = this.add.text(width / 2, 85, '', {
      fontSize: '32px',
      fontFamily: '"Press Start 2P", monospace',
      color: COLORS.accent,
      stroke: '#000',
      strokeThickness: 6,
    }).setOrigin(0.5).setDepth(100).setAlpha(0);

    this.comboText = this.add.text(width / 2, 130, '', {
      fontSize: '14px',
      fontFamily: '"Press Start 2P", monospace',
      color: COLORS.primary,
    }).setOrigin(0.5).setDepth(100).setAlpha(0);

    this.bestSpeedText = this.add.text(width / 2, height - 80, `BEST: ${Storage.getNumber('whip_best_speed', 0)} MPH`, {
      fontSize: '12px',
      fontFamily: '"Press Start 2P", monospace',
      color: COLORS.textMuted,
    }).setOrigin(0.5).setDepth(100);

    this.targetText = this.add.text(width / 2, height - 50, 'TARGETS HIT: 0', {
      fontSize: '12px',
      fontFamily: '"Press Start 2P", monospace',
      color: COLORS.success,
    }).setOrigin(0.5).setDepth(100);

    const hint = this.add.text(width / 2, height / 2, 'SWIPE TO\nCRACK!', {
      fontSize: '28px',
      fontFamily: '"Press Start 2P", monospace',
      color: '#ffffff',
      align: 'center',
      lineSpacing: 10,
      stroke: '#000',
      strokeThickness: 6,
    }).setOrigin(0.5).setDepth(60);

    this.tweens.add({
      targets: hint,
      alpha: 0,
      delay: 2000,
      duration: 500,
    });

    this.loadWhipSelection();
    this.setupInput();
    this.spawnTarget();

    this.time.addEvent({
      delay: 4000,
      callback: () => this.spawnTarget(),
      loop: true,
    });
  }

  private createBackground(width: number, height: number) {
    this.add.rectangle(width / 2, height / 2, width, height, 0x1a0a00);

    for (let i = 0; i < 6; i++) {
      const y = 200 + i * 60;
      this.add.rectangle(width / 2, y, width, 2, 0x3a2a1a, 0.3);
    }

    const vignette = this.add.graphics();
    vignette.fillStyle(0x000000, 0.4);
    vignette.fillRect(0, 0, width, 40);
    vignette.fillRect(0, height - 40, width, 40);
    vignette.setDepth(90);
  }

  private loadWhipSelection() {
    const selectedId = Storage.get('selected_whip') || 'classic';
    this.currentWhip = WHIP_TYPES.find(w => w.id === selectedId) || WHIP_TYPES[0];
  }

  private setupInput() {
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      this.swipeStart = { x: pointer.x, y: pointer.y, time: Date.now() };
    });

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (!this.swipeStart || !pointer.isDown) return;
      this.drawTrail(this.swipeStart.x, this.swipeStart.y, pointer.x, pointer.y);
    });

    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      if (!this.swipeStart) return;

      const dx = pointer.x - this.swipeStart.x;
      const dy = pointer.y - this.swipeStart.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const dt = Date.now() - this.swipeStart.time;

      this.trailGraphics.clear();

      if (dist > 60 && dt < 500) {
        const speed = Math.round((dist / dt) * 1000);
        this.crack(speed, pointer.x, pointer.y, dx, dy);
      }

      this.swipeStart = null;
    });
  }

  private drawTrail(x1: number, y1: number, x2: number, y2: number) {
    this.trailGraphics.clear();
    this.trailGraphics.lineStyle(4, this.currentWhip.color, 0.6);
    this.trailGraphics.beginPath();
    this.trailGraphics.moveTo(x1, y1);

    const midX = (x1 + x2) / 2 + Phaser.Math.Between(-20, 20);
    const midY = (y1 + y2) / 2 + Phaser.Math.Between(-20, 20);
    this.trailGraphics.lineTo(midX, midY);
    this.trailGraphics.lineTo(x2, y2);
    this.trailGraphics.strokePath();
  }

  private crack(speed: number, endX: number, endY: number, dx: number, dy: number) {
    this.crackCount++;
    this.crackText.setText(`CRACKS: ${this.crackCount}`);

    const mph = Math.min(Math.round(speed * 0.6), 999);

    const now = Date.now();
    if (now - this.lastCrackTime < 1500) {
      this.combo++;
    } else {
      this.combo = 1;
    }
    this.lastCrackTime = now;

    if (this.combo > 1) {
      this.comboText.setText(`${this.combo}x COMBO!`);
      this.comboText.setAlpha(1);
      this.tweens.add({
        targets: this.comboText,
        alpha: 0,
        y: this.comboText.y - 20,
        duration: 800,
        onComplete: () => { this.comboText.y = 130; },
      });
    }

    const bestSpeed = Storage.getNumber('whip_best_speed', 0);
    if (mph > bestSpeed) {
      Storage.setNumber('whip_best_speed', mph);
      this.bestSpeedText.setText(`BEST: ${mph} MPH`);
      this.bestSpeedText.setColor(COLORS.accent);
    }

    this.speedText.setText(`${mph} MPH`);
    this.speedText.setAlpha(1);
    this.speedText.setScale(1.5);
    this.tweens.add({
      targets: this.speedText,
      scale: 1,
      duration: 200,
    });
    this.tweens.add({
      targets: this.speedText,
      alpha: 0,
      delay: 800,
      duration: 400,
    });

    Haptics.whipCrack();
    this.cameras.main.shake(100, 0.01 + (mph / 2000));
    this.createWhipEffect(endX, endY, dx, dy);
    this.checkTargetHits(endX, endY);

    if (this.crackCount % 10 === 0) {
      Storage.addCoins(2);
    }
  }

  private createWhipEffect(x: number, y: number, dx: number, dy: number) {
    const color = this.currentWhip.color;
    const angle = Math.atan2(dy, dx);
    const segCount = 12;

    for (let i = 0; i < segCount; i++) {
      const seg = this.add.circle(
        x - dx * (i / segCount) * 0.8,
        y - dy * (i / segCount) * 0.8,
        Phaser.Math.Between(2, 5),
        color,
        1
      ).setDepth(45);

      this.tweens.add({
        targets: seg,
        alpha: 0,
        scale: 0.2,
        x: seg.x + Phaser.Math.Between(-30, 30),
        y: seg.y + Phaser.Math.Between(-30, 30),
        duration: 300 + i * 30,
        onComplete: () => seg.destroy(),
      });
    }

    const flash = this.add.circle(x, y, 20, 0xffffff, 0.8).setDepth(50);
    this.tweens.add({
      targets: flash,
      scale: 3,
      alpha: 0,
      duration: 200,
      onComplete: () => flash.destroy(),
    });

    for (let i = 0; i < 6; i++) {
      const spark = this.add.circle(
        x + Phaser.Math.Between(-10, 10),
        y + Phaser.Math.Between(-10, 10),
        Phaser.Math.Between(1, 3),
        Phaser.Math.Between(0, 1) ? 0xffffff : color
      ).setDepth(50);

      const sparkAngle = angle + Phaser.Math.FloatBetween(-0.8, 0.8);
      const sparkDist = Phaser.Math.Between(40, 100);
      this.tweens.add({
        targets: spark,
        x: spark.x + Math.cos(sparkAngle) * sparkDist,
        y: spark.y + Math.sin(sparkAngle) * sparkDist,
        alpha: 0,
        duration: 400,
        onComplete: () => spark.destroy(),
      });
    }
  }

  private spawnTarget() {
    const { width, height } = this.scale;
    const x = Phaser.Math.Between(60, width - 60);
    const y = Phaser.Math.Between(180, height - 150);

    const container = this.add.container(x, y).setDepth(30);

    const ring3 = this.add.circle(0, 0, 30, 0x0044cc, 0.8);
    const ring2 = this.add.circle(0, 0, 20, 0xcc0000, 0.8);
    const ring1 = this.add.circle(0, 0, 10, 0xffd60a, 0.9);

    container.add([ring3, ring2, ring1]);
    container.setScale(0);

    this.tweens.add({
      targets: container,
      scale: 1,
      duration: 300,
      ease: 'Back.easeOut',
    });

    this.tweens.add({
      targets: container,
      scale: 0,
      delay: 3500,
      duration: 200,
      onComplete: () => {
        this.targets = this.targets.filter(t => t !== container);
        container.destroy();
      },
    });

    this.targets.push(container);
  }

  private checkTargetHits(x: number, y: number) {
    for (const target of [...this.targets]) {
      const dist = Phaser.Math.Distance.Between(x, y, target.x, target.y);
      if (dist < 35) {
        this.targetScore++;
        this.targetText.setText(`TARGETS HIT: ${this.targetScore}`);
        Storage.addCoins(3);

        for (let i = 0; i < 10; i++) {
          const p = this.add.circle(
            target.x + Phaser.Math.Between(-5, 5),
            target.y + Phaser.Math.Between(-5, 5),
            Phaser.Math.Between(2, 6),
            Phaser.Math.RND.pick([0xff0000, 0xffd700, 0x00ff00, 0xffffff])
          ).setDepth(50);

          this.tweens.add({
            targets: p,
            x: p.x + Phaser.Math.Between(-80, 80),
            y: p.y + Phaser.Math.Between(-80, 80),
            alpha: 0,
            duration: 500,
            onComplete: () => p.destroy(),
          });
        }

        const hitText = this.add.text(target.x, target.y, '+3 🪙', {
          fontSize: '16px',
          fontFamily: '"Press Start 2P", monospace',
          color: COLORS.accent,
        }).setOrigin(0.5).setDepth(100);

        this.tweens.add({
          targets: hitText,
          y: hitText.y - 50,
          alpha: 0,
          duration: 600,
          onComplete: () => hitText.destroy(),
        });

        Haptics.notification('SUCCESS');
        this.targets = this.targets.filter(t => t !== target);
        target.destroy();
      }
    }
  }
}

export function createCrackWhipConfig(parent: string): Phaser.Types.Core.GameConfig {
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
    scene: CrackWhipScene,
    backgroundColor: '#1a0a00',
  };
}
