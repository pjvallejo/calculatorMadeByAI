#!/usr/bin/env python3
"""
Safe CLI calculator supporting arithmetic expressions, parentheses, and common math functions.

Usage examples:
  python3 calculator.py "2 + 3 * 4"
  python3 calculator.py "sqrt(16) + sin(pi / 2)"
  python3 calculator.py            # start interactive REPL
"""

from __future__ import annotations

import ast
import math
import operator
import sys


_BINARY_OPERATORS = {
    ast.Add: operator.add,
    ast.Sub: operator.sub,
    ast.Mult: operator.mul,
    ast.Div: operator.truediv,
    ast.FloorDiv: operator.floordiv,
    ast.Mod: operator.mod,
    ast.Pow: operator.pow,
}

_UNARY_OPERATORS = {
    ast.UAdd: operator.pos,
    ast.USub: operator.neg,
}

_ALLOWED_CONSTANTS = {
    "pi": math.pi,
    "e": math.e,
    "tau": math.tau,
    "inf": math.inf,
    "nan": math.nan,
}

_ALLOWED_FUNCS = {
    # Trigonometry
    "sin": math.sin,
    "cos": math.cos,
    "tan": math.tan,
    "asin": math.asin,
    "acos": math.acos,
    "atan": math.atan,
    # Exponentials and logs
    "exp": math.exp,
    "log": math.log,      # natural log; log(x, base) also supported
    "log10": math.log10,
    "log2": math.log2,
    # Roots and powers
    "sqrt": math.sqrt,
    "pow": math.pow,
    # Misc
    "fabs": math.fabs,
    "factorial": math.factorial,
    "floor": math.floor,
    "ceil": math.ceil,
    "round": round,
    "degrees": math.degrees,
    "radians": math.radians,
}


class SafeEvaluator:
    """Evaluate math expressions using Python's AST with a restricted feature set."""

    def evaluate(self, expression: str) -> float:
        try:
            parsed = ast.parse(expression, mode="eval")
        except SyntaxError as exc:
            raise ValueError(f"Syntax error: {exc.msg}") from exc
        return self._eval_node(parsed.body)

    def _eval_node(self, node: ast.AST):
        if isinstance(node, ast.Constant):
            if isinstance(node.value, (int, float)):
                return node.value
            raise ValueError("Only numeric constants are allowed")

        if isinstance(node, ast.Num):  # For very old Python ASTs
            return node.n

        if isinstance(node, ast.BinOp):
            operator_fn = _BINARY_OPERATORS.get(type(node.op))
            if operator_fn is None:
                raise ValueError(f"Unsupported binary operator: {type(node.op).__name__}")
            left_value = self._eval_node(node.left)
            right_value = self._eval_node(node.right)
            return operator_fn(left_value, right_value)

        if isinstance(node, ast.UnaryOp):
            operator_fn = _UNARY_OPERATORS.get(type(node.op))
            if operator_fn is None:
                raise ValueError(f"Unsupported unary operator: {type(node.op).__name__}")
            operand_value = self._eval_node(node.operand)
            return operator_fn(operand_value)

        if isinstance(node, ast.Name):
            if node.id in _ALLOWED_CONSTANTS:
                return _ALLOWED_CONSTANTS[node.id]
            raise ValueError(f"Unknown identifier: {node.id}")

        if isinstance(node, ast.Call):
            if isinstance(node.func, ast.Name) and node.func.id in _ALLOWED_FUNCS:
                func = _ALLOWED_FUNCS[node.func.id]
                args = [self._eval_node(arg) for arg in node.args]
                if node.keywords:
                    # Disallow keyword args to keep surface area small
                    raise ValueError("Keyword arguments are not allowed")
                try:
                    return func(*args)
                except Exception as exc:  # noqa: BLE001 - surface math domain errors cleanly
                    raise ValueError(str(exc)) from exc
            raise ValueError("Only whitelisted functions may be called")

        if isinstance(node, ast.Expr):
            return self._eval_node(node.value)

        raise ValueError(f"Unsupported expression element: {type(node).__name__}")


def _format_result(value):
    # Print integers without .0 for nicer UX
    if isinstance(value, float) and value.is_integer():
        return str(int(value))
    return str(value)


def repl():
    evaluator = SafeEvaluator()
    print("Calculator REPL. Type 'help' for help, 'quit' or 'exit' to leave.")
    while True:
        try:
            line = input("calc> ").strip()
        except (EOFError, KeyboardInterrupt):
            print()
            break

        if not line:
            continue
        if line.lower() in {"quit", "exit"}:
            break
        if line.lower() in {"help", "?"}:
            print(
                "Enter arithmetic expressions, e.g. '2+2*3', 'sqrt(9)+sin(pi/2)'.\n"
                "Operators: + - * / // % ** and parentheses ().\n"
                "Constants: pi, e, tau, inf, nan.\n"
                "Functions: " + ", ".join(sorted(_ALLOWED_FUNCS.keys()))
            )
            continue

        try:
            result = evaluator.evaluate(line)
            print(_format_result(result))
        except Exception as exc:  # noqa: BLE001
            print(f"Error: {exc}")


def main(argv: list[str]) -> int:
    if len(argv) > 1:
        expr = " ".join(argv[1:])
        try:
            value = SafeEvaluator().evaluate(expr)
            print(_format_result(value))
            return 0
        except Exception as exc:  # noqa: BLE001
            print(f"Error: {exc}")
            return 2
    else:
        repl()
        return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))

