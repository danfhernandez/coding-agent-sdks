/**
 * Calculates the factorial of a non-negative integer using an iterative approach.
 * Throws an error when the input is negative or not an integer.
 */
export function factorial(n: number): number {
  if (!Number.isInteger(n)) {
    throw new TypeError("factorial: input must be an integer")
  }

  if (n < 0) {
    throw new RangeError("factorial: input must be non-negative")
  }

  let result = 1
  for (let i = 2; i <= n; i += 1) {
    result *= i
  }

  return result
}
