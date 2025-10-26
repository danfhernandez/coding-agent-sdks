"""Core factorial implementation."""

import operator
from typing import Any


def factorial(n: Any) -> int:
    """Return n! for a non-negative integer n.

    Args:
        n: Value implementing ``__index__`` whose integer value is non-negative.

    Returns:
        The factorial of n as an integer.

    Raises:
        TypeError: If n cannot be losslessly converted to an integer or is a bool.
        ValueError: If n is negative.
    """

    if isinstance(n, bool):
        raise TypeError("n must be an integer-like value, not bool")

    try:
        integer_n = operator.index(n)
    except TypeError as exc:
        raise TypeError("n must be an integer-like value") from exc

    if integer_n < 0:
        raise ValueError("n must be non-negative")

    result = 1
    for i in range(2, integer_n + 1):
        result *= i
    return result


__all__ = ["factorial"]

