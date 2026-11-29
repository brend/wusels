import { Sprite, World, type Entity, type Scene } from "@waldrumpus/orb";
import { Goal, Position, Predator, Prey } from "./components";

const MAX_SENSOR_DISTANCE = 20;
const PREY_SPEED = 40;
const PREDATOR_SPEED = 20;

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
    this.moveWuselsAwayFromPredator(dt, predatorPosition);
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
  ): void {
    this.world.each([Position, Prey], (_, position) => {
      const d = distance(position, predatorPosition!);
      if (d <= MAX_SENSOR_DISTANCE) {
        const flightVector = new Position(
          position.x - predatorPosition!.x,
          position.y - predatorPosition!.y,
        );
        const scaledFlightVector = normalize(flightVector);
        position.x += scaledFlightVector.x * PREY_SPEED * dt;
        position.y += scaledFlightVector.y * PREY_SPEED * dt;
      }
    });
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
