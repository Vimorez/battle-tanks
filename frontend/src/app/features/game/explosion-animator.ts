export class ExplosionAnimator {
  private readonly explodingCells = new Map<string, number>();
  private readonly onChange: () => void;

  constructor(onChange: () => void) {
    this.onChange = onChange;
  }

  get cells(): Map<string, number> {
    return this.explodingCells;
  }

  trigger(row: number, col: number): void {
    const key = `${row}-${col}`;

    this.explodingCells.set(key, 0);
    this.onChange();

    setTimeout(() => {
      this.explodingCells.set(key, 1);
      this.onChange();
    }, 150);

    setTimeout(() => {
      this.explodingCells.delete(key);
      this.onChange();
    }, 300);
  }
}