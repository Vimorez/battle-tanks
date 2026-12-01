import { GameMap } from '../../core/map.model';
import { Direction, PlayerStatus } from '../../core/game-player.model';
import { Bullet } from './bullet';

interface Decoration {
  row: number;
  col: number;
  image: string;
  scale: number;
}

export interface RenderPlayer {
  id: string;
  row: number;
  col: number;
  direction: Direction;
  status: PlayerStatus;
}

export interface ForegroundState {
  players: RenderPlayer[];
  explodingCells: Map<string, number>;
  bullets: Bullet[];
  powerUp: { row: number; col: number } | null;
}

export class GameRenderer {
  private readonly cellSize = 64;
  private readonly lavaTile = 128;
  private readonly decorations: Decoration[] = [
    { row: 3, col: 3, image: 'Lich_shadow1', scale: 2.2 },
    { row: 5, col: 7, image: 'block4', scale: 1.6 }
  ];

  constructor(
    private backgroundCtx: CanvasRenderingContext2D,
    private foregroundCtx: CanvasRenderingContext2D,
    private canvasWidth: number,
    private canvasHeight: number,
    private images: Record<string, HTMLImageElement>
  ) {}

  drawBackground(grid: GameMap, cellVariant: Map<string, number>): void {
    const ctx = this.backgroundCtx;
    const size = this.cellSize;

    ctx.clearRect(0, 0, this.canvasWidth, this.canvasHeight);

    const lavaImg = this.images['lava'];
    for (let y = 0; y < this.canvasHeight; y += this.lavaTile) {
      for (let x = 0; x < this.canvasWidth; x += this.lavaTile) {
        ctx.drawImage(lavaImg, x, y, this.lavaTile, this.lavaTile);
      }
    }

    const mapWidth = grid[0].length * size;
    const mapHeight = grid.length * size;
    const offsetX = (this.canvasWidth - mapWidth) / 2;
    const offsetY = (this.canvasHeight - mapHeight) / 2;
    ctx.drawImage(this.images['Background'], offsetX, offsetY, mapWidth, mapHeight);

    for (const deco of this.decorations) {
      if (grid[deco.row]?.[deco.col] === 0) {
        this.drawDecoration(ctx, deco, offsetX, offsetY, size);
      }
    }

    grid.forEach((rowCells, r) => {
      rowCells.forEach((cell, c) => {
        if (cell === 0) return;
        const img = this.getBlockImage(r, c, cell, cellVariant);
        ctx.drawImage(img, offsetX + c * size, offsetY + r * size, size, size);
      });
    });
  }

  drawForeground(state: ForegroundState, grid: GameMap): void {
    const ctx = this.foregroundCtx;
    const size = this.cellSize;
    const { players, explodingCells, bullets, powerUp } = state;

    ctx.clearRect(0, 0, this.canvasWidth, this.canvasHeight);

    const mapWidth = grid[0].length * size;
    const mapHeight = grid.length * size;
    const offsetX = (this.canvasWidth - mapWidth) / 2;
    const offsetY = (this.canvasHeight - mapHeight) / 2;

    for (const bullet of bullets) {
      this.drawBullet(ctx, bullet, offsetX, offsetY, size);
    }

        explodingCells.forEach((frame, key) => {
      const [explosionRow, explosionCol] = key.split('-').map(Number);
      const explosionImg = frame === 0 ? this.images['explosion1'] : this.images['explosion2'];
      ctx.drawImage(
        explosionImg,
        offsetX + explosionCol * size - 6,
        offsetY + explosionRow * size - 6,
        size + 12,
        size + 12
      );
    });

    if (powerUp) {
      this.drawPowerUp(ctx, powerUp, offsetX, offsetY, size);
    }

    for (const player of players) {
      this.drawTank(ctx, player, offsetX, offsetY, size);
    }
  }

  private drawTank(ctx: CanvasRenderingContext2D, player: RenderPlayer, offsetX: number, offsetY: number, size: number): void {
    const tankImg = this.getTankImage(player.direction);
    const tankSize = size * 1.35;
    const x = offsetX + player.col * size + size / 2 - tankSize / 2;
    const y = offsetY + player.row * size + size / 2 - tankSize / 2;

    ctx.save();
    if (player.status === 'dead') {
      ctx.globalAlpha = 0.5;
    }
    ctx.drawImage(tankImg, x, y, tankSize, tankSize);
    ctx.restore();

    if (player.status === 'dead') {
      ctx.save();
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = '#e74c3c';
      ctx.fillRect(x, y, tankSize, tankSize);
      ctx.restore();
    }
  }

  private drawBullet(ctx: CanvasRenderingContext2D, bullet: Bullet, offsetX: number, offsetY: number, size: number): void {
    const img = this.getBulletImage(bullet.direction);
    const x = offsetX + bullet.col * size + size / 2;
    const y = offsetY + bullet.row * size + size / 2;
    const bulletSize = size * 0.4;

    ctx.drawImage(img, x - bulletSize / 2, y - bulletSize / 2, bulletSize, bulletSize);
  }

  private drawPowerUp(ctx: CanvasRenderingContext2D, powerUp: { row: number; col: number }, offsetX: number, offsetY: number, size: number): void {
    const centerX = offsetX + powerUp.col * size + size / 2;
    const centerY = offsetY + powerUp.row * size + size / 2;
    const radius = size * 0.3;

    ctx.save();
    ctx.fillStyle = '#facc15';
    ctx.shadowColor = '#facc15';
    ctx.shadowBlur = 15;
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawDecoration(ctx: CanvasRenderingContext2D, deco: Decoration, offsetX: number, offsetY: number, size: number): void {
    const img = this.images[deco.image];
    const aspect = img.naturalWidth / img.naturalHeight;
    const drawHeight = size * deco.scale;
    const drawWidth = drawHeight * aspect;

    const cellCenterX = offsetX + deco.col * size + size / 2;
    const cellCenterY = offsetY + deco.row * size + size / 2;

    ctx.drawImage(img, cellCenterX - drawWidth / 2, cellCenterY - drawHeight / 2, drawWidth, drawHeight);
  }

  private getBulletImage(direction: Direction): HTMLImageElement {
    switch (direction) {
      case 'up': return this.images['bullet1'];
      case 'left': return this.images['bullet2'];
      case 'right': return this.images['bullet3'];
      case 'down': return this.images['bullet4'];
    }
  }

  private getBlockImage(row: number, col: number, type: number, cellVariant: Map<string, number>): HTMLImageElement {
  if (type === 1) {
    return this.images['block3'];
  }
  return this.images['block1'];
}

  private getTankImage(direction: Direction): HTMLImageElement {
    switch (direction) {
      case 'down': return this.images['tank1'];
      case 'right': return this.images['tank2'];
      case 'up': return this.images['tank3'];
      case 'left': return this.images['tank4'];
    }
  }
}