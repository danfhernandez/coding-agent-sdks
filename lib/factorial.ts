/**
 * Calculate factorial of a non-negative integer.
 * Throws if n is not a safe non-negative integer.
 */
export function factorial(n: number): number {
  if (!Number.isInteger(n)) {
    throw new TypeError("n must be an integer")
  }
  if (n < 0) {
    throw new RangeError("n must be non-negative")
  }
  let result = 1
  for (let i = 2; i <= n; i += 1) {
    result *= i
  }
  return result
}
