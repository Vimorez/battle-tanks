export type Direction = 'up' | 'down' | 'left' | 'right';
export type PlayerStatus = 'alive' | 'dead';

export interface GridPosition {
  row: number;
  col: number;
}

export function getStatusFromHealth(health: number): PlayerStatus {
  return health <= 0 ? 'dead' : 'alive';
}

export function applyDirection(position: GridPosition, direction: Direction): GridPosition {
  const newPosition = { ...position };
  if (direction === 'up') newPosition.row -= 1;
  if (direction === 'down') newPosition.row += 1;
  if (direction === 'left') newPosition.col -= 1;
  if (direction === 'right') newPosition.col += 1;
  return newPosition;
}