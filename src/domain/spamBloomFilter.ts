export class SpamBloomFilter {
  private readonly bitSize: number;
  private readonly hashFunctions: number;
  private bits: Uint8Array;
  public itemCount = 0;

  constructor(bitSize = 8192, hashFunctions = 4) {
    this.bitSize = bitSize;
    this.hashFunctions = hashFunctions;
    this.bits = new Uint8Array(Math.ceil(bitSize / 8));
  }

  add(normalizedNumber: string): void {
    if (!normalizedNumber) return;
    for (let seed = 0; seed < this.hashFunctions; seed++) {
      const idx = this.hash(normalizedNumber, seed);
      this.bits[idx >> 3] |= 1 << (idx & 7);
    }
    this.itemCount++;
  }

  rebuild(numbers: Iterable<string>): void {
    this.bits.fill(0);
    this.itemCount = 0;
    for (const num of numbers) {
      this.add(num);
    }
  }

  mightContain(normalizedNumber: string): boolean {
    if (!normalizedNumber || this.itemCount === 0) return false;
    for (let seed = 0; seed < this.hashFunctions; seed++) {
      const idx = this.hash(normalizedNumber, seed);
      if ((this.bits[idx >> 3] & (1 << (idx & 7))) === 0) {
        return false;
      }
    }
    return true;
  }

  private hash(value: string, seed: number): number {
    let h = (2166136261 ^ Math.imul(seed, 0x5bd1e995)) | 0;
    for (let i = 0; i < value.length; i++) {
      h ^= value.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    h ^= h >>> 13;
    h = Math.imul(h, 0x5bd1e995);
    h ^= h >>> 15;
    return Math.abs(h | 0) % this.bitSize;
  }
}
