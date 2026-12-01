import { Direction } from '../../core/game-player.model';
import { GameMap } from '../../core/map.model';

export interface Bullet {
  id: number;
  row: number;
  col: number;
  direction: Direction;
}

export interface BulletTickResult {
  bullets: Bullet[];
  destroyedCells: { row: number; col: number }[];
}

const BULLET_SPEED = 0.25;

export function createBullet(id: number, row: number, col: number, direction: Direction): Bullet {
  let startRow = row;
  let startCol = col;
  if (direction === 'up') startRow -= 0.6;
  if (direction === 'down') startRow += 0.6;
  if (direction === 'left') startCol -= 0.6;
  if (direction === 'right') startCol += 0.6;
  return { id, row: startRow, col: startCol, direction };
}

export function advanceBullets(bullets: Bullet[], grid: GameMap): BulletTickResult {
  const remaining: Bullet[] = [];
  const destroyedCells: { row: number; col: number }[] = [];

  for (const bullet of bullets) {
    let { row, col } = bullet;
    if (bullet.direction === 'up') row -= BULLET_SPEED;
    if (bullet.direction === 'down') row += BULLET_SPEED;
    if (bullet.direction === 'left') col -= BULLET_SPEED;
    if (bullet.direction === 'right') col += BULLET_SPEED;

    const cellRow = Math.round(row);
    const cellCol = Math.round(col);
    const cellValue = grid[cellRow]?.[cellCol];

    if (cellValue === undefined || cellValue === 1) {
      continue;
    }

    if (cellValue === 2) {
      destroyedCells.push({ row: cellRow, col: cellCol });
      continue; 
    }

    remaining.push({ ...bullet, row, col });
  }

  return { bullets: remaining, destroyedCells };
}