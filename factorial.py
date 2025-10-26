"""Factorial utility.

Provides a single function `factorial(n)` that returns n! for a
non-negative integer n. Implemented iteratively to avoid recursion limits.
"""

from typing import Union


def factorial(n: Union[int, bool]) -> int:
    """Return n! for a non-negative integer n.

    Args:
        n: Non-negative integer.

    Returns:
        The factorial of n as an integer.

    Raises:
        TypeError: If n is not an integer.
        ValueError: If n is negative.
    """

    # Reject booleans explicitly since bool is a subclass of int in Python.
    if isinstance(n, bool) or not isinstance(n, int):
        raise TypeError("n must be an integer")
    if n < 0:
        raise ValueError("n must be non-negative")

    result = 1
    for i in range(2, n + 1):
        result *= i
    return result


__all__ = ["factorial"]

