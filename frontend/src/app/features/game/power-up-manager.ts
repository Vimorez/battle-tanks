import { GameMap } from '../../core/map.model';

export interface PowerUpPosition {
  row: number;
  col: number;
  id: string;
}

export class PowerUpManager {
  private position: PowerUpPosition | null = null;

  get current(): PowerUpPosition | null {
    return this.position;
  }

  setSpawned(row: number, col: number, id: string): void {
    this.position = { row, col, id };
  }

  clear(): void {
    this.position = null;
  }

  isAt(row: number, col: number): boolean {
    return this.position !== null && this.position.row === row && this.position.col === col;
  }

  pickRandomEmptyCell(grid: GameMap): { row: number; col: number } | null {
    const emptyCells: { row: number; col: number }[] = [];
    grid.forEach((rowCells, r) => {
      rowCells.forEach((cell, c) => {
        if (cell === 0) {
          emptyCells.push({ row: r, col: c });
        }
      });
    });

    if (emptyCells.length === 0) {
      return null;
    }

    return emptyCells[Math.floor(Math.random() * emptyCells.length)];
  }
}