import { createBullet, advanceBullets } from './bullet';
import { GameMap } from '../../core/map.model';

describe('bullet', () => {
  const grid: GameMap = [
    [1, 1, 1, 1],
    [1, 0, 2, 1],
    [1, 0, 0, 1],
    [1, 1, 1, 1]
  ];

  it('should create a bullet slightly ahead of the shooter', () => {
    const bullet = createBullet(1, 1, 1, 'right');
    expect(bullet.col).toBeGreaterThan(1);
    expect(bullet.row).toBe(1);
  });

  it('should disappear when hitting an indestructible wall', () => {
    const bullet = createBullet(1, 1, 1, 'up');
    let bullets = [bullet];
    for (let i = 0; i < 10; i++) {
      const result = advanceBullets(bullets, grid);
      bullets = result.bullets;
    }
    expect(bullets.length).toBe(0);
  });

  it('should destroy a destructible block and report it', () => {
    let bullets = [createBullet(1, 1, 1, 'right')];
    let destroyed: { row: number; col: number }[] = [];
    for (let i = 0; i < 10 && bullets.length > 0; i++) {
      const result = advanceBullets(bullets, grid);
      bullets = result.bullets;
      destroyed = destroyed.concat(result.destroyedCells);
    }
    expect(destroyed).toContainEqual({ row: 1, col: 2 });
    expect(bullets.length).toBe(0);
  });
});