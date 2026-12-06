import { clamp } from '../utils/math';

export interface InventoryAddResult {
  added: number;
  rejected: number;
  current: number;
  capacity: number;
  isFull: boolean;
}

export interface InventoryRemoveResult {
  removed: number;
  current: number;
  isEmpty: boolean;
}

export class CharcoalInventory {
  private readonly capacity: number;
  private amount: number;

  constructor(capacity: number, initialAmount = 0) {
    this.capacity = Math.max(0, capacity);
    this.amount = clamp(initialAmount, 0, this.capacity);
  }

  public getAmount(): number {
    return this.amount;
  }

  public getCapacity(): number {
    return this.capacity;
  }

  public getRemainingSpace(): number {
    return Math.max(0, this.capacity - this.amount);
  }

  public isFull(): boolean {
    return this.amount >= this.capacity - 1e-6;
  }

  public isEmpty(): boolean {
    return this.amount <= 1e-6;
  }

  public add(requested: number): InventoryAddResult {
    const safeRequest = Math.max(0, requested);
    const space = this.getRemainingSpace();
    const added = Math.min(safeRequest, space);
    this.amount = clamp(this.amount + added, 0, this.capacity);
    return {
      added,
      rejected: Math.max(0, safeRequest - added),
      current: this.amount,
      capacity: this.capacity,
      isFull: this.isFull(),
    };
  }

  public remove(requested: number): InventoryRemoveResult {
    const safeRequest = Math.max(0, requested);
    const removed = Math.min(safeRequest, this.amount);
    this.amount = clamp(this.amount - removed, 0, this.capacity);
    if (this.amount < 1e-6) {
      this.amount = 0;
    }
    return {
      removed,
      current: this.amount,
      isEmpty: this.isEmpty(),
    };
  }

  public restore(amount: number): void {
    this.amount = Number.isFinite(amount) ? clamp(amount, 0, this.capacity) : 0;
  }
}
