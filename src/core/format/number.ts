export function sum(values: readonly unknown[]): number {
  return values.reduce<number>((total, value) => total + Number(value || 0), 0);
}

export function average(values: readonly unknown[]): number {
  return values.length ? sum(values) / values.length : 0;
}

export function safeDivide(numerator: number, denominator: number): number {
  return denominator ? numerator / denominator : 0;
}
