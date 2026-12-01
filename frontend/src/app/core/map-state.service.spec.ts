import { TestBed } from '@angular/core/testing';
import { MapState } from './map-state.service';

describe('MapState', () => {
  let store: MapState;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    store = TestBed.inject(MapState);
  });

  function findCell(type: number): { row: number; col: number } {
    const grid = store.grid();
    for (let r = 0; r < grid.length; r++) {
      for (let c = 0; c < grid[r].length; c++) {
        if (grid[r][c] === type) {
          return { row: r, col: c };
        }
      }
    }
    throw new Error(`No cell type found${type}`);
  }

  it('should load the default map', () => {
    expect(store.grid().length).toBeGreaterThan(0);
  });

  it('should destroy a destructible cell', () => {
    const target = findCell(2);
    const result = store.destroyCell(target.row, target.col);
    expect(result).toBe(true);
    expect(store.grid()[target.row][target.col]).toBe(0);
  });

  it('should not destroy an indestructible wall', () => {
    const target = findCell(1);
    const result = store.destroyCell(target.row, target.col);
    expect(result).toBe(false);
  });

  it('should report walkable and non-walkable cells correctly', () => {
    const empty = findCell(0);
    const wall = findCell(1);
    expect(store.isWalkable(empty.row, empty.col)).toBe(true);
    expect(store.isWalkable(wall.row, wall.col)).toBe(false);
  });
});