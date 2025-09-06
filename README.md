## Calculator

A safe, dependency-free CLI calculator that evaluates arithmetic expressions and supports common math functions.

### Usage

- Evaluate an expression:

```bash
python3 calculator.py "2 + 3 * 4"
```

- Use math functions and constants:

```bash
python3 calculator.py "sqrt(16) + sin(pi / 2)"
```

- Interactive REPL:

```bash
python3 calculator.py
```

Then type expressions. Enter `help` for help, `quit` or `exit` to leave.

### Supported features

- Operators: `+`, `-`, `*`, `/`, `//`, `%`, `**` and parentheses `()`
- Constants: `pi`, `e`, `tau`, `inf`, `nan`
- Functions: `sin`, `cos`, `tan`, `asin`, `acos`, `atan`, `exp`, `log`, `log10`, `log2`, `sqrt`, `pow`, `fabs`, `factorial`, `floor`, `ceil`, `round`, `degrees`, `radians`

This calculator uses Python's AST to safely evaluate expressions, allowing only the operators, constants, and functions listed above.

