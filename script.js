(() => {
  "use strict";

  const display = document.getElementById("display");
  const keysContainer = document.querySelector(".keys");

  /**
   * Internal state
   */
  let currentValue = "0";
  let accumulator = null; // number
  let pendingOperator = null; // '+', '−', '×', '÷'
  let justEvaluated = false;

  function updateDisplay(value) {
    display.value = value;
  }

  function inputDigit(digit) {
    if (justEvaluated && pendingOperator === null) {
      currentValue = digit === "." ? "0." : digit;
      justEvaluated = false;
      updateDisplay(currentValue);
      return;
    }

    if (digit === ".") {
      if (!currentValue.includes(".")) {
        currentValue += ".";
      }
    } else {
      currentValue = currentValue === "0" ? digit : currentValue + digit;
    }
    updateDisplay(currentValue);
  }

  function clearAll() {
    currentValue = "0";
    accumulator = null;
    pendingOperator = null;
    justEvaluated = false;
    updateDisplay(currentValue);
  }

  function deleteLast() {
    if (justEvaluated) {
      // After equals, DEL behaves like AC for clarity
      clearAll();
      return;
    }
    if (currentValue.length <= 1 || (currentValue.length === 2 && currentValue.startsWith("-"))) {
      currentValue = "0";
    } else {
      currentValue = currentValue.slice(0, -1);
    }
    updateDisplay(currentValue);
  }

  function percent() {
    const number = parseFloat(currentValue);
    if (!Number.isFinite(number)) return;
    currentValue = String(number / 100);
    updateDisplay(currentValue);
  }

  function performOperation(operator) {
    const number = parseFloat(currentValue);
    if (accumulator === null) {
      accumulator = number;
    } else if (pendingOperator) {
      accumulator = compute(accumulator, number, pendingOperator);
      updateDisplay(String(accumulator));
    }
    pendingOperator = operator;
    currentValue = "0";
    justEvaluated = false;
  }

  function equals() {
    const number = parseFloat(currentValue);
    if (pendingOperator === null && accumulator === null) {
      updateDisplay(currentValue);
      return;
    }
    const result = compute(accumulator ?? number, number, pendingOperator);
    accumulator = null;
    pendingOperator = null;
    currentValue = String(result);
    justEvaluated = true;
    updateDisplay(currentValue);
  }

  function compute(a, b, operator) {
    switch (operator) {
      case "+": return a + b;
      case "−": return a - b;
      case "×": return a * b;
      case "÷": return b === 0 ? NaN : a / b;
      default: return b; // If no operator, return the latest number
    }
  }

  keysContainer.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof HTMLButtonElement)) return;

    const digit = target.getAttribute("data-digit");
    const action = target.getAttribute("data-action");
    const operator = target.getAttribute("data-operator");

    if (digit !== null) {
      inputDigit(digit);
      return;
    }
    if (action === "clear") { clearAll(); return; }
    if (action === "delete") { deleteLast(); return; }
    if (action === "percent") { percent(); return; }
    if (action === "equals") { equals(); return; }
    if (action === "operator" && operator) { performOperation(operator); return; }
  });

  // Keyboard support
  window.addEventListener("keydown", (event) => {
    const { key } = event;
    if (/^[0-9]$/.test(key)) { inputDigit(key); return; }
    if (key === ".") { inputDigit("."); return; }
    if (key === "Escape") { clearAll(); return; }
    if (key === "Backspace") { deleteLast(); return; }
    if (key === "%") { percent(); return; }
    if (key === "Enter" || key === "=") { equals(); return; }
    if (["+", "-", "*", "/"].includes(key)) {
      const opMap = { "+": "+", "-": "−", "*": "×", "/": "÷" };
      performOperation(opMap[key]);
    }
  });

  updateDisplay(currentValue);
})();

"use strict";

const displayElement = document.getElementById("display");
const keysElement = document.getElementById("keys");

const calculatorState = {
  displayValue: "0",
  firstOperand: null,
  operator: null,
  awaitingSecondOperand: false,
  lastOperand: null,
  lastOperator: null,
  error: false,
};

function updateDisplay() {
  displayElement.textContent = calculatorState.displayValue;
}

function resetCalculator() {
  calculatorState.displayValue = "0";
  calculatorState.firstOperand = null;
  calculatorState.operator = null;
  calculatorState.awaitingSecondOperand = false;
  calculatorState.lastOperand = null;
  calculatorState.lastOperator = null;
  calculatorState.error = false;
  updateDisplay();
}

function inputDigit(digit) {
  if (calculatorState.error) {
    resetCalculator();
  }

  if (calculatorState.awaitingSecondOperand) {
    calculatorState.displayValue = String(digit);
    calculatorState.awaitingSecondOperand = false;
  } else {
    const shouldReplace = calculatorState.displayValue === "0";
    calculatorState.displayValue = shouldReplace
      ? String(digit)
      : calculatorState.displayValue + String(digit);
  }
  updateDisplay();
}

function inputDecimal() {
  if (calculatorState.error) {
    resetCalculator();
  }

  if (calculatorState.awaitingSecondOperand) {
    calculatorState.displayValue = "0.";
    calculatorState.awaitingSecondOperand = false;
    updateDisplay();
    return;
  }
  if (!calculatorState.displayValue.includes(".")) {
    calculatorState.displayValue += ".";
    updateDisplay();
  }
}

