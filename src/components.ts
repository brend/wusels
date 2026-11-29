export class Position {
  constructor(
    public x = 0,
    public y = 0,
  ) {}
}

export class Prey {}

export class Predator {}

export class Goal {
  constructor(public position: Position) {}
}
