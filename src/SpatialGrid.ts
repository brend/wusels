import { Position } from "./components";

class Cell<T> {
  public readonly items: T[] = [];
}

export class SpatialGrid<T> {
  private readonly cells: Cell<T & { position: Position }>[] = [];
  private readonly cellsPerRow: number;
  private readonly rowCount: number;

  constructor(
    width: number,
    height: number,
    cellSize: number,
    items: Array<T & { position: { x: number; y: number } }>,
  ) {
    this.cellsPerRow = Math.ceil(width / cellSize);
    this.rowCount = Math.ceil(height / cellSize);
    const cellCount = this.rowCount * this.cellsPerRow;

    for (let i = 0; i < cellCount; ++i) {
      this.cells.push(new Cell());
    }
    for (const item of items) {
      const gridX = Math.floor(item.position.x / cellSize);
      const gridY = Math.floor(item.position.y / cellSize);
      this.cells[gridX + gridY * this.cellsPerRow].items.push(item);
    }
  }

  get(gridX: number, gridY: number): Array<T & { position: Position }> {
    if (
      gridX < 0 ||
      gridX >= this.cellsPerRow ||
      gridY < 0 ||
      gridY >= this.rowCount
    ) {
      return [];
    }
    return this.cells[gridX + gridY * this.cellsPerRow].items;
  }
}
