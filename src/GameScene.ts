import { Sprite, World, type Entity, type Scene } from "@waldrumpus/orb";
import { Goal, Position, Predator, Prey } from "./components";
import { SpatialGrid } from "./SpatialGrid";

const SENSING_RADIUS = 20;
const PREY_SPEED = 40;
const PREDATOR_SPEED = 20;
const REPULSION_RADIUS = 12;
const REPULSION_FORCE = 8;

export class GameScene implements Scene {
  private elapsed = 0;
  private readonly world = new World();

  constructor(
    private readonly width: number,
    private readonly height: number,
  ) {
    for (let i = 0; i < 1000; ++i) {
      this.createWusel();
    }
    this.createKnurpser();
  }

  private createWusel(): Entity {
    return this.world.create(
      new Sprite("assets/wusel.png"),
      new Position(Math.random() * this.width, Math.random() * this.height),
      new Prey(),
    );
  }

  private createKnurpser(): Entity {
    return this.world.create(
      new Sprite("assets/knurpser.png"),
      new Position(Math.random() * this.width, Math.random() * this.height),
      new Predator(),
    );
  }

  update(dt: number): void {
    this.elapsed += dt;
    this.movePredator(dt);
    const predatorPosition = this.getPredatorPosition();
    const { nonfleeingWusels } = this.moveWuselsAwayFromPredator(
      dt,
      predatorPosition,
    );
    const grid = new SpatialGrid(
      this.width,
      this.height,
      REPULSION_RADIUS,
      nonfleeingWusels,
    );
    this.wuselsRepulse(dt, nonfleeingWusels, grid);
  }

  private wuselsRepulse(
    dt: number,
    nonfleeingWusels: { e: Entity; position: Position }[],
    grid: SpatialGrid<{ e: Entity }>,
  ) {
    for (const { e, position } of nonfleeingWusels) {
      for (const neighbor of this.getNeighbors(grid, position)) {
        if (neighbor.e === e) {
          continue;
        }
        if (distance(position, neighbor.position) <= REPULSION_RADIUS) {
          const repulsionVector = new Position(
            position.x - neighbor.position.x,
            position.y - neighbor.position.y,
          );
          const normalizedRepulsionVector = normalize(repulsionVector);
          position.x += normalizedRepulsionVector.x * REPULSION_FORCE * dt;
          position.y += normalizedRepulsionVector.y * REPULSION_FORCE * dt;
        }
      }
    }
  }

  private getNeighbors(
    grid: SpatialGrid<{ e: Entity }>,
    position: Position,
  ): Array<{ e: Entity; position: Position }> {
    const neighbors: Array<{ e: Entity; position: Position }> = [];

    for (let y = -1; y <= 1; ++y) {
      for (let x = -1; x <= 1; ++x) {
        const ns = grid.get(
          Math.floor(position.x / REPULSION_RADIUS) + x,
          Math.floor(position.y / REPULSION_RADIUS) + y,
        );
        neighbors.push(...ns);
      }
    }

    return neighbors;
  }

  private movePredator(dt: number): void {
    this.world.each([Position, Goal, Predator], (_, position, goal) => {
      const { x: tx, y: ty } = goal.position;
      const vector = new Position(tx - position.x, ty - position.y);
      const normalizedMovementVector = normalize(vector);
      position.x += normalizedMovementVector.x * PREDATOR_SPEED * dt;
      position.y += normalizedMovementVector.y * PREDATOR_SPEED * dt;
    });
  }

  private moveWuselsAwayFromPredator(
    dt: number,
    predatorPosition: Position,
  ): { nonfleeingWusels: Array<{ e: Entity; position: Position }> } {
    const nonfleeingWusels: Array<{ e: Entity; position: Position }> = [];

    this.world.each([Position, Prey], (e, position) => {
      const d = distance(position, predatorPosition!);
      if (d <= SENSING_RADIUS) {
        const flightVector = new Position(
          position.x - predatorPosition!.x,
          position.y - predatorPosition!.y,
        );
        const scaledFlightVector = normalize(flightVector);
        position.x += scaledFlightVector.x * PREY_SPEED * dt;
        position.y += scaledFlightVector.y * PREY_SPEED * dt;
      } else {
        nonfleeingWusels.push({ e, position });
      }

      position.x = clamp(position.x, 0, this.width - 1);
      position.y = clamp(position.y, 0, this.height - 1);
    });

    return { nonfleeingWusels };
  }

  private getPredatorPosition(): Position {
    const predator = this.getPredator();
    return this.world.get(predator, Position)!;
  }

  private getPredator(): Entity {
    let predator: Entity | undefined;

    this.world.each([Predator], (e) => {
      predator = e;
      return World.BREAK;
    });

    if (predator) {
      return predator;
    } else {
      throw new Error("could not find predator");
    }
  }

  render(ctx: CanvasRenderingContext2D): void {
    this.world.each([Sprite, Position], (_, sprite, position) => {
      sprite.render(ctx, position);
    });
  }

  onPointerDown(x: number, y: number): void {
    const predator = this.getPredator();
    this.world.remove(predator, Goal);
    this.world.add(predator, new Goal(new Position(x, y)));
  }
}

function distance(a: Position, b: Position): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.hypot(dx, dy);
}

function normalize(p: Position): Position {
  const length = Math.hypot(p.x, p.y);
  if (length === 0) {
    return p;
  }
  return new Position(p.x / length, p.y / length);
}

function clamp(x: number, min: number, max: number): number {
  return x < min ? min : x > max ? max : x;
}
