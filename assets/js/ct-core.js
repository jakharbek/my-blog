/* =====================================================================================
 * Тренажёр цепного правила — математическое ядро (без DOM).
 *
 * Выражение — дерево: число p/q {t:'n'}, константа e / π {t:'c'}, переменная {t:'x'},
 * сумма {t:'add'}, произведение {t:'mul'}, степень {t:'pow'}, функция {t:'fn'}.
 * Деление a/b хранится как a·b⁻¹, корень — как степень ½, eᵘ — как exp(u).
 *
 *   parse(text)         ввод читателя → дерево (неявное умножение, sin x, sin²x, e^x, √, ², «,»);
 *   simplify / diff     символьное упрощение и производная;
 *   tex / text          запись в TeX (с учётом языка: tg/tan) и обычным текстом;
 *   peel / chainOf      разбор сложной функции на слои: y = F₁(u), u = F₂(v), …;
 *   generate(level)     случайный пример уровня 1–6 с проверкой области определения;
 *   check(problem, …)   сравнение ответа с верным в 12 точках и диагноз типичных ошибок.
 *
 * Верность ответа решает только это ядро: пример от ИИ сначала разбирается parse(),
 * а производную всегда считает diff().
 * ===================================================================================== */
(function (root) {
  'use strict';

  /* ------------------------------ числа p/q ------------------------------ */
  const gcd = (a, b) => {
    a = Math.abs(a);
    b = Math.abs(b);
    while (b) [a, b] = [b, a % b];
    return a || 1;
  };
  function N(p, q) {
    if (q === undefined) q = 1;
    if (q < 0) {
      p = -p;
      q = -q;
    }
    const g = gcd(p, q);
    return { t: 'n', p: p / g, q: q / g };
  }
  const nadd = (a, b) => N(a.p * b.q + b.p * a.q, a.q * b.q);
  const nmul = (a, b) => N(a.p * b.p, a.q * b.q);
  function npowInt(a, k) {
    if (k < 0) return npowInt(N(a.q, a.p), -k);
    let r = N(1);
    for (let i = 0; i < k; i++) r = nmul(r, a);
    return r;
  }
  const isN = (n, p, q) => n.t === 'n' && (p === undefined || (n.p === p && n.q === (q === undefined ? 1 : q)));
  const nval = (n) => n.p / n.q;
  function fromDecimal(s) {
    s = s.replace(',', '.');
    const [i, f = ''] = s.split('.');
    return N(parseInt((i || '0') + f, 10), Math.pow(10, f.length));
  }

  /* ------------------------------ конструкторы ------------------------------ */
  const X = (name) => ({ t: 'x', name: name || 'x' });
  const Cst = (name) => ({ t: 'c', name });
  const add = (...a) => ({ t: 'add', a });
  const mul = (...a) => ({ t: 'mul', a });
  const pow = (b, e) => ({ t: 'pow', b, e: typeof e === 'number' ? N(e) : e });
  const fn = (f, a) => ({ t: 'fn', f, a });
  const neg = (a) => mul(N(-1), a);
  const sub = (a, b) => add(a, neg(b));
  const recip = (a) => pow(a, -1);
  const half = N(1, 2);

  /** Канонический ключ (сумма и произведение — без учёта порядка). */
  function key(n) {
    switch (n.t) {
      case 'n': return n.q === 1 ? String(n.p) : n.p + '/' + n.q;
      case 'c': return '#' + n.name;
      case 'x': return n.name;
      case 'fn': return n.f + '(' + key(n.a) + ')';
      case 'pow': return '(' + key(n.b) + ')^(' + key(n.e) + ')';
      case 'add': return '+[' + n.a.map(key).sort().join(',') + ']';
      case 'mul': return '*[' + n.a.map(key).sort().join(',') + ']';
    }
    return '?';
  }
  function vars(n, set) {
    set = set || new Set();
    if (n.t === 'x') set.add(n.name);
    else if (n.t === 'fn') vars(n.a, set);
    else if (n.t === 'pow') {
      vars(n.b, set);
      vars(n.e, set);
    } else if (n.a && Array.isArray(n.a)) n.a.forEach((c) => vars(c, set));
    return set;
  }
  const dep = (n, v) => vars(n).has(v);
  const isConst = (n) => vars(n).size === 0;
  /** Подставить вместо переменной v выражение r. */
  function subst(n, v, r) {
    switch (n.t) {
      case 'x': return n.name === v ? r : n;
      case 'fn': return fn(n.f, subst(n.a, v, r));
      case 'pow': return pow(subst(n.b, v, r), subst(n.e, v, r));
      case 'add': return add(...n.a.map((c) => subst(c, v, r)));
      case 'mul': return mul(...n.a.map((c) => subst(c, v, r)));
    }
    return n;
  }
  const size = (n) => (n.t === 'fn' ? 1 + size(n.a) : n.t === 'pow' ? 1 + size(n.b) + size(n.e) : n.a && Array.isArray(n.a) ? 1 + n.a.reduce((s, c) => s + size(c), 0) : 1);

  /* ------------------------------ упрощение ------------------------------ */
  const ZERO_AT0 = { sin: 1, tan: 1, arcsin: 1, arctan: 1, tanh: 1 };
  function sfn(f, a) {
    if (f === 'sqrt') return spow(a, half);
    if (a.t === 'n') {
      if (a.p === 0) {
        if (ZERO_AT0[f]) return N(0);
        if (f === 'cos' || f === 'exp') return N(1);
        if (f === 'sigma') return half;
      }
      if (f === 'ln' && isN(a, 1)) return N(0);
    }
    if (f === 'ln' && a.t === 'fn' && a.f === 'exp') return a.a;
    if (f === 'ln' && a.t === 'c' && a.name === 'e') return N(1);
    if (f === 'ln' && a.t === 'pow' && a.b.t === 'c' && a.b.name === 'e') return a.e;
    return fn(f, a);
  }
  function spow(b, e) {
    if (isN(e, 0)) return N(1);
    if (isN(e, 1)) return b;
    if (b.t === 'n') {
      if (isN(b, 1)) return N(1);
      if (b.p === 0 && e.t === 'n' && e.p > 0) return N(0);
      if (e.t === 'n' && e.q === 1 && Math.abs(e.p) <= 12) {
        const r = npowInt(b, e.p);
        if (Math.abs(r.p) < 1e9 && r.q < 1e9) return r;
      }
      if (e.t === 'n' && e.q === 2 && b.q === 1 && b.p > 0) {
        const s = Math.round(Math.sqrt(b.p));
        if (s * s === b.p) return spow(N(s), N(e.p));
      }
    }
    if (b.t === 'c' && b.name === 'e') return sfn('exp', e);
    if (b.t === 'fn' && b.f === 'exp') return sfn('exp', smul([e, b.a]));
    if (b.t === 'pow' && e.t === 'n' && e.q === 1) return spow(b.b, smul([b.e, e]));
    if (b.t === 'pow' && e.t === 'n' && b.e.t === 'n' && b.e.p > 0 && e.p > 0 && b.e.q === 1 && b.e.p % 2 === 1) return spow(b.b, smul([b.e, e]));
    if (b.t === 'mul' && e.t === 'n' && e.q === 1) {
      const k = b.a.filter((f) => f.t === 'n');
      if (k.length) {
        const rest = b.a.filter((f) => f.t !== 'n');
        return smul([spow(k.reduce(nmul, N(1)), e), spow(rest.length === 1 ? rest[0] : mul(...rest), e)]);
      }
    }
    return pow(b, e);
  }
  function smul(list) {
    let c = N(1);
    const fs = [];
    const push = (f) => {
      if (f.t === 'mul') f.a.forEach(push);
      else if (f.t === 'n') c = nmul(c, f);
      else fs.push(f);
    };
    list.forEach(push);
    if (c.p === 0) return N(0);
    const groups = new Map();
    const order = [];
    for (const f of fs) {
      const isExp = f.t === 'fn' && f.f === 'exp';
      const b = isExp ? Cst('e') : f.t === 'pow' ? f.b : f;
      const e = isExp ? f.a : f.t === 'pow' ? f.e : N(1);
      const k = key(b);
      if (!groups.has(k)) {
        groups.set(k, { b, es: [] });
        order.push(k);
      }
      groups.get(k).es.push(e);
    }
    const out = [];
    for (const k of order) {
      const g = groups.get(k);
      const p = spow(g.b, g.es.length === 1 ? g.es[0] : sadd(g.es));
      if (p.t === 'n') c = nmul(c, p);
      else if (p.t === 'mul') p.a.forEach((q) => (q.t === 'n' ? (c = nmul(c, q)) : out.push(q)));
      else out.push(p);
    }
    if (c.p === 0) return N(0);
    if (!out.length) return c;
    if (isN(c, 1) && out.length === 1) return out[0];
    return mul(...(isN(c, 1) ? [] : [c]), ...out);
  }
  function splitCoef(t) {
    if (t.t === 'mul' && t.a[0].t === 'n') return [t.a[0], t.a.length === 2 ? t.a[1] : mul(...t.a.slice(1))];
    return [N(1), t];
  }
  function monoDeg(t) {
    const r = splitCoef(t)[1];
    if (r.t === 'x') return 1;
    if (r.t === 'pow' && r.b.t === 'x' && r.e.t === 'n') return nval(r.e);
    return null;
  }
  function sadd(list) {
    let c = N(0);
    let constAt = -1;
    const terms = new Map();
    const order = [];
    const push = (t) => {
      if (t.t === 'add') t.a.forEach(push);
      else if (t.t === 'n') {
        if (constAt < 0) constAt = order.length;
        c = nadd(c, t);
      }
      else {
        const [k0, rest] = splitCoef(t);
        const kk = key(rest);
        if (!terms.has(kk)) {
          terms.set(kk, { rest, k: N(0) });
          order.push(kk);
        }
        terms.get(kk).k = nadd(terms.get(kk).k, k0);
      }
    };
    list.forEach(push);
    let out = [];
    for (const kk of order) {
      const { rest, k } = terms.get(kk);
      if (k.p !== 0) out.push(smul([k, rest]));
    }
    if (out.length > 1 && out.every((t) => monoDeg(t) !== null)) out = out.slice().sort((a, b) => monoDeg(b) - monoDeg(a));
    if (c.p !== 0) {
      if (constAt === 0 && !out.every((t) => monoDeg(t) !== null)) out.unshift(c);
      else out.push(c);
    }
    // «1 − x²», а не «−x² + 1»: первым — положительное слагаемое
    if (out.length > 1 && negative(out[0])) {
      const k = out.findIndex((t) => !negative(t));
      if (k > 0) out.unshift(out.splice(k, 1)[0]);
    }
    if (!out.length) return N(0);
    if (out.length === 1) return out[0];
    return add(...out);
  }
  function simplify(n) {
    switch (n.t) {
      case 'fn': return sfn(n.f, simplify(n.a));
      case 'pow': return spow(simplify(n.b), simplify(n.e));
      case 'mul': return smul(n.a.map(simplify));
      case 'add': return sadd(n.a.map(simplify));
    }
    return n;
  }
  /** Лёгкая нормализация для предпросмотра ввода: только раскрыть вложенные +/· и свернуть числа-множители. */
  function tidy(n) {
    switch (n.t) {
      case 'fn': return fn(n.f, tidy(n.a));
      case 'pow': return pow(tidy(n.b), tidy(n.e));
      case 'add': {
        const out = [];
        n.a.map(tidy).forEach((c) => (c.t === 'add' ? out.push(...c.a) : out.push(c)));
        return out.length === 1 ? out[0] : add(...out);
      }
      case 'mul': {
        let c = N(1);
        const out = [];
        const push = (f) => (f.t === 'mul' ? f.a.forEach(push) : f.t === 'n' ? (c = nmul(c, f)) : out.push(f));
        n.a.map(tidy).forEach(push);
        if (c.p === 0) return N(0);
        if (!out.length) return c;
        if (isN(c, 1) && out.length === 1) return out[0];
        return mul(...(isN(c, 1) ? [] : [c]), ...out);
      }
    }
    return n;
  }

  /* ------------------------------ производная ------------------------------ */
  /** Производная внешней функции f по её аргументу, в точке u. */
  function dfn(f, u) {
    switch (f) {
      case 'sin': return fn('cos', u);
      case 'cos': return neg(fn('sin', u));
      case 'tan': return pow(fn('cos', u), -2);
      case 'cot': return neg(pow(fn('sin', u), -2));
      case 'exp': return fn('exp', u);
      case 'ln': return recip(u);
      case 'lg': return recip(mul(u, fn('ln', N(10))));
      case 'arcsin': return pow(sub(N(1), pow(u, 2)), N(-1, 2));
      case 'arccos': return neg(pow(sub(N(1), pow(u, 2)), N(-1, 2)));
      case 'arctan': return recip(add(N(1), pow(u, 2)));
      case 'sigma': return mul(fn('sigma', u), sub(N(1), fn('sigma', u)));
      case 'tanh': return sub(N(1), pow(fn('tanh', u), 2));
    }
    throw new Error('dfn ' + f);
  }
  function D(n, v) {
    v = v || 'x';
    if (!dep(n, v)) return N(0);
    switch (n.t) {
      case 'x': return N(1);
      case 'add': return add(...n.a.map((t) => D(t, v)));
      case 'mul': return add(...n.a.map((t, i) => mul(...n.a.map((s, j) => (i === j ? D(s, v) : s)))));
      case 'pow': {
        const { b, e } = n;
        if (!dep(e, v)) return mul(e, pow(b, add(e, N(-1))), D(b, v));
        if (!dep(b, v)) return mul(n, fn('ln', b), D(e, v));
        return mul(n, add(mul(D(e, v), fn('ln', b)), mul(e, D(b, v), recip(b))));
      }
      case 'fn': return mul(dfn(n.f, n.a), D(n.a, v));
    }
    return N(0);
  }
  const diff = (n, v) => simplify(D(n, v));

  /* ------------------------------ вычисление ------------------------------ */
  const sigm = (z) => 1 / (1 + Math.exp(-z));
  const FNV = {
    sin: Math.sin, cos: Math.cos, tan: Math.tan, cot: (z) => 1 / Math.tan(z), exp: Math.exp,
    ln: (z) => (z > 0 ? Math.log(z) : NaN), lg: (z) => (z > 0 ? Math.log10(z) : NaN),
    arcsin: Math.asin, arccos: Math.acos, arctan: Math.atan, sigma: sigm, tanh: Math.tanh,
  };
  function ev(n, env) {
    switch (n.t) {
      case 'n': return n.p / n.q;
      case 'c': return n.name === 'pi' ? Math.PI : Math.E;
      case 'x': return env[n.name] === undefined ? NaN : env[n.name];
      case 'add': return n.a.reduce((s, c) => s + ev(c, env), 0);
      case 'mul': return n.a.reduce((s, c) => s * ev(c, env), 1);
      case 'pow': {
        const b = ev(n.b, env);
        const e = ev(n.e, env);
        if (b < 0 && n.e.t === 'n' && n.e.q !== 1) {
          if (n.e.q % 2 === 0) return NaN;
          const r = Math.pow(-b, e);
          return Math.abs(n.e.p) % 2 ? -r : r;
        }
        if (b === 0 && e < 0) return NaN;
        return Math.pow(b, e);
      }
      case 'fn': return FNV[n.f](ev(n.a, env));
    }
    return NaN;
  }
  const fin = (z) => typeof z === 'number' && isFinite(z);

  /* ------------------------------ TeX ------------------------------ */
  const FN_TEX = {
    sin: '\\sin', cos: '\\cos', arcsin: '\\arcsin', arccos: '\\arccos', ln: '\\ln', sigma: '\\sigma', tanh: '\\tanh',
  };
  const FN_TEX_LANG = {
    en: { tan: '\\tan', cot: '\\cot', arctan: '\\arctan', lg: '\\log_{10}' },
    ru: { tan: '\\operatorname{tg}', cot: '\\operatorname{ctg}', arctan: '\\operatorname{arctg}', lg: '\\lg' },
  };
  const fnTex = (f, lang) => FN_TEX[f] || (FN_TEX_LANG[lang === 'en' ? 'en' : 'ru'] || {})[f] || '\\operatorname{' + f + '}';
  const isSym = (n) => n.t === 'x' || n.t === 'c' || (n.t === 'n' && n.q === 1 && n.p >= 0);
  const numTex = (n) => (n.q === 1 ? String(n.p) : (n.p < 0 ? '-' : '') + '\\frac{' + Math.abs(n.p) + '}{' + n.q + '}');
  const negative = (t) => (t.t === 'n' && t.p < 0) || (t.t === 'mul' && t.a[0].t === 'n' && t.a[0].p < 0);
  function negate(t) {
    if (t.t === 'n') return N(-t.p, t.q);
    const c = N(-t.a[0].p, t.a[0].q);
    const rest = t.a.slice(1);
    if (isN(c, 1)) return rest.length === 1 ? rest[0] : mul(...rest);
    return mul(c, ...rest);
  }
  function makeTex(lang) {
    const T = (n) => {
      switch (n.t) {
        case 'n': return numTex(n);
        case 'c': return n.name === 'pi' ? '\\pi' : 'e';
        case 'x': return n.name;
        case 'add': return addTex(n);
        case 'mul': return mulTex(n.a);
        case 'pow': return n.e.t === 'n' && n.e.p < 0 ? mulTex([n]) : powTex(n);
        case 'fn': return fnApply(n, '');
      }
      return '?';
    };
    const paren = (s) => '\\left(' + s + '\\right)';
    function fnApply(n, sup) {
      if (n.f === 'exp') return 'e^{' + T(n.a) + '}' + (sup ? '' : '');
      const name = fnTex(n.f, lang) + (sup ? '^{' + sup + '}' : '');
      const bare = isSym(n.a) && n.f !== 'sigma';
      return name + (bare ? ' ' + T(n.a) : paren(T(n.a)));
    }
    function baseTex(b) {
      if (isSym(b)) return T(b);
      return paren(T(b));
    }
    function powTex(n) {
      const { b, e } = n;
      if (e.t === 'n' && e.q === 2 && e.p === 1) return '\\sqrt{' + T(b) + '}';
      if (e.t === 'n' && e.q === 3 && e.p === 1) return '\\sqrt[3]{' + T(b) + '}';
      if (b.t === 'fn' && b.f !== 'exp' && e.t === 'n' && e.q === 1 && e.p > 0) return fnApply(b, String(e.p));
      if (b.t === 'fn' && b.f === 'exp') return paren(T(b)) + '^{' + T(e) + '}';
      return baseTex(b) + '^{' + T(e) + '}';
    }
    // в произведении: порядок множителей — константы, степени x, скобки, функции, экспоненты
    function rank(f) {
      if (isConst(f)) return f.t === 'fn' || f.t === 'pow' ? 1.5 : 0;
      if (f.t === 'x' || (f.t === 'pow' && f.b.t === 'x')) return 1;
      if (f.t === 'add') return 4.5;
      if (f.t === 'pow' && f.b.t === 'add') return 2;
      if (f.t === 'pow' && f.e.t === 'n' && f.e.q !== 1) return 3;
      if ((f.t === 'fn' && f.f === 'exp') || (f.t === 'pow' && !isConst(f.e))) return 5;
      return 4;
    }
    function factorTex(f) {
      if (f.t === 'add') return { s: paren(T(f)), open: true };
      if (f.t === 'fn' && f.f !== 'exp') {
        const s = fnApply(f, '');
        return { s, bare: isSym(f.a) && f.f !== 'sigma' };
      }
      if (f.t === 'pow' && f.b.t === 'fn' && f.b.f !== 'exp' && f.e.t === 'n' && f.e.q === 1 && f.e.p > 0) return { s: powTex(f), bare: isSym(f.b.a) && f.b.f !== 'sigma' };
      return { s: T(f), open: false };
    }
    function joinFactors(fs, alone) {
      if (alone && fs.length === 1 && fs[0].t === 'add') return T(fs[0]);
      const sorted = fs.map((f, i) => [f, i]).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map((p) => p[0]);
      let s = '';
      let prevBare = false;
      for (const f of sorted) {
        const ft = factorTex(f);
        if (s) {
          if (prevBare || /^[0-9]/.test(ft.s)) s += ' \\cdot ';
          else if (/^[a-z]/i.test(ft.s) && /[a-z]$/i.test(s)) s += ' ';
        }
        s += ft.s;
        prevBare = !!ft.bare;
      }
      return s;
    }
    function mulTex(list) {
      let c = N(1);
      const num = [];
      const den = [];
      list.forEach((f) => {
        if (f.t === 'n') c = nmul(c, f);
        else if (f.t === 'pow' && f.e.t === 'n' && f.e.p < 0) den.push(spowRaw(f.b, N(-f.e.p, f.e.q)));
        else num.push(f);
      });
      const sign = c.p < 0 ? '-' : '';
      const p = Math.abs(c.p);
      if (!den.length && c.q === 1) {
        if (!num.length) return sign + p;
        const body = joinFactors(num);
        return sign + (p === 1 ? '' : p + (/^[0-9]/.test(body) ? ' \\cdot ' : '')) + body;
      }
      let top = num.length ? joinFactors(num, p === 1) : '';
      top = p === 1 ? top || '1' : top ? p + (/^[0-9]/.test(top) ? ' \\cdot ' : '') + top : String(p);
      let bot = den.length ? joinFactors(den, c.q === 1) : '';
      bot = c.q === 1 ? bot : bot ? c.q + (/^[0-9]/.test(bot) ? ' \\cdot ' : '') + bot : String(c.q);
      return sign + '\\frac{' + top + '}{' + bot + '}';
    }
    const spowRaw = (b, e) => (isN(e, 1) ? b : pow(b, e));
    function addTex(n) {
      let s = '';
      n.a.forEach((t, i) => {
        if (i === 0) s = T(t);
        else if (negative(t)) s += ' - ' + T(negate(t));
        else s += ' + ' + T(t);
      });
      return s;
    }
    return T;
  }
  const TEX = { ru: makeTex('ru'), en: makeTex('en') };
  const tex = (n, lang) => TEX[lang === 'en' ? 'en' : 'ru'](n);

  /* ------------------------------ обычный текст ------------------------------ */
  const FN_TXT = { en: { tan: 'tan', cot: 'cot', arctan: 'arctan' }, ru: { tan: 'tg', cot: 'ctg', arctan: 'arctg' } };
  function text(n, lang) {
    const L = FN_TXT[lang === 'en' ? 'en' : 'ru'];
    const T = (n, ctx) => {
      switch (n.t) {
        case 'n': {
          const s = n.q === 1 ? String(n.p) : n.p + '/' + n.q;
          return (n.q !== 1 && ctx >= 2) || (n.p < 0 && ctx >= 1) ? '(' + s + ')' : s;
        }
        case 'c': return n.name === 'pi' ? 'pi' : 'e';
        case 'x': return n.name;
        case 'add': {
          let s = '';
          n.a.forEach((t, i) => {
            if (i === 0) s = T(t, 0);
            else if (negative(t)) s += ' - ' + T(negate(t), 1);
            else s += ' + ' + T(t, 0);
          });
          return ctx >= 1 ? '(' + s + ')' : s;
        }
        case 'mul': {
          const num = [];
          const den = [];
          n.a.forEach((f) => (f.t === 'pow' && f.e.t === 'n' && f.e.p < 0 ? den.push(isN(f.e, -1) ? f.b : pow(f.b, N(-f.e.p, f.e.q))) : num.push(f)));
          let s;
          if (num.length && num[0].t === 'n' && isN(num[0], -1) && num.length > 1) s = '-' + num.slice(1).map((f) => T(f, 1.5)).join('*');
          else s = num.length ? num.map((f, i) => T(f, i === 0 && f.t === 'n' && f.p < 0 ? 0.5 : 1.5)).join('*') : '1';
          if (den.length) s += '/' + (den.length === 1 ? T(den[0], 2) : '(' + den.map((f) => T(f, 1.5)).join('*') + ')');
          return ctx >= 1.5 || (ctx >= 1 && s[0] === '-') ? '(' + s + ')' : s;
        }
        case 'pow': {
          if (n.e.t === 'n' && n.e.p < 0) return T(mul(n), ctx);
          if (isN(n.e, 1, 2)) return 'sqrt(' + T(n.b, 0) + ')';
          const simple = n.b.t === 'x' || n.b.t === 'c' || (n.b.t === 'n' && n.b.q === 1 && n.b.p >= 0) || (n.b.t === 'fn' && n.b.f !== 'exp');
          const base = simple ? T(n.b, 3) : '(' + T(n.b, 0) + ')';
          const e = n.e.t === 'x' || (n.e.t === 'n' && n.e.q === 1 && n.e.p >= 0) ? T(n.e, 3) : '(' + T(n.e, 0) + ')';
          return base + '^' + e;
        }
        case 'fn':
          if (n.f === 'exp') return n.a.t === 'x' ? 'e^' + n.a.name : 'e^(' + T(n.a, 0) + ')';
          return (L[n.f] || n.f) + '(' + T(n.a, 0) + ')';
      }
      return '?';
    };
    return T(n, 0);
  }

  /* ------------------------------ разбор ввода ------------------------------ */
  const FN_WORDS = {
    sin: 'sin', cos: 'cos', tan: 'tan', tg: 'tan', cot: 'cot', ctg: 'cot', ctan: 'cot', arcsin: 'arcsin', asin: 'arcsin',
    arccos: 'arccos', acos: 'arccos', arctan: 'arctan', arctg: 'arctan', atan: 'arctan', exp: 'exp', ln: 'ln', log: 'ln',
    lg: 'lg', sqrt: 'sqrt', sigma: 'sigma', sigmoid: 'sigma', 'σ': 'sigma', tanh: 'tanh', th: 'tanh',
  };
  const WORDS = Object.keys(FN_WORDS).concat(['pi', 'π', 'e']).sort((a, b) => b.length - a.length);

  class ParseError extends Error {
    constructor(code, pos, info) {
      super(code);
      this.code = code;
      this.pos = pos;
      this.info = info;
    }
  }
  function tokenize(src, allowed) {
    const s = src
      .replace(/[−–—]/g, '-')
      .replace(/[·×⋅∙•]/g, '*')
      .replace(/÷|:/g, '/')
      .replace(/\*\*/g, '^')
      .toLowerCase();
    const out = [];
    let i = 0;
    while (i < s.length) {
      const ch = s[i];
      if (/\s/.test(ch)) {
        i++;
        continue;
      }
      if (/[0-9.,]/.test(ch)) {
        let j = i;
        while (j < s.length && /[0-9]/.test(s[j])) j++;
        if ((s[j] === '.' || s[j] === ',') && /[0-9]/.test(s[j + 1] || '')) {
          j++;
          while (j < s.length && /[0-9]/.test(s[j])) j++;
        } else if (j === i) throw new ParseError('char', i, ch);
        out.push({ k: 'num', v: fromDecimal(s.slice(i, j)), pos: i });
        i = j;
        continue;
      }
      if (ch === '²' || ch === '³') {
        out.push({ k: 'sup', v: ch === '²' ? 2 : 3, pos: i });
        i++;
        continue;
      }
      if ('+-*/^()[]{}'.includes(ch)) {
        out.push({ k: '([{'.includes(ch) ? '(' : ')]}'.includes(ch) ? ')' : ch, pos: i });
        i++;
        continue;
      }
      if (ch === '√') {
        out.push({ k: 'fn', v: 'sqrt', pos: i });
        i++;
        continue;
      }
      if (/[a-zσπ]/.test(ch)) {
        let j = i;
        while (j < s.length && /[a-zσπ]/.test(s[j])) j++;
        const run = s.slice(i, j);
        let p = 0;
        while (p < run.length) {
          const w = WORDS.find((w) => run.startsWith(w, p));
          const v = run[p];
          if (w) {
            if (FN_WORDS[w]) out.push({ k: 'fn', v: FN_WORDS[w], pos: i + p });
            else out.push({ k: 'const', v: w === 'π' ? 'pi' : w, pos: i + p });
            p += w.length;
          } else if (allowed.includes(v)) {
            out.push({ k: 'var', v, pos: i + p });
            p++;
          } else throw new ParseError(/[a-z]/.test(v) && 'uvwxyzt'.includes(v) ? 'var' : 'char', i + p, v);
        }
        i = j;
        continue;
      }
      throw new ParseError('char', i, ch);
    }
    return out;
  }
  /**
   * Разбор ввода. Неявное умножение (2x, 3sin x, (x+1)(x-1)), функция без скобок берёт ближайший
   * множитель (sin 2x = sin(2x)), sin²x / sin^2(x) = (sin x)², e^x = exp(x), ², ³, √, десятичная запятая.
   */
  function parse(src, allowed) {
    allowed = allowed || ['x'];
    if (!String(src).trim()) throw new ParseError('empty', 0);
    const tk = tokenize(String(src), allowed);
    let i = 0;
    const peek = () => tk[i];
    const at = (k) => tk[i] && tk[i].k === k;
    const startsAtom = () => tk[i] && (['num', 'var', 'const', 'fn', '('].includes(tk[i].k));
    const endPos = () => (tk[i] ? tk[i].pos : String(src).length);
    function expr() {
      let a = unary();
      const terms = [a];
      while (at('+') || at('-')) {
        const op = tk[i++].k;
        const b = term();
        terms.push(op === '-' ? neg(b) : b);
      }
      return terms.length === 1 ? terms[0] : add(...terms);
    }
    function term() {
      return termFrom(power());
    }
    function unary() {
      if (at('-')) {
        i++;
        return termNeg();
      }
      if (at('+')) {
        i++;
        return unary();
      }
      return termFrom(power());
    }
    function termNeg() {
      // «-2x^2·sin x»: минус относится ко всему произведению
      if (at('-')) {
        i++;
        return termNeg();
      }
      return neg(termFrom(power()));
    }
    function termFrom(first) {
      const fs = [first];
      for (;;) {
        if (at('*')) {
          i++;
          fs.push(signed(power));
        } else if (at('/')) {
          i++;
          fs.push(recip(signed(power)));
        } else if (startsAtom()) fs.push(power());
        else break;
      }
      return fs.length === 1 ? fs[0] : mul(...fs);
    }
    function signed(f) {
      if (at('-')) {
        i++;
        return neg(signed(f));
      }
      if (at('+')) {
        i++;
        return signed(f);
      }
      return f();
    }
    function exponent() {
      return signed(power);
    }
    function power() {
      const b = postfix();
      if (at('^')) {
        i++;
        if (!tk[i]) throw new ParseError('end', endPos());
        return mkpow(b, exponent());
      }
      return b;
    }
    const mkpow = (b, e) => (b.t === 'c' && b.name === 'e' ? fn('exp', e) : pow(b, e));
    function postfix() {
      let a = atom();
      while (at('sup')) a = mkpow(a, N(tk[i++].v));
      return a;
    }
    function atom() {
      const t = peek();
      if (!t) throw new ParseError('end', endPos());
      if (t.k === 'num') {
        i++;
        return t.v;
      }
      if (t.k === 'var') {
        i++;
        return X(t.v);
      }
      if (t.k === 'const') {
        i++;
        return Cst(t.v);
      }
      if (t.k === '(') {
        i++;
        if (at(')')) throw new ParseError('emptyParen', t.pos);
        const e = expr();
        if (!at(')')) throw new ParseError('paren', t.pos);
        i++;
        return e;
      }
      if (t.k === 'fn') {
        i++;
        let sup = null;
        if (at('^')) {
          i++;
          sup = exponent();
        } else if (at('sup')) sup = N(tk[i++].v);
        let arg;
        if (at('(')) {
          const open = tk[i];
          i++;
          if (at(')')) throw new ParseError('emptyParen', open.pos);
          arg = expr();
          if (!at(')')) throw new ParseError('paren', open.pos);
          i++;
        } else {
          // аргумент без скобок: числа, переменные, константы и их степени — до функции или знака
          const fs = [];
          while (tk[i] && ['num', 'var', 'const'].includes(tk[i].k)) {
            let a = atom();
            while (at('sup')) a = mkpow(a, N(tk[i++].v));
            if (at('^')) {
              i++;
              a = mkpow(a, exponent());
            }
            fs.push(a);
          }
          if (!fs.length) throw new ParseError('arg', t.pos, t.v);
          arg = fs.length === 1 ? fs[0] : mul(...fs);
        }
        let node = t.v === 'sqrt' ? pow(arg, half) : fn(t.v, arg);
        if (sup) node = pow(node, sup);
        return node;
      }
      if (t.k === ')') throw new ParseError('close', t.pos);
      if (t.k === 'sup') throw new ParseError('char', t.pos, t.v === 2 ? '²' : '³');
      throw new ParseError('op', t.pos, t.k);
    }
    const res = expr();
    if (i < tk.length) throw new ParseError(tk[i].k === ')' ? 'close' : 'extra', tk[i].pos);
    return res;
  }

  /* ------------------------------ слои сложной функции ------------------------------ */
  const U = '∘'; // заглушка аргумента слоя
  /** Один слой: E = F(inner), F — функция заглушки U. Возвращает null, если E — «лист» (функция прямо от x). */
  function peel(E, v) {
    v = v || 'x';
    if (!dep(E, v) || E.t === 'x') return null;
    const isV = (n) => n.t === 'x' && n.name === v;
    switch (E.t) {
      case 'fn':
        if (isV(E.a) || !dep(E.a, v)) return null;
        return { F: fn(E.f, X(U)), inner: E.a };
      case 'pow':
        if (dep(E.b, v) && !dep(E.e, v)) {
          if (isV(E.b)) return null;
          return { F: pow(X(U), E.e), inner: E.b };
        }
        if (!dep(E.b, v) && dep(E.e, v)) {
          if (isV(E.e)) return null;
          return { F: pow(E.b, X(U)), inner: E.e };
        }
        return null;
      case 'mul':
      case 'add': {
        const live = E.a.filter((c) => dep(c, v));
        if (live.length !== 1) return null;
        const r = peel(live[0], v);
        if (!r) return null;
        const rest = E.a.map((c) => (c === live[0] ? r.F : c));
        return { F: E.t === 'mul' ? mul(...rest) : add(...rest), inner: r.inner };
      }
    }
    return null;
  }
  const CHAIN_VARS = ['u', 'v', 'w', 'z'];
  /**
   * Цепочка слоёв функции f: links[j] = { F (слой от своей переменной), name, inner (выражение от x), d (производная слоя) },
   * leaf — самая внутренняя функция от x и её производная.
   */
  function chainOf(f) {
    const links = [];
    let E = f;
    let r;
    while (links.length < CHAIN_VARS.length && (r = peel(E))) {
      const name = CHAIN_VARS[links.length];
      const F = simplify(subst(r.F, U, X(name)));
      links.push({ F, name, inner: r.inner, outerVar: links.length ? CHAIN_VARS[links.length - 1] : 'y' });
      E = r.inner;
    }
    links.forEach((l) => (l.d = diff(l.F, l.name)));
    return { links, leaf: E, leafD: diff(E, 'x') };
  }

  /* ------------------------------ точки проверки ------------------------------ */
  function rng(seed) {
    let s = seed >>> 0 || 1;
    return () => {
      s ^= s << 13;
      s >>>= 0;
      s ^= s >>> 17;
      s ^= s << 5;
      s >>>= 0;
      return s / 4294967296;
    };
  }
  const INTERVALS = [[-2, 2], [0.2, 3], [0.1, 1.2], [-3, -0.2], [0.5, 6], [-1, 1], [1.2, 4]];
  /** Точки, где определены функция, её производная и все слои; окружение для каждой точки. */
  function samplePoints(problem, rand, count, lim) {
    count = count || 12;
    lim = lim || { d: 1e5, f: 1e7, u: 1e6 };
    const { f, d, chain } = problem;
    let best = null;
    for (const [lo, hi] of problem.interval ? [problem.interval] : INTERVALS) {
      const pts = [];
      for (let k = 0; k < 60 && pts.length < count; k++) {
        const x = +(lo + (hi - lo) * rand()).toFixed(4);
        const env = { x };
        if (chain) chain.links.forEach((l) => (env[l.name] = ev(l.inner, { x })));
        const fv = ev(f, env);
        const dv = ev(d, env);
        if (!fin(fv) || !fin(dv) || Math.abs(dv) > lim.d || Math.abs(fv) > lim.f) continue;
        if (chain && !chain.links.every((l) => fin(env[l.name]) && Math.abs(env[l.name]) <= lim.u && fin(ev(l.d, env)))) continue;
        if (pts.some((p) => Math.abs(p.x - x) < 1e-3)) continue;
        pts.push(env);
      }
      if (!best || pts.length > best.pts.length) best = { pts, lo, hi };
      if (pts.length >= count) break;
    }
    return best;
  }
  const close = (a, b) => fin(a) && fin(b) && Math.abs(a - b) <= 1e-6 * (1 + Math.abs(a) + Math.abs(b));
  function sameOn(a, b, pts) {
    const va = typeof a === 'function' ? a : (env) => ev(a, env);
    const vb = typeof b === 'function' ? b : (env) => ev(b, env);
    return pts.every((p) => close(va(p), vb(p)));
  }
  /** Постоянное отношение a/b на всех точках (или null). */
  function ratioOn(a, b, pts) {
    let r = null;
    for (const p of pts) {
      const x = ev(a, p);
      const y = ev(b, p);
      if (!fin(x) || !fin(y)) return null;
      if (Math.abs(y) < 1e-9) {
        if (Math.abs(x) > 1e-7) return null;
        continue;
      }
      const q = x / y;
      if (r === null) r = q;
      else if (Math.abs(q - r) > 1e-6 * (1 + Math.abs(r))) return null;
    }
    return r;
  }

  /* ------------------------------ типичные ошибки слоя ------------------------------ */
  /** Неверные «производные» слоя F(u): [выражение, код ошибки]. */
  function wrongLinks(F, v) {
    const u = X(v);
    const out = [];
    // F = a·g(u) + b: ошибки в g
    let a = N(1);
    let g = F;
    if (g.t === 'add') {
      const live = g.a.filter((c) => dep(c, v));
      if (live.length === 1) g = live[0];
    }
    if (g.t === 'mul') {
      const live = g.a.filter((c) => dep(c, v));
      if (live.length === 1) {
        a = g.a.filter((c) => !dep(c, v)).reduce((s, c) => mul(s, c), N(1));
        g = live[0];
      }
    }
    const A = (w, code) => out.push([simplify(mul(a, w)), code]);
    if (g.t === 'pow' && dep(g.b, v) && !dep(g.e, v) && g.b.t === 'x') {
      const n = g.e;
      A(mul(n, pow(u, n)), 'powKeep');
      A(pow(u, add(n, N(-1))), 'powNoN');
      A(mul(n, pow(u, add(n, N(1)))), 'powUp');
      if (isN(n, 1, 2)) {
        A(pow(u, N(-1, 2)), 'sqrtHalf');
        A(mul(half, pow(u, half)), 'powKeep');
      }
      if (n.t === 'n' && n.p < 0) A(mul(N(-n.p, n.q), pow(u, add(n, N(-1)))), 'negPow');
    }
    if (g.t === 'pow' && !dep(g.b, v) && g.e.t === 'x') {
      A(mul(u, pow(g.b, add(u, N(-1)))), 'apowPower');
      A(pow(g.b, u), 'apowNoLn');
    }
    if (g.t === 'fn' && g.a.t === 'x') {
      const f = g.f;
      if (f === 'sin') A(neg(fn('cos', u)), 'sinSign');
      if (f === 'cos') A(fn('sin', u), 'cosSign');
      if (f === 'tan') {
        A(neg(pow(fn('cos', u), -2)), 'tanSign');
        A(pow(fn('sin', u), -2), 'tanCot');
        A(neg(pow(fn('sin', u), -2)), 'tanCot');
      }
      if (f === 'cot') A(pow(fn('sin', u), -2), 'cotSign');
      if (f === 'exp') A(mul(u, fn('exp', add(u, N(-1)))), 'expPower');
      if (f === 'ln') {
        A(fn('ln', u), 'lnSelf');
        A(neg(recip(u)), 'lnSign');
      }
      if (f === 'arctan') {
        A(pow(sub(N(1), pow(u, 2)), N(-1, 2)), 'arcMix');
        A(recip(sub(N(1), pow(u, 2))), 'arctanSign');
        A(neg(recip(add(N(1), pow(u, 2)))), 'arctanSign');
      }
      if (f === 'arcsin') {
        A(recip(add(N(1), pow(u, 2))), 'arcMix');
        A(neg(pow(sub(N(1), pow(u, 2)), N(-1, 2))), 'arcsinSign');
      }
      if (f === 'sigma') {
        A(fn('sigma', u), 'sigmaSelf');
        A(mul(fn('sigma', u), add(N(1), fn('sigma', u))), 'sigmaSign');
        A(pow(fn('sigma', u), 2), 'sigmaSq');
      }
      if (f === 'tanh') {
        A(add(N(1), pow(fn('tanh', u), 2)), 'tanhSign');
        A(fn('tanh', u), 'tanhSelf');
      }
    }
    return out;
  }

  /* ------------------------------ проверка ответа ------------------------------ */
  /**
   * Проверка звена или всего ответа.
   *   kind = 'final' — dy/dx (только x); kind = 'link', j — производная слоя j (его переменная и x);
   *   kind = 'leaf' — производная самой внутренней функции по x.
   * Возвращает { ok, code, info, at } — код ошибки для подсказки и точку для сравнения.
   */
  function check(problem, input, kind, j) {
    const ch = problem.chain;
    const allowed = kind === 'final' || kind === 'leaf' ? ['x'] : ['x', ch.links[j].name];
    let user;
    try {
      user = parse(input, allowed.concat(kind === 'link' ? CHAIN_VARS : []));
    } catch (e) {
      if (e instanceof ParseError) return { ok: false, code: 'parse', err: e };
      throw e;
    }
    const pts = problem.points;
    let ref;
    if (kind === 'final') ref = problem.d;
    else if (kind === 'leaf') ref = ch.leafD;
    else ref = ch.links[j].d;
    const uv = (env) => ev(user, env);
    if (sameOn(uv, ref, pts)) {
      const used = vars(user);
      const note = kind === 'link' && !used.has(ch.links[j].name) && used.has('x') ? 'inX' : null;
      return { ok: true, user, note };
    }
    const res = { ok: false, user, code: 'wrong' };
    const p0 = pickPoint(pts);
    res.at = { x: p0.x, user: uv(p0), ref: ev(ref, p0), env: p0 };
    if (pts.some((p) => !fin(uv(p)))) res.code = 'domain';
    const r = ratioOn(user, ref, pts);
    const userVars = vars(user);
    if (kind === 'link') {
      const L = ch.links[j];
      // производная слоя в точке x вместо его аргумента
      if (userVars.has('x') && !userVars.has(L.name) && sameOn(uv, (env) => ev(L.d, Object.assign({}, env, { [L.name]: env.x })), pts)) return Object.assign(res, { code: 'atX' });
      for (const [w, code] of wrongLinks(L.F, L.name)) if (sameOn(uv, w, pts)) return Object.assign(res, { code });
      // в звено вписали и следующие множители
      const restProd = (env) => ch.links.slice(j + 1).reduce((s, l) => s * ev(l.d, env), 1) * ev(ch.leafD, env);
      if (sameOn(uv, (env) => ev(L.d, env) * restProd(env), pts)) return Object.assign(res, { code: 'tooMuch' });
    }
    if (kind === 'final' && ch.links.length) {
      const fac = ch.links.map((l) => (env) => ev(l.d, env)).concat([(env) => ev(ch.leafD, env)]);
      const n = fac.length;
      const prod = (skip, env) => fac.reduce((s, f, i) => (skip & (1 << i) ? s : s * f(env)), 1);
      // забытые множители
      for (let mask = 1; mask < (1 << n) - 1; mask++) {
        if (sameOn(uv, (env) => prod(mask, env), pts)) {
          const miss = [];
          for (let i = 0; i < n; i++) if (mask & (1 << i)) miss.push(i);
          return Object.assign(res, { code: 'missing', miss });
        }
      }
      // ошибка в одном звене
      for (let i = 0; i < ch.links.length; i++) {
        const L = ch.links[i];
        const others = (env) => prod(1 << i, env);
        if (sameOn(uv, (env) => ev(L.d, Object.assign({}, env, { [L.name]: env.x })) * others(env), pts)) return Object.assign(res, { code: 'atXFinal', link: i });
        for (const [w, code] of wrongLinks(L.F, L.name)) if (sameOn(uv, (env) => ev(w, env) * others(env), pts)) return Object.assign(res, { code, link: i });
      }
      // производная внешней функции, взятая от производной внутренней: F′(g′(x))
      if (ch.links.length === 1) {
        const L = ch.links[0];
        if (sameOn(uv, (env) => ev(L.d, Object.assign({}, env, { [L.name]: ev(ch.leafD, env) })), pts)) return Object.assign(res, { code: 'compose' });
      }
    }
    if (r !== null && Math.abs(r + 1) < 1e-6) return Object.assign(res, { code: 'sign' });
    if (r !== null && Math.abs(r) > 1e-9) return Object.assign(res, { code: 'factor', ratio: r });
    if (userVars.has('x') === false && isConst(user) && !isConst(ref)) res.code = res.code === 'domain' ? res.code : 'constant';
    return res;
  }
  function pickPoint(pts) {
    const nice = [1, 0.5, 2, 0, -1, 1.5, 0.25, 3];
    for (const v of nice) {
      const p = pts.find((q) => Math.abs(q.x - v) < 1e-9);
      if (p) return p;
    }
    return pts[0];
  }
  /** Окружение в «красивой» точке, если она лежит в области определения. */
  function nicePoint(problem) {
    const ch = problem.chain;
    for (const x of [1, 0.5, 2, 0, -1, 1.5, 0.25, 3, -0.5]) {
      const env = { x };
      if (ch) ch.links.forEach((l) => (env[l.name] = ev(l.inner, { x })));
      if (fin(ev(problem.f, env)) && fin(ev(problem.d, env)) && (!ch || ch.links.every((l) => fin(env[l.name])))) return env;
    }
    return null;
  }

  /* ------------------------------ генератор ------------------------------ */
  const pick = (r, list) => list[Math.floor(r() * list.length)];
  const pickW = (r, items) => {
    const tot = items.reduce((s, it) => s + it[1], 0);
    let z = r() * tot;
    for (const it of items) if ((z -= it[1]) <= 0) return it[0];
    return items[items.length - 1][0];
  };
  const x = X('x');
  const lin = (a, b) => add(mul(a, x), b);
  /** Внешние слои: имя → [семейство, F(u)]. */
  const OUTER = {
    sq: ['pow', (u) => pow(u, 2)],
    cube: ['pow', (u) => pow(u, 3)],
    p4: ['pow', (u) => pow(u, 4)],
    p5: ['pow', (u) => pow(u, 5)],
    inv: ['pow', (u) => pow(u, -1)],
    inv2: ['pow', (u) => pow(u, -2)],
    sqrt: ['root', (u) => pow(u, half)],
    sin: ['trig', (u) => fn('sin', u)],
    cos: ['trig', (u) => fn('cos', u)],
    tan: ['trig', (u) => fn('tan', u)],
    exp: ['exp', (u) => fn('exp', u)],
    a2: ['exp', (u) => pow(N(2), u)],
    a3: ['exp', (u) => pow(N(3), u)],
    ln: ['log', (u) => fn('ln', u)],
    atan: ['arc', (u) => fn('arctan', u)],
    asin: ['arc', (u) => fn('arcsin', u)],
    sigma: ['ml', (u) => fn('sigma', u)],
    tanh: ['ml', (u) => fn('tanh', u)],
    softplus: ['ml', (u) => fn('ln', add(N(1), fn('exp', u)))],
    gauss: ['exp', (u) => fn('exp', mul(N(-1, 2), pow(u, 2)))],
    k3sq: ['pow', (u) => mul(N(3), pow(u, 2))],
    half2: ['pow', (u) => mul(half, pow(u, 2))],
  };
  const LEAF = {
    lin: (r) => simplify(lin(N(pick(r, [2, 3, 4, 5, -2, -3, 6])), N(pick(r, [1, 2, 3, -1, -4, 5, 1])))),
    lin1: (r) => simplify(add(x, N(pick(r, [1, 2, 3, -1, -2, 4])))),
    sq: (r) => simplify(add(pow(x, 2), N(pick(r, [1, 2, 3, 4, -1, 5])))),
    ax2: (r) => simplify(mul(N(pick(r, [2, 3, 5, -2])), pow(x, 2))),
    quad: (r) => simplify(add(mul(N(pick(r, [1, 2, 3])), pow(x, 2)), mul(N(pick(r, [1, -1, 2, -3, 4])), x), N(pick(r, [1, 2, 5, -1, 3])))),
    cub: (r) => simplify(add(pow(x, 3), mul(N(pick(r, [-1, 1, -2, 2, 3])), x))),
    cub1: (r) => simplify(add(pow(x, 3), N(pick(r, [1, 2, -1, 4])))),
    sinx: () => fn('sin', x),
    cosx: () => fn('cos', x),
    expx: () => fn('exp', x),
    lnx: () => fn('ln', x),
    sqrtx: () => pow(x, half),
    invx: () => pow(x, -1),
    x2: () => pow(x, 2),
    x3: () => pow(x, 3),
    kx: (r) => simplify(mul(N(pick(r, [2, 3, 4, 5, -2])), x)),
  };
  // сочетания «внешний ∘ внутренний», которые упрощаются или неинтересны
  const BAD_PAIR = { 'exp>exp': 1, 'log>log': 1, 'exp>ln': 1, 'log>exp': 1, 'root>pow': 1, 'pow>pow': 1, 'pow>root': 1, 'root>root': 1, 'arc>trig': 1, 'trig>arc': 1 };
  const LEVELS = {
    1: { n: 1, outer: ['sq', 'cube', 'p4', 'sqrt', 'sin', 'cos', 'exp', 'ln'], leaf: ['lin', 'lin', 'sq', 'ax2', 'kx'] },
    2: { n: 1, outer: ['sq', 'cube', 'p5', 'inv', 'inv2', 'sqrt', 'sin', 'cos', 'tan', 'exp', 'a2', 'a3', 'ln', 'atan', 'asin', 'k3sq'], leaf: ['lin', 'sq', 'quad', 'cub', 'cub1', 'sinx', 'cosx', 'expx', 'lnx', 'sqrtx', 'invx', 'x2', 'x3'] },
    3: { n: 2, outer: ['sq', 'cube', 'p4', 'inv', 'sqrt', 'sin', 'cos', 'tan', 'exp', 'a2', 'ln', 'atan'], leaf: ['lin', 'sq', 'quad', 'cub1', 'sinx', 'cosx', 'expx', 'lnx', 'sqrtx', 'x2', 'x3', 'kx'] },
    4: { n: 3, outer: ['sq', 'cube', 'inv', 'sqrt', 'sin', 'cos', 'exp', 'ln', 'atan', 'a2'], leaf: ['lin', 'sq', 'sinx', 'cosx', 'expx', 'x2', 'kx', 'lin1'] },
    5: { n: [1, 2], outer: ['sigma', 'tanh', 'softplus', 'gauss', 'half2', 'sq', 'ln', 'exp'], leaf: ['lin', 'lin', 'kx', 'sq', 'x2'], ml: true },
    6: { master: true },
  };
  /** Весовой множитель семейства по статистике ошибок читателя (адаптивный подбор). */
  function famWeight(stats, fam) {
    const s = (stats && stats[fam]) || [0, 0];
    return 1 + (3 * (s[1] + 0.5)) / (s[0] + 2);
  }
  function composeChain(r, cfg, stats, depth) {
    const fams = [];
    let names;
    for (let tries = 0; tries < 50; tries++) {
      names = [];
      for (let k = 0; k < depth; k++) names.push(pickW(r, cfg.outer.map((nm) => [nm, famWeight(stats, OUTER[nm][0])])));
      let ok = true;
      for (let k = 0; k + 1 < depth; k++) {
        const a = OUTER[names[k]][0];
        const b = OUTER[names[k + 1]][0];
        if (BAD_PAIR[a + '>' + b] || names[k] === names[k + 1]) ok = false;
        if (cfg.ml && OUTER[names[k + 1]][0] === 'ml' && names[k] !== 'sq' && names[k] !== 'ln' && names[k] !== 'half2') ok = false;
      }
      if (ok) break;
    }
    const leafName = pick(r, cfg.leaf);
    let E = LEAF[leafName](r);
    const lastFam = OUTER[names[depth - 1]][0];
    if ((lastFam === 'pow' || lastFam === 'root') && ['x2', 'x3', 'sqrtx', 'invx'].includes(leafName)) E = LEAF.lin(r);
    if (lastFam === 'exp' && leafName === 'lnx') E = LEAF.sq(r);
    if (lastFam === 'log' && leafName === 'expx') E = LEAF.sq(r);
    if (names[depth - 1] === 'asin') E = simplify(mul(N(1, pick(r, [2, 3, 4])), x));
    if (cfg.ml && names[0] === 'sq' && depth >= 2) {
      // квадратичная потеря: (σ(…) − y)²
      const y0 = N(pick(r, [1, 0, 1]), 1);
      let Ein = E;
      for (let k = depth - 1; k >= 1; k--) Ein = OUTER[names[k]][1](Ein);
      names.forEach((nm) => fams.push(OUTER[nm][0]));
      return { f: simplify(pow(sub(Ein, y0), 2)), fams };
    }
    for (let k = depth - 1; k >= 0; k--) E = OUTER[names[k]][1](E);
    names.forEach((nm) => fams.push(OUTER[nm][0]));
    return { f: simplify(E), fams };
  }
  /** Уровень «Нейросети»: функции активации и потерь от линейного слоя w·x + b. */
  const ML = [
    ['ml', (L) => fn('sigma', L)],
    ['ml', (L) => fn('tanh', L)],
    ['ml', (L) => fn('ln', add(N(1), fn('exp', L)))],
    ['ml', (L) => fn('ln', add(N(1), fn('exp', neg(L))))],
    ['ml', (L) => fn('ln', fn('sigma', L))],
    ['ml', (L) => neg(fn('ln', sub(N(1), fn('sigma', L))))],
    ['ml', (L, r) => pow(sub(fn('sigma', L), N(pick(r, [1, 1, 0]))), 2)],
    ['ml', (L, r) => mul(half, pow(sub(fn('tanh', L), N(pick(r, [1, -1]))), 2))],
    ['ml', (L) => pow(fn('tanh', L), 2)],
    ['ml', (L) => fn('sigma', fn('tanh', L))],
    ['exp', (L) => fn('exp', mul(N(-1, 2), pow(L, 2)))],
    ['pow', (L, r) => mul(half, pow(sub(L, N(pick(r, [1, 2, 3]))), 2))],
    ['ml', (L) => fn('exp', neg(pow(fn('sigma', L), 2)))],
    ['ml', (L) => fn('sigma', pow(L, 2))],
  ];
  function mlFunction(r, stats) {
    const t = pickW(r, ML.map((m) => [m, famWeight(stats, m[0])]));
    const L = simplify(add(mul(N(pick(r, [2, 3, -2, 1, 4, -1, 1, 2])), x), N(pick(r, [1, -1, 2, -2, 0, 3]))));
    return { f: simplify(t[1](L, r)), fams: [t[0]] };
  }
  function composite(r, lvl, stats) {
    const cfg = LEVELS[lvl];
    if (cfg.ml) return mlFunction(r, stats);
    const depth = Array.isArray(cfg.n) ? pick(r, cfg.n) : cfg.n;
    return composeChain(r, cfg, stats, depth);
  }
  function masterFunction(r, stats) {
    const kind = pick(r, ['xk', 'xk', 'prod', 'quot', 'sum', 'expx']);
    const c1 = composeChain(r, LEVELS[2], stats, 1);
    if (kind === 'xk') return { f: simplify(mul(pick(r, [x, pow(x, 2), pow(x, 3)]), c1.f)), fams: c1.fams.concat('prod') };
    if (kind === 'expx') return { f: simplify(mul(fn('exp', mul(N(pick(r, [-1, 2, -2])), x)), c1.f)), fams: c1.fams.concat('prod') };
    const c2 = composeChain(r, LEVELS[1], stats, 1);
    if (kind === 'prod') return { f: simplify(mul(c1.f, c2.f)), fams: c1.fams.concat(c2.fams, 'prod') };
    if (kind === 'sum') return { f: simplify(add(c1.f, c2.f)), fams: c1.fams.concat(c2.fams) };
    return { f: simplify(mul(c2.f, recip(pick(r, [x, pow(x, 2), add(x, N(1))])))), fams: c2.fams.concat('quot') };
  }
  /** Задача из готовой функции: производная, слои, точки проверки. null — если в точках не определена. */
  function makeProblem(f, opts) {
    opts = opts || {};
    const d = diff(f, 'x');
    const chain = chainOf(f);
    const problem = { f, d, chain, level: opts.level, fams: opts.fams || [], source: opts.source || 'gen', story: opts.story || '' };
    const seed = opts.seed === undefined ? Math.floor(Math.random() * 4294967295) : opts.seed;
    // у сгенерированных примеров — «разумные» значения: без sin((5x + 1)⁴) с аргументом в тысячи
    const sp = samplePoints(problem, rng(seed), 12, opts.tame ? { d: 400, f: 1e4, u: 40 } : null);
    if (!sp || sp.pts.length < 8) return null;
    problem.points = sp.pts;
    problem.interval = [sp.lo, sp.hi];
    return problem;
  }
  function generate(level, stats, seed) {
    const r = rng(seed === undefined ? Math.floor(Math.random() * 4294967295) : seed);
    for (let tries = 0; tries < 80; tries++) {
      const g = LEVELS[level].master ? masterFunction(r, stats) : composite(r, level, stats);
      if (!g || !dep(g.f, 'x')) continue;
      const t = tex(g.f, 'ru');
      if (t.length > 120) continue;
      const p = makeProblem(g.f, { level, fams: g.fams, seed: Math.floor(r() * 4294967295), tame: true });
      if (!p) continue;
      const need = LEVELS[level].master ? 0 : Array.isArray(LEVELS[level].n) ? Math.min(...LEVELS[level].n) : LEVELS[level].n;
      if (p.chain.links.length < need) continue;
      if (tex(p.d, 'ru').length > 220) continue;
      return p;
    }
    return null;
  }
  /** Проверка функции от ИИ: только x, хотя бы два слоя, определена в точках, не слишком длинная. */
  function fromText(src, opts) {
    let f;
    try {
      f = simplify(parse(src, ['x']));
    } catch (e) {
      if (e instanceof ParseError) return { error: 'parse', detail: e };
      throw e;
    }
    if (!dep(f, 'x')) return { error: 'const' };
    if (size(f) > 40) return { error: 'long' };
    const p = makeProblem(f, opts);
    if (!p) return { error: 'domain' };
    if (!(opts && opts.master) && p.chain.links.length < 1) return { error: 'simple' };
    return { problem: p };
  }

  const CT = {
    N, X, add, mul, pow, fn, neg, sub, recip,
    parse, ParseError, tokenize, simplify, tidy, diff, ev, tex, text, key, vars, subst,
    peel, chainOf, check, generate, makeProblem, fromText, samplePoints, nicePoint, wrongLinks, LEVELS, OUTER, CHAIN_VARS, rng, fin,
  };
  root.CT = CT;
  if (typeof module !== 'undefined' && module.exports) module.exports = CT;
})(typeof window !== 'undefined' ? window : globalThis);
