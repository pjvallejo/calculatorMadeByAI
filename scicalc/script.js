(function() {
  'use strict';

  const expressionEl = document.getElementById('expression');
  const outputEl = document.getElementById('output');
  const keysEl = document.getElementById('keys');

  const Mode = { Degrees: 'DEG', Radians: 'RAD' };
  let angleMode = Mode.Degrees;
  let memory = 0;
  let lastAnswer = 0;
  let expr = '';

  function updateDisplay() {
    expressionEl.textContent = expr || '';
    outputEl.textContent = formatNumberForDisplay(safePreview(expr));
  }

  function formatNumberForDisplay(value) {
    if (value === '' || value === null || typeof value === 'undefined') return '0';
    if (Number.isNaN(value)) return 'NaN';
    if (!Number.isFinite(value)) return value > 0 ? '∞' : '-∞';
    const abs = Math.abs(value);
    if ((abs !== 0 && (abs < 1e-6 || abs >= 1e9))) {
      return value.toExponential(10).replace(/e\+?/, 'e');
    }
    return String(roundTo(value, 12));
  }

  function roundTo(n, digits) {
    const p = Math.pow(10, digits);
    return Math.round((n + Number.EPSILON) * p) / p;
  }

  function flash(el, cls) {
    el.classList.remove(cls);
    // force reflow
    void el.offsetWidth;
    el.classList.add(cls);
  }

  function insertText(text) {
    if (text === 'ans') {
      expr += String(lastAnswer);
    } else {
      expr += text;
    }
    updateDisplay();
  }

  function clearAll() {
    expr = '';
    updateDisplay();
  }

  function backspace() {
    expr = expr.slice(0, -1);
    updateDisplay();
  }

  function toggleDegRad(btn) {
    angleMode = angleMode === Mode.Degrees ? Mode.Radians : Mode.Degrees;
    btn.textContent = angleMode;
    btn.setAttribute('aria-pressed', angleMode === Mode.Degrees ? 'true' : 'false');
    updateDisplay();
  }

  function factorial(n) {
    if (n < 0) return NaN;
    if (n === 0 || n === 1) return 1;
    let res = 1;
    for (let i = 2; i <= Math.floor(n); i++) res *= i;
    return res;
  }

  function toRadians(x) {
    return angleMode === Mode.Degrees ? (x * Math.PI) / 180 : x;
  }

  // Convenience wrappers so we don't have to inject extra parentheses in transform
  const SIN = (x) => Math.sin(toRadians(x));
  const COS = (x) => Math.cos(toRadians(x));
  const TAN = (x) => Math.tan(toRadians(x));
  const LOG10 = (x) => Math.log10(x);
  const LN = (x) => Math.log(x);
  const SQRT = (x) => Math.sqrt(x);

  // Parser-safe evaluation: transform expression to a Math-only function
  function evaluateExpression(text) {
    try {
      const replaced = transform(text);
      // eslint-disable-next-line no-new-func
      const fn = new Function(
        'Math','memory','ans','rand','fact','SIN','COS','TAN','LOG10','LN','SQRT',
        `return (${replaced});`
      );
      const value = fn(Math, memory, lastAnswer, Math.random, factorial, SIN, COS, TAN, LOG10, LN, SQRT);
      return typeof value === 'number' && Number.isFinite(value) ? value : value;
    } catch (e) {
      return NaN;
    }
  }

  function safePreview(text) {
    if (!text) return '';
    const val = evaluateExpression(sanitizeEnds(text));
    return val;
  }

  function sanitizeEnds(text) {
    // Avoid dangling operators at end that cause exceptions in preview
    return text.replace(/[+\-*/^%]+$/,'');
  }

  function transform(text) {
    if (!text) return '0';
    let s = text;
    // Replace unicode operators
    s = s.replace(/[×x]/g, '*').replace(/÷/g, '/').replace(/−/g, '-');
    // Insert implicit multiplication in several common cases
    // number or ) followed by ( or function or constant
    s = s.replace(/(\d|\))(\s*)(?=(\(|sin|cos|tan|log|ln|sqrt|pi|e|ans))/g, '$1*');
    // ) followed by a number/constant
    s = s.replace(/\)(?=(\d|pi|e|ans))/g, ')*');
    // constant or ans followed by (, number, or function
    s = s.replace(/\b(pi|e|ans)\b(\s*)(?=(\(|\d|sin|cos|tan|log|ln|sqrt|pi|e|ans))/g, '$1*');
    // number followed by constant or function
    s = s.replace(/(\d)(?=(pi|e|ans|sin|cos|tan|log|ln|sqrt))/g, '$1*');
    // Constants
    s = s.replace(/\bpi\b/gi, 'Math.PI');
    s = s.replace(/\be\b/g, 'Math.E');
    // Answer
    s = s.replace(/\bans\b/g, '(ans)');
    // Random
    s = s.replace(/\brand\(\)/g, '(rand())');
    // Functions mapped to safe wrappers
    s = s.replace(/\bsin\(/g, 'SIN(');
    s = s.replace(/\bcos\(/g, 'COS(');
    s = s.replace(/\btan\(/g, 'TAN(');
    s = s.replace(/\blog\(/g, 'LOG10(');
    s = s.replace(/\bln\(/g, 'LN(');
    s = s.replace(/\bsqrt\(/g, 'SQRT(');
    // Power operator: replace ^ with JS exponent **
    s = s.replace(/\^/g, '**');
    // Factorial: turn operand! into fact(operand), supporting nested parentheses and repeated !!
    s = replaceFactorials(s);
    // Final safety: allow digits, ops, parentheses, Math., ans, rand, fact, and wrapper names
    if (/[^0-9+\-*/%().,\sA-Za-z_]/.test(s)) {
      throw new Error('Invalid characters');
    }
    return s;
  }

  function replaceFactorials(input) {
    let s = input;
    let idx = 0;
    while ((idx = s.indexOf('!', idx)) !== -1) {
      if (idx === 0) { idx += 1; continue; }
      let end = idx - 1;
      if (s[end] === ')') {
        let depth = 1;
        let j = end - 1;
        for (; j >= 0; j--) {
          const ch = s[j];
          if (ch === ')') depth++;
          else if (ch === '(') {
            depth--;
            if (depth === 0) break;
          }
        }
        if (j < 0) { idx += 1; continue; }
        const start = j;
        const operand = s.slice(start, idx); // includes parentheses
        s = s.slice(0, start) + 'fact' + operand + s.slice(idx + 1);
        idx = start + ('fact' + operand).length;
      } else {
        // Walk back over token characters (letters, digits, underscore, dot)
        let j = end;
        while (j >= 0 && /[A-Za-z0-9_.]/.test(s[j])) j--;
        const start = j + 1;
        const operand = s.slice(start, idx);
        if (!operand) { idx += 1; continue; }
        s = s.slice(0, start) + 'fact(' + operand + ')' + s.slice(idx + 1);
        idx = start + ('fact(' + operand + ')').length;
      }
    }
    return s;
  }

  function doEvaluate() {
    const text = expr.trim();
    if (!text) return;
    const value = evaluateExpression(text);
    if (Number.isFinite(value)) {
      lastAnswer = value;
      outputEl.textContent = formatNumberForDisplay(value);
      expressionEl.textContent = text + ' =';
      expr = String(value);
      flash(outputEl, 'flash-ok');
    } else {
      outputEl.textContent = 'Error';
      flash(outputEl, 'flash-bad');
    }
  }

  function handleFunction(name) {
    const map = {
      sin: 'sin(',
      cos: 'cos(',
      tan: 'tan(',
      ln: 'ln(',
      log: 'log(',
      sqrt: 'sqrt('
    };
    insertText(map[name] || '');
  }

  function handleMemory(action) {
    switch (action) {
      case 'mc': memory = 0; break;
      case 'mr': insertText(String(memory)); break;
      case 'mplus': memory += Number(safePreview(expr)) || 0; break;
      case 'mminus': memory -= Number(safePreview(expr)) || 0; break;
    }
  }

  keysEl.addEventListener('click', (e) => {
    const target = e.target.closest('button');
    if (!target) return;
    const action = target.getAttribute('data-action');
    const insert = target.getAttribute('data-insert');
    const func = target.getAttribute('data-func');
    const mem = target.getAttribute('data-mem');

    if (action === 'deg-rad') return toggleDegRad(target);
    if (action === 'clear') return clearAll();
    if (action === 'delete') return backspace();
    if (action === 'evaluate') return doEvaluate();
    if (action === 'pow2') return insertText('^2');
    if (action === 'pow3') return insertText('^3');
    if (mem) return handleMemory(mem);
    if (func) return handleFunction(func);
    if (insert) return insertText(insert);
  });

  window.addEventListener('keydown', (e) => {
    // Prevent browser shortcuts from interfering when typing math keys
    const key = e.key;
    if (key === 'Enter' || key === '=') { e.preventDefault(); doEvaluate(); return; }
    if (key === 'Backspace') { e.preventDefault(); backspace(); return; }
    if (key === 'Escape') { e.preventDefault(); clearAll(); return; }
    if (key.toLowerCase() === 'd' && (e.ctrlKey || e.metaKey)) return; // let browser bookmark/dup work
    if (key.toLowerCase() === 'r' && !e.ctrlKey && !e.metaKey) { e.preventDefault(); return; }

    const allowed = '0123456789+-*/%^().!';
    if (allowed.includes(key)) {
      e.preventDefault();
      insertText(key === '*' ? '*' : key);
      return;
    }
    // functions shortcuts
    const map = { s: 'sin(', c: 'cos(', t: 'tan(', l: 'log(', n: 'ln(', q: 'sqrt(', p: 'pi', e: 'e' };
    const lower = key.toLowerCase();
    if (map[lower]) { e.preventDefault(); insertText(map[lower]); return; }
    // Toggle deg/rad with r key
    if (lower === 'd' || lower === 'r') {
      const btn = document.querySelector('[data-action="deg-rad"]');
      if (btn) toggleDegRad(btn);
    }
  });

  updateDisplay();
})();

