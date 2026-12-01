import { Injectable, signal } from '@angular/core';
import { GameMap, DEFAULT_MAP } from './map.model';

@Injectable({ providedIn: 'root' })
export class MapState {
  private readonly _grid = signal<GameMap>(DEFAULT_MAP.map((row) => [...row]));

  readonly grid = this._grid.asReadonly();

  destroyCell(targetRow: number, targetCol: number): boolean {
    const currentGrid = this._grid();
    if (currentGrid[targetRow]?.[targetCol] !== 2) {
      return false;
    }

    this._grid.update((grid) =>
      grid.map((currentRow, rowIndex) =>
        rowIndex === targetRow
          ? currentRow.map((cellValue, colIndex) => (colIndex === targetCol ? 0 : cellValue))
          : currentRow
      )
    );

    return true;
  }

  isWalkable(row: number, col: number): boolean {
    const grid = this._grid();
    if (row < 0 || col < 0 || row >= grid.length || col >= grid[0].length) {
      return false;
    }
    return grid[row][col] === 0;
  }
}