function toggleSign() {
  if (calculatorState.error) return;
  const value = parseFloat(calculatorState.displayValue);
  if (isNaN(value)) return;
  calculatorState.displayValue = formatNumber(-value);
  updateDisplay();
}

function percent() {
  if (calculatorState.error) return;
  const value = parseFloat(calculatorState.displayValue);
  if (isNaN(value)) return;
  calculatorState.displayValue = formatNumber(value / 100);
  updateDisplay();
}

function backspace() {
  if (calculatorState.error) return;
  if (calculatorState.awaitingSecondOperand) return;
  const current = calculatorState.displayValue;
  if (current.length <= 1) {
    calculatorState.displayValue = "0";
  } else {
    calculatorState.displayValue = current.slice(0, -1);
  }
  updateDisplay();
}

function setOperator(nextOperator) {
  if (calculatorState.error) return;

  const inputValue = parseFloat(calculatorState.displayValue);

  if (calculatorState.operator && calculatorState.awaitingSecondOperand) {
    calculatorState.operator = nextOperator;
    return;
  }

  if (calculatorState.firstOperand == null) {
    calculatorState.firstOperand = inputValue;
  } else if (calculatorState.operator) {
    const result = performCalculation(
      calculatorState.firstOperand,
      inputValue,
      calculatorState.operator
    );
    if (result === null) {
      showError();
      return;
    }
    calculatorState.displayValue = formatNumber(result);
    calculatorState.firstOperand = result;
  }

  calculatorState.awaitingSecondOperand = true;
  calculatorState.operator = nextOperator;
  calculatorState.lastOperand = null;
  calculatorState.lastOperator = null;
  updateDisplay();
}

function equals() {
  if (calculatorState.error) return;

  let first = calculatorState.firstOperand;
  let operator = calculatorState.operator;
  let second = parseFloat(calculatorState.displayValue);

  if (operator == null) {
    // Repeat last operation if available
    if (calculatorState.lastOperator != null && calculatorState.lastOperand != null) {
      first = parseFloat(calculatorState.displayValue);
      operator = calculatorState.lastOperator;
      second = calculatorState.lastOperand;
    } else {
      return;
    }
  } else if (calculatorState.awaitingSecondOperand) {
    // If equals pressed right after an operator, use the same number as second operand
    second = first;
  }

  const result = performCalculation(first, second, operator);
  if (result === null) {
    showError();
    return;
  }

  calculatorState.displayValue = formatNumber(result);
  calculatorState.firstOperand = null;
  calculatorState.operator = null;
  calculatorState.awaitingSecondOperand = false;
  calculatorState.lastOperand = second;
  calculatorState.lastOperator = operator;
  updateDisplay();
}

function performCalculation(a, b, operator) {
  if (!isFinite(a) || !isFinite(b)) return null;
  switch (operator) {
    case "add":
      return a + b;
    case "subtract":
      return a - b;
    case "multiply":
      return a * b;
    case "divide":
      if (b === 0) return null;
      return a / b;
    default:
      return b;
  }
}

function formatNumber(num) {
  if (!isFinite(num)) return "Error";
  // Limit precision to reduce floating point artifacts, then trim trailing zeros
  const rounded = Number.parseFloat(Number(num).toPrecision(12));
  let str = String(rounded);
  if (str.includes(".")) {
    str = str.replace(/\.0+$/, "").replace(/(\.\d*?)0+$/, "$1");
  }
  return str;
}

function showError() {
  calculatorState.displayValue = "Error";
  calculatorState.error = true;
  updateDisplay();
}

keysElement.addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLElement) || !target.classList.contains("key")) {
    return;
  }

  const digit = target.getAttribute("data-digit");
  const action = target.getAttribute("data-action");

  if (digit !== null) {
    inputDigit(digit);
    return;
  }

  switch (action) {
    case "decimal":
      inputDecimal();
      break;
    case "clear":
      resetCalculator();
      break;
    case "sign":
      toggleSign();
      break;
    case "percent":
      percent();
      break;
    case "add":
      setOperator("add");
      break;
    case "subtract":
      setOperator("subtract");
      break;
    case "multiply":
      setOperator("multiply");
      break;
    case "divide":
      setOperator("divide");
      break;
    case "equals":
      equals();
      break;
  }
});

document.addEventListener("keydown", (event) => {
  const key = event.key;
  if (/^\d$/.test(key)) {
    inputDigit(key);
    event.preventDefault();
    return;
  }
  if (key === ".") {
    inputDecimal();
    event.preventDefault();
    return;
  }
  if (key === "+") {
    setOperator("add");
    event.preventDefault();
    return;
  }
  if (key === "-") {
    setOperator("subtract");
    event.preventDefault();
    return;
  }
  if (key === "*" || key.toLowerCase() === "x") {
    setOperator("multiply");
    event.preventDefault();
    return;
  }
  if (key === "/") {
    setOperator("divide");
    event.preventDefault();
    return;
  }
  if (key === "Enter" || key === "=") {
    equals();
    event.preventDefault();
    return;
  }
  if (key === "Escape") {
    resetCalculator();
    event.preventDefault();
    return;
  }
  if (key === "Backspace") {
    backspace();
    event.preventDefault();
    return;
  }
  if (key === "%") {
    percent();
    event.preventDefault();
    return;
  }
});

// Initial paint
updateDisplay();

