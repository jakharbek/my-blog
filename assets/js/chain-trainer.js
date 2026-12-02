/* =====================================================================================
 * Тренажёр цепного правила — интерфейс (ru / en / uz). Ядро — assets/js/ct-core.js (CT).
 *
 * Пример даёт встроенный генератор (6 уровней, подстраивается под ошибки читателя) или
 * ИИ-ассистент блога (claude-server на компьютере читателя, GBC.assistant.complete).
 * Решение вводится прямо на странице: по шагам (слои → звенья → произведение) или сразу
 * ответом. Ввод — обычным текстом или кнопками экранной клавиатуры; рядом — предпросмотр
 * формулы, как её понял тренажёр. Ответ проверяет только ядро: сравнением с верной
 * производной в 12 точках; типичные ошибки распознаются и объясняются.
 *
 * Состояние (уровень, режим, счёт, статистика ошибок) — в localStorage этого браузера: ct:v1.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const doc = root.document;
  const CT = root.CT;
  if (!doc || !CT) return;

  /* --------------------------------- тексты --------------------------------- */
  const I18N = {
    ru: {
      levels: ['Разминка', 'Два слоя', 'Три слоя', 'Четыре слоя', 'Нейросети', 'Мастер'],
      levelHint: [
        'Два слоя: степень, корень, sin, cos, eᵘ или ln от линейной функции',
        'Два слоя: все основные функции, включая tg, aᵘ, arctg, arcsin',
        'Три вложенные функции',
        'Четыре вложенные функции',
        'Сигмоида, tanh, softplus и функции потерь от w·x + b',
        'Цепное правило внутри произведения, частного и суммы',
      ],
      levelLabel: 'Уровень', modeLabel: 'Режим', modeSteps: 'По шагам', modeAnswer: 'Сразу ответ',
      solved: 'Решено', first: 'С первой попытки', streak: 'Серия', best: 'лучшая', time: 'Время',
      task: 'Найдите производную', taskN: (n) => 'Пример ' + n, fromAI: 'пример от ИИ', level: (n) => 'уровень ' + n,
      check: 'Проверить', hint: 'Подсказка', solution: 'Показать решение', askAI: 'Спросить ИИ', next: 'Следующий пример',
      newGen: 'Новый пример', newAI: 'Пример от ИИ', aiTopic: 'Тема для ИИ (необязательно)', aiTopicPh: 'физика, экономика, нейросети…',
      keypad: 'Клавиатура', keypadOn: 'Показать экранную клавиатуру', keypadOff: 'Скрыть экранную клавиатуру',
      understood: 'Понято как:', field: 'Поле ответа',
      pickQ: (e) => 'Что стоит внутри? Выберите внутреннюю функцию — аргумент внешней функции в ' + e + '.',
      pickOk: 'Верно.',
      pickDeep: 'Это слишком глубоко: аргумент внешней функции — всё, что стоит у неё «внутри», целиком.',
      pickWhole: 'Это вся функция целиком. Нужна её часть — то, к чему применяется внешняя функция.',
      linkQ: (F, v) => 'Производная внешнего слоя ' + F + ' по его собственной переменной ' + v + '.',
      leafQ: (g) => 'Производная самой внутренней функции ' + g + ' по x.',
      finalQ: 'Перемножьте звенья и вернитесь к x: это и есть ответ.',
      answerQ: 'Введите производную dy/dx.',
      assemble: 'Собрать из звеньев',
      layers: 'Слои', layersDone: 'Разбор на слои',
      right: 'Верно!', rightFirst: 'Верно с первой попытки!', solvedIn: (t) => 'Решено за ' + t + '.', canonical: 'Ответ в упрощённом виде:',
      noteInX: 'Верно. Вы сразу подставили внутреннюю функцию — так тоже можно.',
      stepsUnavailable: 'Здесь цепное правило стоит внутри произведения, частного или суммы — этот уровень решается сразу ответом.',
      solTitle: 'Решение', solSplit: 'Разбиваем на слои', solChain: 'Цепное правило', solLinks: 'Производные звеньев', solMult: 'Перемножаем и возвращаемся к x', solSimp: 'Упрощаем',
      solProd: 'Правило произведения', solDirect: 'Производная',
      hintSplit: (F, u) => 'Внешняя функция — ' + F + ', внутренняя — ' + u + '.',
      hintChain: 'Цепочка:', hintLinks: 'Звенья цепочки:', hintParts: 'Производные частей:',
      hintProd: 'Сначала правило произведения $(fg)\' = f\'g + fg\'$ (для частного — $\\left(\\frac{f}{g}\\right)\' = \\frac{f\'g - fg\'}{g^2}$), затем цепное правило для каждой сложной функции.',
      hintSum: 'Производная суммы — сумма производных; каждое слагаемое — по цепному правилу.',
      noMoreHints: 'Подсказки закончились — можно открыть решение.',
      rule: 'Правило:',
      err: {
        parse: 'Не удалось прочитать запись.', empty: 'Поле пустое.',
        missing: (list) => 'Не хватает множителя: ' + list + '. Цепное правило перемножает производные всех звеньев.',
        missingLayer: (F) => 'производной слоя ' + F, missingLeaf: (g) => 'производной внутренней функции ' + g,
        atX: (F, v) => 'Производную слоя ' + F + ' нужно взять в точке его аргумента ' + v + ' (то есть от внутренней функции), а не от x.',
        compose: 'Похоже, в производную внешней функции подставлена производная внутренней: $F\'(g\'(x))$. Правильно: $F\'(g(x))\\cdot g\'(x)$.',
        tooMuch: (F, v) => 'В этом поле — только производная слоя ' + F + ' по ' + v + '; множители следующих звеньев впишите в свои поля.',
        sign: 'Ответ отличается от верного только знаком — проверьте минусы.',
        factor: (r) => 'Ответ отличается от верного в ' + r + ' раза — проверьте числовой коэффициент.',
        constant: 'Ответ — число, а верная производная здесь не постоянна.',
        domain: 'Ваше выражение не определено в некоторых точках, где верный ответ определён.',
        wrong: (x, a, b) => 'Не совпадает. При x = ' + x + ' ваше выражение равно ' + a + ', а производная — ' + b + '.',
        layerOf: (F) => 'Ошибка в звене ' + F + '. ',
        powKeep: 'Степенное правило: $(u^n)\' = n\\,u^{n-1}$ — показатель уменьшается на 1.',
        powNoN: 'Степенное правило: $(u^n)\' = n\\,u^{n-1}$ — не забудьте множитель $n$ (у корня это $\\tfrac12$).',
        powUp: 'Показатель уменьшается на 1, а не увеличивается: $(u^n)\' = n\\,u^{n-1}$.',
        sqrtHalf: '$(\\sqrt u)\' = \\frac{1}{2\\sqrt u}$ — потерян множитель $\\tfrac12$.',
        negPow: 'Для отрицательной степени минус сохраняется: $(u^{-n})\' = -n\\,u^{-n-1}$.',
        apowPower: '$a^u$ — показательная функция, а не степенная: $(a^u)\' = a^u\\ln a$.',
        apowNoLn: '$(a^u)\' = a^u\\ln a$ — потерян множитель $\\ln a$.',
        sinSign: '$(\\sin u)\' = \\cos u$ — без минуса.', cosSign: '$(\\cos u)\' = -\\sin u$ — потерян минус.',
        tanSign: '$(\\tg u)\' = \\frac{1}{\\cos^2 u}$ — без минуса.', tanCot: 'Перепутаны тангенс и котангенс: $(\\tg u)\' = \\frac{1}{\\cos^2 u}$.',
        cotSign: '$(\\ctg u)\' = -\\frac{1}{\\sin^2 u}$ — потерян минус.',
        expPower: '$e^u$ — не степенная функция: $(e^u)\' = e^u$.',
        lnSelf: '$(\\ln u)\' = \\frac{1}{u}$.', lnSign: '$(\\ln u)\' = \\frac{1}{u}$ — без минуса.',
        arcMix: 'Перепутаны формулы: $(\\arcsin u)\' = \\frac{1}{\\sqrt{1-u^2}}$, а $(\\arctg u)\' = \\frac{1}{1+u^2}$.',
        arctanSign: '$(\\arctg u)\' = \\frac{1}{1+u^2}$.', arcsinSign: '$(\\arcsin u)\' = \\frac{1}{\\sqrt{1-u^2}}$ — без минуса.',
        sigmaSelf: 'Производная сигмоиды: $\\sigma\'(u) = \\sigma(u)\\,(1-\\sigma(u))$.', sigmaSign: '$\\sigma\'(u) = \\sigma(u)\\,(1-\\sigma(u))$ — с минусом внутри скобки.', sigmaSq: '$\\sigma\'(u) = \\sigma(u)\\,(1-\\sigma(u))$.',
        tanhSign: '$\\tanh\'(u) = 1 - \\tanh^2 u$ — с минусом.', tanhSelf: '$\\tanh\'(u) = 1 - \\tanh^2 u$.',
        atXFinal: (F, v) => 'Производную слоя ' + F + ' нужно вычислять от его аргумента ' + v + ', а не от x.',
      },
      perr: {
        char: (c) => 'Непонятный символ «' + c + '».', var: (c) => 'Переменная «' + c + '» здесь не нужна.', paren: 'Не закрыта скобка.',
        close: 'Лишняя закрывающая скобка.', emptyParen: 'Пустые скобки.', end: 'Выражение оборвалось — допишите его.', arg: (f) => 'После «' + f + '» нужен аргумент.',
        extra: 'Лишний символ в конце.', op: 'Два знака подряд.', empty: 'Поле пустое.',
      },
      fams: { pow: 'Степени', root: 'Корни', trig: 'Тригонометрия', exp: 'Показательные', log: 'Логарифмы', arc: 'Обратные тригонометрические', ml: 'Функции нейросетей', prod: 'Произведение и частное' },
      weakTitle: 'Слабые места', weakEmpty: 'Пока мало данных: решите несколько примеров.', weakNote: 'Генератор чаще даёт функции, на которых вы ошибаетесь.',
      errorsOf: (a, b) => a + ' с ошибкой из ' + b, reset: 'Сбросить статистику', resetQ: 'Сбросить счёт и статистику ошибок?',
      aiWait: 'ИИ составляет пример…', aiCancel: 'Отменить', aiOffline: 'ИИ-ассистент не запущен: примеры от ИИ составляет Claude на вашем компьютере (claude-server). Встроенный генератор работает и без него.',
      aiSetup: 'Как включить ИИ', aiBad: 'ИИ прислал пример, который тренажёр не смог проверить. Попробуйте ещё раз или возьмите пример генератора.', aiErr: 'Ошибка ИИ:',
      aiSys: (lvl, lang, topic, recent) => [
        'Ты составляешь упражнения на цепное правило для онлайн-тренажёра. Ответь ТОЛЬКО одним JSON-объектом, без Markdown и пояснений:',
        '{"f": "<функция от x>", "story": "<1–2 предложения>"}',
        'Правила для f:',
        '— обычная текстовая запись: + - * / ^ и скобки; функции sin, cos, tg, ctg, exp, ln, sqrt, arcsin, arctg, sigma (сигмоида), tanh; экспонента — e^(...); переменная только x; без «y =».',
        '— сложность: ' + lvl + '.',
        '— функция определена хотя бы на отрезке длиной 1; коэффициенты — небольшие целые числа; без громоздких выражений.',
        'Правила для story: ' + lang + '; где такая зависимость встречается (физика, экономика, биология, нейросети…); без решения и без ответа.',
        topic ? 'Тема от ученика: «' + topic + '».' : '',
        recent.length ? 'Не повторяй эти функции: ' + recent.join('; ') + '.' : '',
      ].filter(Boolean).join('\n'),
      aiLvl: ['ровно две вложенные функции: внешняя (степень, корень, sin, cos, e^u или ln) от линейной функции', 'ровно две вложенные функции, любые основные', 'ровно три вложенные функции', 'ровно четыре вложенные функции', 'функция из нейросетей: сигмоида, tanh, softplus ln(1+e^u) или квадратичная потеря от линейного слоя вида a*x + b', 'произведение, частное или сумма, где хотя бы один множитель — сложная функция'],
      aiLang: 'на русском языке', aiUser: 'Составь новый пример.', aiRetry: (f, why) => 'Функция «' + f + '» не подошла (' + why + '). Составь другую.',
      aiWhy: { parse: 'не читается', const: 'не зависит от x', long: 'слишком длинная', domain: 'почти нигде не определена', simple: 'нет вложенных функций' },
      askQuote: (f, ans, step) => 'Тренажёр цепного правила. Пример: $y = ' + f + '$.' + (step ? ' Шаг: ' + step + '.' : '') + (ans ? ' Мой ответ: ' + ans + '.' : ''),
      askQ: 'Где у меня ошибка? Объясни по шагам, но не называй сразу готовый ответ.', askQNo: 'Как решать этот пример? Дай наводящую подсказку, не называя сразу ответ.',
      section: 'Тренажёр цепного правила', back: 'Назад', clear: 'Очистить',
    },
    en: {
      levels: ['Warm-up', 'Two layers', 'Three layers', 'Four layers', 'Neural nets', 'Master'],
      levelHint: [
        'Two layers: a power, a root, sin, cos, eᵘ or ln of a linear function',
        'Two layers: all the basic functions, including tan, aᵘ, arctan, arcsin',
        'Three nested functions',
        'Four nested functions',
        'The sigmoid, tanh, softplus and loss functions of w·x + b',
        'The chain rule inside a product, a quotient and a sum',
      ],
      levelLabel: 'Level', modeLabel: 'Mode', modeSteps: 'Step by step', modeAnswer: 'Answer only',
      solved: 'Solved', first: 'First try', streak: 'Streak', best: 'best', time: 'Time',
      task: 'Find the derivative', taskN: (n) => 'Problem ' + n, fromAI: 'problem from the AI', level: (n) => 'level ' + n,
      check: 'Check', hint: 'Hint', solution: 'Show the solution', askAI: 'Ask the AI', next: 'Next problem',
      newGen: 'New problem', newAI: 'Problem from the AI', aiTopic: 'Topic for the AI (optional)', aiTopicPh: 'physics, economics, neural networks…',
      keypad: 'Keypad', keypadOn: 'Show the on-screen keypad', keypadOff: 'Hide the on-screen keypad',
      understood: 'Read as:', field: 'Answer field',
      pickQ: (e) => 'What sits inside? Pick the inner function: the argument of the outer function in ' + e + '.',
      pickOk: 'Correct.',
      pickDeep: 'That is too deep: the argument of the outer function is everything inside it, as a whole.',
      pickWhole: 'That is the whole function. You need its part: whatever the outer function is applied to.',
      linkQ: (F, v) => 'The derivative of the outer layer ' + F + ' with respect to its own variable ' + v + '.',
      leafQ: (g) => 'The derivative of the innermost function ' + g + ' with respect to x.',
      finalQ: 'Multiply the links and return to x: this is the answer.',
      answerQ: 'Enter the derivative dy/dx.',
      assemble: 'Assemble from the links',
      layers: 'Layers', layersDone: 'Layers',
      right: 'Correct!', rightFirst: 'Correct on the first try!', solvedIn: (t) => 'Solved in ' + t + '.', canonical: 'The simplified answer:',
      noteInX: 'Correct. You substituted the inner function right away, which is fine too.',
      stepsUnavailable: 'Here the chain rule sits inside a product, a quotient or a sum, so this level is solved with the answer only.',
      solTitle: 'Solution', solSplit: 'Split into layers', solChain: 'The chain rule', solLinks: 'The derivatives of the links', solMult: 'Multiply and return to x', solSimp: 'Simplify',
      solProd: 'The product rule', solDirect: 'The derivative',
      hintSplit: (F, u) => 'The outer function is ' + F + ', the inner one is ' + u + '.',
      hintChain: 'The chain:', hintLinks: 'The links of the chain:', hintParts: 'The derivatives of the parts:',
      hintProd: 'First the product rule $(fg)\' = f\'g + fg\'$ (for a quotient, $\\left(\\frac{f}{g}\\right)\' = \\frac{f\'g - fg\'}{g^2}$), then the chain rule for every composite function.',
      hintSum: 'The derivative of a sum is the sum of the derivatives; take each term by the chain rule.',
      noMoreHints: 'No hints left: you can open the solution.',
      rule: 'Rule:',
      err: {
        parse: 'Could not read the expression.', empty: 'The field is empty.',
        missing: (list) => 'A factor is missing: ' + list + '. The chain rule multiplies the derivatives of all the links.',
        missingLayer: (F) => 'the derivative of the layer ' + F, missingLeaf: (g) => 'the derivative of the inner function ' + g,
        atX: (F, v) => 'Take the derivative of the layer ' + F + ' at its argument ' + v + ' (that is, at the inner function), not at x.',
        compose: 'It looks like the derivative of the inner function went into the derivative of the outer one: $F\'(g\'(x))$. The right form is $F\'(g(x))\\cdot g\'(x)$.',
        tooMuch: (F, v) => 'This field takes only the derivative of the layer ' + F + ' with respect to ' + v + '; put the factors of the next links into their own fields.',
        sign: 'Your answer differs from the right one only by its sign: check the minus signs.',
        factor: (r) => 'Your answer differs from the right one by a factor of ' + r + ': check the numeric coefficient.',
        constant: 'Your answer is a number, but the right derivative here is not constant.',
        domain: 'Your expression is undefined at some points where the right answer is defined.',
        wrong: (x, a, b) => 'It does not match. At x = ' + x + ' your expression equals ' + a + ', while the derivative equals ' + b + '.',
        layerOf: (F) => 'A mistake in the link ' + F + '. ',
        powKeep: 'The power rule: $(u^n)\' = n\\,u^{n-1}$, so the exponent drops by 1.',
        powNoN: 'The power rule: $(u^n)\' = n\\,u^{n-1}$; do not forget the factor $n$ (for a root it is $\\tfrac12$).',
        powUp: 'The exponent drops by 1 instead of rising: $(u^n)\' = n\\,u^{n-1}$.',
        sqrtHalf: '$(\\sqrt u)\' = \\frac{1}{2\\sqrt u}$: the factor $\\tfrac12$ is missing.',
        negPow: 'For a negative power the minus stays: $(u^{-n})\' = -n\\,u^{-n-1}$.',
        apowPower: '$a^u$ is an exponential function, not a power: $(a^u)\' = a^u\\ln a$.',
        apowNoLn: '$(a^u)\' = a^u\\ln a$: the factor $\\ln a$ is missing.',
        sinSign: '$(\\sin u)\' = \\cos u$, with no minus.', cosSign: '$(\\cos u)\' = -\\sin u$: the minus is missing.',
        tanSign: '$(\\tg u)\' = \\frac{1}{\\cos^2 u}$, with no minus.', tanCot: 'The tangent and the cotangent are swapped: $(\\tg u)\' = \\frac{1}{\\cos^2 u}$.',
        cotSign: '$(\\ctg u)\' = -\\frac{1}{\\sin^2 u}$: the minus is missing.',
        expPower: '$e^u$ is not a power function: $(e^u)\' = e^u$.',
        lnSelf: '$(\\ln u)\' = \\frac{1}{u}$.', lnSign: '$(\\ln u)\' = \\frac{1}{u}$, with no minus.',
        arcMix: 'The formulas are swapped: $(\\arcsin u)\' = \\frac{1}{\\sqrt{1-u^2}}$, while $(\\arctg u)\' = \\frac{1}{1+u^2}$.',
        arctanSign: '$(\\arctg u)\' = \\frac{1}{1+u^2}$.', arcsinSign: '$(\\arcsin u)\' = \\frac{1}{\\sqrt{1-u^2}}$, with no minus.',
        sigmaSelf: 'The derivative of the sigmoid: $\\sigma\'(u) = \\sigma(u)\\,(1-\\sigma(u))$.', sigmaSign: '$\\sigma\'(u) = \\sigma(u)\\,(1-\\sigma(u))$, with a minus inside the brackets.', sigmaSq: '$\\sigma\'(u) = \\sigma(u)\\,(1-\\sigma(u))$.',
        tanhSign: '$\\tanh\'(u) = 1 - \\tanh^2 u$, with a minus.', tanhSelf: '$\\tanh\'(u) = 1 - \\tanh^2 u$.',
        atXFinal: (F, v) => 'Evaluate the derivative of the layer ' + F + ' at its argument ' + v + ', not at x.',
      },
      perr: {
        char: (c) => 'Unknown character “' + c + '”.', var: (c) => 'The variable “' + c + '” is not needed here.', paren: 'A bracket is not closed.',
        close: 'An extra closing bracket.', emptyParen: 'Empty brackets.', end: 'The expression breaks off: finish it.', arg: (f) => '“' + f + '” needs an argument.',
        extra: 'An extra character at the end.', op: 'Two operators in a row.', empty: 'The field is empty.',
      },
      fams: { pow: 'Powers', root: 'Roots', trig: 'Trigonometry', exp: 'Exponentials', log: 'Logarithms', arc: 'Inverse trigonometric', ml: 'Neural network functions', prod: 'Products and quotients' },
      weakTitle: 'Weak spots', weakEmpty: 'Not enough data yet: solve a few problems.', weakNote: 'The generator gives more of the functions you make mistakes on.',
      errorsOf: (a, b) => a + ' with a mistake out of ' + b, reset: 'Reset the statistics', resetQ: 'Reset the score and the mistake statistics?',
      aiWait: 'The AI is writing a problem…', aiCancel: 'Cancel', aiOffline: 'The AI assistant is not running: problems from the AI are written by Claude on your computer (claude-server). The built-in generator works without it.',
      aiSetup: 'How to turn on the AI', aiBad: 'The AI sent a problem the trainer could not check. Try again or take a problem from the generator.', aiErr: 'AI error:',
      aiSys: (lvl, lang, topic, recent) => [
        'You write chain rule exercises for an online trainer. Reply with ONLY one JSON object, no Markdown and no explanations:',
        '{"f": "<a function of x>", "story": "<1–2 sentences>"}',
        'Rules for f:',
        '— plain text notation: + - * / ^ and brackets; the functions sin, cos, tan, cot, exp, ln, sqrt, arcsin, arctan, sigma (the sigmoid), tanh; the exponential as e^(...); the only variable is x; no “y =”.',
        '— difficulty: ' + lvl + '.',
        '— the function is defined at least on an interval of length 1; the coefficients are small integers; no bulky expressions.',
        'Rules for story: ' + lang + '; where such a dependence occurs (physics, economics, biology, neural networks…); no solution and no answer.',
        topic ? 'The topic from the student: “' + topic + '”.' : '',
        recent.length ? 'Do not repeat these functions: ' + recent.join('; ') + '.' : '',
      ].filter(Boolean).join('\n'),
      aiLvl: ['exactly two nested functions: an outer one (a power, a root, sin, cos, e^u or ln) of a linear function', 'exactly two nested functions, any of the basic ones', 'exactly three nested functions', 'exactly four nested functions', 'a function from neural networks: the sigmoid, tanh, softplus ln(1+e^u) or a quadratic loss of a linear layer a*x + b', 'a product, a quotient or a sum in which at least one factor is a composite function'],
      aiLang: 'in English', aiUser: 'Write a new problem.', aiRetry: (f, why) => 'The function “' + f + '” does not fit (' + why + '). Write another one.',
      aiWhy: { parse: 'it cannot be read', const: 'it does not depend on x', long: 'it is too long', domain: 'it is undefined almost everywhere', simple: 'it has no nested functions' },
      askQuote: (f, ans, step) => 'The chain rule trainer. Problem: $y = ' + f + '$.' + (step ? ' Step: ' + step + '.' : '') + (ans ? ' My answer: ' + ans + '.' : ''),
      askQ: 'Where is my mistake? Explain step by step, but do not give away the answer right away.', askQNo: 'How do I solve this problem? Give me a hint without giving away the answer.',
      section: 'The chain rule trainer', back: 'Back', clear: 'Clear',
    },
    uz: {
      levels: ['Qizdirish', 'Ikki qatlam', 'Uch qatlam', 'To‘rt qatlam', 'Neyron tarmoqlar', 'Usta'],
      levelHint: [
        'Ikki qatlam: chiziqli funksiyadan daraja, ildiz, sin, cos, eᵘ yoki ln',
        'Ikki qatlam: barcha asosiy funksiyalar, jumladan tg, aᵘ, arctg, arcsin',
        'Uchta ichma-ich funksiya',
        'To‘rtta ichma-ich funksiya',
        'w·x + b dan sigmoida, tanh, softplus va yo‘qotish funksiyalari',
        'Ko‘paytma, bo‘linma va yig‘indi ichidagi zanjir qoidasi',
      ],
      levelLabel: 'Daraja', modeLabel: 'Rejim', modeSteps: 'Qadamma-qadam', modeAnswer: 'Faqat javob',
      solved: 'Yechildi', first: 'Birinchi urinishda', streak: 'Ketma-ket', best: 'eng yaxshi', time: 'Vaqt',
      task: 'Hosilani toping', taskN: (n) => n + '-misol', fromAI: 'AI misoli', level: (n) => n + '-daraja',
      check: 'Tekshirish', hint: 'Maslahat', solution: 'Yechimni ko‘rsatish', askAI: 'AI’dan so‘rash', next: 'Keyingi misol',
      newGen: 'Yangi misol', newAI: 'AI’dan misol', aiTopic: 'AI uchun mavzu (ixtiyoriy)', aiTopicPh: 'fizika, iqtisod, neyron tarmoqlar…',
      keypad: 'Klaviatura', keypadOn: 'Ekran klaviaturasini ko‘rsatish', keypadOff: 'Ekran klaviaturasini yashirish',
      understood: 'Shunday tushunildi:', field: 'Javob maydoni',
      pickQ: (e) => 'Ichida nima turibdi? Ichki funksiyani tanlang — ' + e + ' dagi tashqi funksiyaning argumenti.',
      pickOk: 'To‘g‘ri.',
      pickDeep: 'Bu juda chuqur: tashqi funksiyaning argumenti — uning «ichida» turgan hamma narsa, butunligicha.',
      pickWhole: 'Bu funksiyaning o‘zi, butunligicha. Uning qismi kerak — tashqi funksiya nimaga qo‘llanilsa, o‘sha.',
      linkQ: (F, v) => 'Tashqi qatlam ' + F + ' ning o‘z o‘zgaruvchisi ' + v + ' bo‘yicha hosilasi.',
      leafQ: (g) => 'Eng ichki funksiya ' + g + ' ning x bo‘yicha hosilasi.',
      finalQ: 'Bo‘g‘inlarni ko‘paytiring va x ga qayting: bu javob.',
      answerQ: 'dy/dx hosilani kiriting.',
      assemble: 'Bo‘g‘inlardan yig‘ish',
      layers: 'Qatlamlar', layersDone: 'Qatlamlarga ajratish',
      right: 'To‘g‘ri!', rightFirst: 'Birinchi urinishda to‘g‘ri!', solvedIn: (t) => t + ' da yechildi.', canonical: 'Soddalashtirilgan javob:',
      noteInX: 'To‘g‘ri. Ichki funksiyani darhol qo‘ydingiz — bunday ham mumkin.',
      stepsUnavailable: 'Bu yerda zanjir qoidasi ko‘paytma, bo‘linma yoki yig‘indi ichida turibdi — bu daraja faqat javob bilan yechiladi.',
      solTitle: 'Yechim', solSplit: 'Qatlamlarga ajratamiz', solChain: 'Zanjir qoidasi', solLinks: 'Bo‘g‘inlar hosilalari', solMult: 'Ko‘paytiramiz va x ga qaytamiz', solSimp: 'Soddalashtiramiz',
      solProd: 'Ko‘paytma qoidasi', solDirect: 'Hosila',
      hintSplit: (F, u) => 'Tashqi funksiya — ' + F + ', ichkisi — ' + u + '.',
      hintChain: 'Zanjir:', hintLinks: 'Zanjir bo‘g‘inlari:', hintParts: 'Qismlar hosilalari:',
      hintProd: 'Avval ko‘paytma qoidasi $(fg)\' = f\'g + fg\'$ (bo‘linma uchun $\\left(\\frac{f}{g}\\right)\' = \\frac{f\'g - fg\'}{g^2}$), so‘ng har bir murakkab funksiya uchun zanjir qoidasi.',
      hintSum: 'Yig‘indining hosilasi — hosilalar yig‘indisi; har bir qo‘shiluvchi zanjir qoidasi bo‘yicha.',
      noMoreHints: 'Maslahatlar tugadi — yechimni ochish mumkin.',
      rule: 'Qoida:',
      err: {
        parse: 'Yozuvni o‘qib bo‘lmadi.', empty: 'Maydon bo‘sh.',
        missing: (list) => 'Ko‘paytuvchi yetishmayapti: ' + list + '. Zanjir qoidasi barcha bo‘g‘inlar hosilalarini ko‘paytiradi.',
        missingLayer: (F) => F + ' qatlam hosilasi', missingLeaf: (g) => g + ' ichki funksiya hosilasi',
        atX: (F, v) => F + ' qatlam hosilasini uning argumenti ' + v + ' nuqtasida (ya’ni ichki funksiyadan) olish kerak, x dan emas.',
        compose: 'Tashqi funksiya hosilasiga ichki funksiyaning hosilasi qo‘yilganga o‘xshaydi: $F\'(g\'(x))$. To‘g‘risi: $F\'(g(x))\\cdot g\'(x)$.',
        tooMuch: (F, v) => 'Bu maydonga faqat ' + F + ' qatlamning ' + v + ' bo‘yicha hosilasi yoziladi; keyingi bo‘g‘inlar ko‘paytuvchilarini o‘z maydonlariga yozing.',
        sign: 'Javob to‘g‘risidan faqat ishorasi bilan farq qiladi — minuslarni tekshiring.',
        factor: (r) => 'Javob to‘g‘risidan ' + r + ' marta farq qiladi — son koeffitsiyentni tekshiring.',
        constant: 'Javob — son, bu yerdagi to‘g‘ri hosila esa o‘zgarmas emas.',
        domain: 'Ifodangiz to‘g‘ri javob aniqlangan ba’zi nuqtalarda aniqlanmagan.',
        wrong: (x, a, b) => 'Mos kelmadi. x = ' + x + ' da ifodangiz ' + a + ' ga, hosila esa ' + b + ' ga teng.',
        layerOf: (F) => F + ' bo‘g‘inida xato. ',
        powKeep: 'Daraja qoidasi: $(u^n)\' = n\\,u^{n-1}$ — daraja ko‘rsatkichi 1 ga kamayadi.',
        powNoN: 'Daraja qoidasi: $(u^n)\' = n\\,u^{n-1}$ — $n$ ko‘paytuvchini unutmang (ildizda bu $\\tfrac12$).',
        powUp: 'Ko‘rsatkich 1 ga ortmaydi, kamayadi: $(u^n)\' = n\\,u^{n-1}$.',
        sqrtHalf: '$(\\sqrt u)\' = \\frac{1}{2\\sqrt u}$ — $\\tfrac12$ ko‘paytuvchi yo‘qolgan.',
        negPow: 'Manfiy darajada minus saqlanadi: $(u^{-n})\' = -n\\,u^{-n-1}$.',
        apowPower: '$a^u$ — ko‘rsatkichli funksiya, daraja emas: $(a^u)\' = a^u\\ln a$.',
        apowNoLn: '$(a^u)\' = a^u\\ln a$ — $\\ln a$ ko‘paytuvchi yo‘qolgan.',
        sinSign: '$(\\sin u)\' = \\cos u$ — minussiz.', cosSign: '$(\\cos u)\' = -\\sin u$ — minus yo‘qolgan.',
        tanSign: '$(\\tg u)\' = \\frac{1}{\\cos^2 u}$ — minussiz.', tanCot: 'Tangens va kotangens almashib ketgan: $(\\tg u)\' = \\frac{1}{\\cos^2 u}$.',
        cotSign: '$(\\ctg u)\' = -\\frac{1}{\\sin^2 u}$ — minus yo‘qolgan.',
        expPower: '$e^u$ — daraja funksiyasi emas: $(e^u)\' = e^u$.',
        lnSelf: '$(\\ln u)\' = \\frac{1}{u}$.', lnSign: '$(\\ln u)\' = \\frac{1}{u}$ — minussiz.',
        arcMix: 'Formulalar almashib ketgan: $(\\arcsin u)\' = \\frac{1}{\\sqrt{1-u^2}}$, $(\\arctg u)\' = \\frac{1}{1+u^2}$ esa.',
        arctanSign: '$(\\arctg u)\' = \\frac{1}{1+u^2}$.', arcsinSign: '$(\\arcsin u)\' = \\frac{1}{\\sqrt{1-u^2}}$ — minussiz.',
        sigmaSelf: 'Sigmoida hosilasi: $\\sigma\'(u) = \\sigma(u)\\,(1-\\sigma(u))$.', sigmaSign: '$\\sigma\'(u) = \\sigma(u)\\,(1-\\sigma(u))$ — qavs ichida minus bilan.', sigmaSq: '$\\sigma\'(u) = \\sigma(u)\\,(1-\\sigma(u))$.',
        tanhSign: '$\\tanh\'(u) = 1 - \\tanh^2 u$ — minus bilan.', tanhSelf: '$\\tanh\'(u) = 1 - \\tanh^2 u$.',
        atXFinal: (F, v) => F + ' qatlam hosilasini x dan emas, uning argumenti ' + v + ' dan hisoblash kerak.',
      },
      perr: {
        char: (c) => 'Noma’lum belgi «' + c + '».', var: (c) => '«' + c + '» o‘zgaruvchisi bu yerda kerak emas.', paren: 'Qavs yopilmagan.',
        close: 'Ortiqcha yopuvchi qavs.', emptyParen: 'Bo‘sh qavslar.', end: 'Ifoda uzilib qolgan — uni oxiriga yetkazing.', arg: (f) => '«' + f + '» dan keyin argument kerak.',
        extra: 'Oxirida ortiqcha belgi.', op: 'Ketma-ket ikki amal belgisi.', empty: 'Maydon bo‘sh.',
      },
      fams: { pow: 'Darajalar', root: 'Ildizlar', trig: 'Trigonometriya', exp: 'Ko‘rsatkichli', log: 'Logarifmlar', arc: 'Teskari trigonometrik', ml: 'Neyron tarmoq funksiyalari', prod: 'Ko‘paytma va bo‘linma' },
      weakTitle: 'Zaif joylar', weakEmpty: 'Hozircha ma’lumot kam: bir nechta misol yeching.', weakNote: 'Generator siz xato qiladigan funksiyalarni ko‘proq beradi.',
      errorsOf: (a, b) => b + ' tadan ' + a + ' tasi xato bilan', reset: 'Statistikani tozalash', resetQ: 'Hisob va xatolar statistikasi tozalansinmi?',
      aiWait: 'AI misol tuzmoqda…', aiCancel: 'Bekor qilish', aiOffline: 'AI-yordamchi ishga tushirilmagan: AI misollarini kompyuteringizdagi Claude (claude-server) tuzadi. Ichki generator usiz ham ishlaydi.',
      aiSetup: 'AI’ni qanday yoqish mumkin', aiBad: 'AI trenajyor tekshira olmaydigan misol yubordi. Qayta urinib ko‘ring yoki generator misolini oling.', aiErr: 'AI xatosi:',
      aiSys: (lvl, lang, topic, recent) => [
        'Sen onlayn trenajyor uchun zanjir qoidasiga mashqlar tuzasan. FAQAT bitta JSON-obyekt bilan javob ber, Markdown va izohlarsiz:',
        '{"f": "<x ning funksiyasi>", "story": "<1–2 gap>"}',
        'f uchun qoidalar:',
        '— oddiy matn yozuvi: + - * / ^ va qavslar; funksiyalar sin, cos, tg, ctg, exp, ln, sqrt, arcsin, arctg, sigma (sigmoida), tanh; eksponenta — e^(...); o‘zgaruvchi faqat x; «y =» siz.',
        '— murakkablik: ' + lvl + '.',
        '— funksiya hech bo‘lmaganda uzunligi 1 bo‘lgan kesmada aniqlangan; koeffitsiyentlar — kichik butun sonlar; qo‘pol ifodalarsiz.',
        'story uchun qoidalar: ' + lang + '; bunday bog‘liqlik qayerda uchraydi (fizika, iqtisod, biologiya, neyron tarmoqlar…); yechimsiz va javobsiz.',
        topic ? 'O‘quvchidan mavzu: «' + topic + '».' : '',
        recent.length ? 'Bu funksiyalarni takrorlama: ' + recent.join('; ') + '.' : '',
      ].filter(Boolean).join('\n'),
      aiLvl: ['aynan ikkita ichma-ich funksiya: chiziqli funksiyadan tashqi funksiya (daraja, ildiz, sin, cos, e^u yoki ln)', 'aynan ikkita ichma-ich funksiya, istalgan asosiylari', 'aynan uchta ichma-ich funksiya', 'aynan to‘rtta ichma-ich funksiya', 'neyron tarmoqlardan funksiya: sigmoida, tanh, softplus ln(1+e^u) yoki a*x + b chiziqli qatlamdan kvadratik yo‘qotish', 'kamida bitta ko‘paytuvchisi murakkab funksiya bo‘lgan ko‘paytma, bo‘linma yoki yig‘indi'],
      aiLang: 'o‘zbek tilida (lotin yozuvida)', aiUser: 'Yangi misol tuz.', aiRetry: (f, why) => '«' + f + '» funksiyasi mos kelmadi (' + why + '). Boshqasini tuz.',
      aiWhy: { parse: 'o‘qib bo‘lmaydi', const: 'x ga bog‘liq emas', long: 'juda uzun', domain: 'deyarli hech qayerda aniqlanmagan', simple: 'ichma-ich funksiyalar yo‘q' },
      askQuote: (f, ans, step) => 'Zanjir qoidasi trenajyori. Misol: $y = ' + f + '$.' + (step ? ' Qadam: ' + step + '.' : '') + (ans ? ' Mening javobim: ' + ans + '.' : ''),
      askQ: 'Xatoim qayerda? Qadamma-qadam tushuntir, lekin tayyor javobni darhol aytma.', askQNo: 'Bu misolni qanday yechish kerak? Javobni aytmasdan, yo‘naltiruvchi maslahat ber.',
      section: 'Zanjir qoidasi trenajyori', back: 'Orqaga', clear: 'Tozalash',
    },
  };
  const LANG = I18N[(doc.documentElement.lang || '').slice(0, 2)] ? (doc.documentElement.lang || '').slice(0, 2) : 'ru';
  const T = I18N[LANG];
  const TL = LANG === 'en' ? 'en' : 'ru'; // запись функций: tan / tg
  const MACROS = TL === 'en' ? { '\\tg': '\\tan', '\\ctg': '\\cot', '\\arctg': '\\arctan' } : { '\\tg': '\\operatorname{tg}', '\\ctg': '\\operatorname{ctg}', '\\arctg': '\\operatorname{arctg}' };
  const DEC = LANG === 'en' ? '.' : ',';

  /* --------------------------------- помощники --------------------------------- */
  function H(tag, attrs, ...kids) {
    const el = doc.createElement(tag);
    if (attrs) for (const k in attrs) {
      const v = attrs[k];
      if (v === null || v === undefined || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    kids.flat().forEach((c) => c !== null && c !== undefined && c !== false && el.appendChild(typeof c === 'string' ? doc.createTextNode(c) : c));
    return el;
  }
  /** KaTeX в элемент; без KaTeX остаётся исходный TeX. */
  function K(texSrc, display) {
    const el = H('span', { class: display ? 'ct-math ct-display' : 'ct-math' });
    if (root.katex) {
      try {
        root.katex.render(texSrc, el, { displayMode: !!display, throwOnError: false, macros: Object.assign({}, MACROS) });
        return el;
      } catch (e) {
        /* ниже — текст */
      }
    }
    el.textContent = texSrc;
    return el;
  }
  /** Текст со вставками $…$ → узлы (текст — только textContent). */
  function M(str) {
    const out = [];
    const parts = String(str).split('$');
    parts.forEach((p, i) => {
      if (!p) return;
      out.push(i % 2 ? K(p, false) : doc.createTextNode(p));
    });
    return out;
  }
  const tx = (n) => CT.tex(n, TL);
  const $t = (n) => '$' + tx(n) + '$';
  function num(v) {
    if (!isFinite(v)) return '—';
    const a = Math.abs(v);
    let s = a !== 0 && (a < 1e-3 || a >= 1e6) ? v.toExponential(3) : String(+v.toFixed(a < 1 ? 4 : 3));
    s = s.replace('-', '−');
    return DEC === ',' ? s.replace('.', ',') : s;
  }
  /** Отношение как дробь p/q с небольшим знаменателем. */
  function ratioText(r) {
    for (let q = 1; q <= 12; q++) {
      const p = Math.round(r * q);
      if (Math.abs(p / q - r) < 1e-6) return q === 1 ? String(p).replace('-', '−') : '$' + (p < 0 ? '-' : '') + '\\frac{' + Math.abs(p) + '}{' + q + '}$';
    }
    return num(r);
  }
  const fmtTime = (ms) => {
    const s = Math.max(0, Math.round(ms / 1000));
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  };
  const shuffle = (a) => {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const dname = (v) => (v === 'y' ? 'y' : v);
  const dfrac = (top, bot) => '\\frac{d' + dname(top) + '}{d' + bot + '}';

  /* --------------------------------- хранилище --------------------------------- */
  const STORE = 'ct:v1';
  const DEFAULT = { level: 1, mode: 'steps', solved: 0, first: 0, streak: 0, best: 0, n: 0, stats: {}, keypad: null };
  function load() {
    try {
      const s = JSON.parse(root.localStorage.getItem(STORE) || 'null');
      return Object.assign({}, DEFAULT, s && typeof s === 'object' ? s : {});
    } catch (e) {
      return Object.assign({}, DEFAULT);
    }
  }
  function save() {
    try {
      root.localStorage.setItem(STORE, JSON.stringify(S));
    } catch (e) {
      /* приватный режим */
    }
  }
  let S = load();
  if (!(S.level >= 1 && S.level <= 6)) S.level = 1;
  if (S.mode !== 'steps' && S.mode !== 'answer') S.mode = 'steps';

  /* --------------------------------- семейства функций --------------------------------- */
  function famOf(F) {
    let g = F;
    for (let k = 0; k < 4; k++) {
      if (g.t === 'mul' || g.t === 'add') {
        const live = g.a.filter((c) => CT.vars(c).size);
        if (live.length !== 1) break;
        g = live[0];
      }
    }
    if (g.t === 'fn') return { sin: 'trig', cos: 'trig', tan: 'trig', cot: 'trig', exp: 'exp', ln: 'log', lg: 'log', arcsin: 'arc', arccos: 'arc', arctan: 'arc', sigma: 'ml', tanh: 'ml' }[g.f] || 'pow';
    if (g.t === 'pow') {
      if (!CT.vars(g.b).size) return 'exp';
      if (g.e.t === 'n' && g.e.q !== 1) return 'root';
    }
    return 'pow';
  }
  /** Правило дифференцирования для слоя (TeX) — для подсказки к звену. */
  function ruleOf(F, v) {
    const f = famOf(F);
    let g = F;
    for (let k = 0; k < 4 && (g.t === 'mul' || g.t === 'add'); k++) {
      const live = g.a.filter((c) => CT.vars(c).size);
      if (live.length !== 1) break;
      g = live[0];
    }
    const u = v;
    const R = {
      sin: `(\\sin ${u})' = \\cos ${u}`, cos: `(\\cos ${u})' = -\\sin ${u}`, tan: `(\\tg ${u})' = \\frac{1}{\\cos^2 ${u}}`, cot: `(\\ctg ${u})' = -\\frac{1}{\\sin^2 ${u}}`,
      exp: `(e^{${u}})' = e^{${u}}`, ln: `(\\ln ${u})' = \\frac{1}{${u}}`, arcsin: `(\\arcsin ${u})' = \\frac{1}{\\sqrt{1-${u}^2}}`, arctan: `(\\arctg ${u})' = \\frac{1}{1+${u}^2}`,
      arccos: `(\\arccos ${u})' = -\\frac{1}{\\sqrt{1-${u}^2}}`, sigma: `\\sigma'(${u}) = \\sigma(${u})\\,(1-\\sigma(${u}))`, tanh: `(\\tanh ${u})' = 1-\\tanh^2 ${u}`, lg: `(\\lg ${u})' = \\frac{1}{${u}\\ln 10}`,
    };
    let r;
    if (g.t === 'fn') r = R[g.f];
    else if (f === 'exp') r = `(a^{${u}})' = a^{${u}}\\ln a`;
    else if (f === 'root') r = `(\\sqrt{${u}})' = \\frac{1}{2\\sqrt{${u}}}, \\quad (${u}^{n})' = n\\,${u}^{n-1}`;
    else r = `(${u}^{n})' = n\\,${u}^{n-1}`;
    if (g !== F) r += `, \\quad (c\\cdot g)' = c\\cdot g'`;
    return r;
  }

  /* --------------------------------- поле ввода и клавиатура --------------------------------- */
  let activeField = null;
  function makeField(label, allowed, onEnter) {
    const input = H('input', { type: 'text', class: 'ct-field', autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', 'aria-label': label.aria || T.field, enterkeyhint: 'done' });
    const prev = H('div', { class: 'ct-preview', 'aria-live': 'off' });
    const err = H('div', { class: 'ct-perr', role: 'status' });
    const box = H('div', { class: 'ct-in' }, H('div', { class: 'ct-in-row' }, H('span', { class: 'ct-lbl', 'aria-hidden': 'true' }, K(label.tex, false)), input), prev, err);
    const api = { box, input, allowed, setState };
    function render() {
      const v = input.value;
      prev.replaceChildren();
      err.textContent = '';
      input.removeAttribute('aria-invalid');
      if (!v.trim()) return;
      try {
        const n = CT.parse(v, allowed);
        prev.append(H('span', { class: 'ct-prev-l' }, T.understood), K(tx(CT.tidy(n)), false));
      } catch (e) {
        if (!(e instanceof CT.ParseError)) throw e;
        const f = T.perr[e.code];
        err.textContent = typeof f === 'function' ? f(e.info === undefined ? '' : String(e.info)) : f || T.err.parse;
      }
    }
    function setState(state) {
      box.classList.toggle('ok', state === 'ok');
      box.classList.toggle('bad', state === 'bad');
      input.readOnly = state === 'ok';
    }
    input.addEventListener('input', () => {
      box.classList.remove('bad');
      render();
    });
    input.addEventListener('focus', () => {
      activeField = api;
      keypad.setVars(allowed);
      // клавиатура — прямо под активным полем
      if (box.nextElementSibling !== keypad.el) box.after(keypad.el);
    });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.isComposing) {
        e.preventDefault();
        onEnter();
      }
    });
    api.render = render;
    return api;
  }

  const keypad = (() => {
    const el = H('div', { class: 'ct-keys', role: 'group', 'aria-label': T.keypad });
    let vars = ['x'];
    const KEYS = [
      ['VAR'], ['x'], ['^', '^'], ['x²', '^2'], ['(', '('], [')', ')'], ['+', '+'], ['−', '-'], ['·', '*'], ['/', '/'],
      ['√', 'sqrt()'], ['sin', 'sin()'], ['cos', 'cos()'], [TL === 'en' ? 'tan' : 'tg', (TL === 'en' ? 'tan' : 'tg') + '()'], ['eˣ', 'e^()'], ['ln', 'ln()'],
      ['σ', 'sigma()'], ['π', 'pi'], ['←', 'LEFT'], ['→', 'RIGHT'], ['⌫', 'BS'],
    ];
    function insert(s, back) {
      const f = activeField;
      if (!f || f.input.readOnly) return;
      const i = f.input;
      const a = i.selectionStart === null ? i.value.length : i.selectionStart;
      const b = i.selectionEnd === null ? i.value.length : i.selectionEnd;
      if (s === 'BS') {
        if (a === b && a > 0) i.setRangeText('', a - 1, a, 'end');
        else i.setRangeText('', a, b, 'end');
      } else if (s === 'LEFT' || s === 'RIGHT') {
        const p = Math.max(0, Math.min(i.value.length, a + (s === 'LEFT' ? -1 : 1)));
        i.setSelectionRange(p, p);
      } else {
        i.setRangeText(s, a, b, 'end');
        if (back) {
          const p = a + back;
          i.setSelectionRange(p, p);
        }
      }
      i.dispatchEvent(new Event('input'));
      i.focus({ preventScroll: true });
    }
    function build() {
      el.replaceChildren();
      for (const [label, val] of KEYS) {
        // функция вставляется со скобками, курсор — внутрь
        const back = val && val.endsWith('()') ? val.length - 1 : 0;
        if (label === 'VAR') {
          vars.filter((v) => v !== 'x').forEach((v) => el.append(key(v, v)));
          continue;
        }
        el.append(key(label, val || label, back, val));
      }
    }
    function key(label, val, back, raw) {
      const b = H('button', { type: 'button', class: 'ct-key' + (label.length > 2 ? ' w' : ''), 'aria-label': raw === 'BS' ? '⌫' : label, text: label });
      b.addEventListener('mousedown', (e) => e.preventDefault());
      b.addEventListener('click', () => insert(val, back));
      return b;
    }
    build();
    return {
      el,
      setVars(v) {
        const next = v || ['x'];
        if (next.join() !== vars.join()) {
          vars = next.slice();
          build();
        }
      },
    };
  })();

  /* --------------------------------- приложение --------------------------------- */
  function App(host) {
    const st = { problem: null, steps: [], cur: 0, hints: 0, wrong: false, usedHelp: false, done: false, t0: 0, tEnd: 0, n: 0, busy: null, recent: [], lastAnswer: '' };

    // панель уровня и режима
    const levelBtns = T.levels.map((name, i) =>
      H('button', { type: 'button', class: 'ct-lv', 'aria-pressed': String(S.level === i + 1), title: T.levelHint[i], onclick: () => setLevel(i + 1) }, H('b', null, String(i + 1)), ' ' + name),
    );
    const modeBtns = [
      H('button', { type: 'button', 'aria-pressed': String(S.mode === 'steps'), onclick: () => setMode('steps') }, T.modeSteps),
      H('button', { type: 'button', 'aria-pressed': String(S.mode === 'answer'), onclick: () => setMode('answer') }, T.modeAnswer),
    ];
    const lvHint = H('p', { class: 'ct-lvhint' }, T.levelHint[S.level - 1]);
    const statEls = { solved: H('b'), first: H('b'), streak: H('b'), best: H('span', { class: 'ct-best' }), time: H('b', { class: 'ct-time' }) };
    const stats = H('div', { class: 'ct-stats' },
      H('span', null, T.solved + ' ', statEls.solved),
      H('span', null, T.first + ' ', statEls.first),
      H('span', null, T.streak + ' ', statEls.streak, ' ', statEls.best),
      H('span', { 'aria-hidden': 'true' }, '⏱ ', statEls.time));

    // карточка задачи
    const head = H('div', { class: 'ct-head' });
    const story = H('p', { class: 'ct-story', hidden: true });
    const taskBox = H('div', { class: 'ct-task' });
    const stepsBox = H('ol', { class: 'ct-steps' });
    const feedback = H('div', { class: 'ct-fb', role: 'status', 'aria-live': 'polite' });
    const hintBox = H('div', { class: 'ct-hints' });
    const btnCheck = H('button', { type: 'button', class: 'fv-btn primary', onclick: () => checkCurrent() }, T.check);
    const btnHint = H('button', { type: 'button', class: 'fv-btn', onclick: () => hint() }, T.hint);
    const btnSol = H('button', { type: 'button', class: 'fv-btn', onclick: () => showSolution() }, T.solution);
    const btnAsk = H('button', { type: 'button', class: 'fv-btn ct-ai-btn', onclick: () => askAI() }, T.askAI);
    const btnNext = H('button', { type: 'button', class: 'fv-btn primary ct-next', hidden: true, onclick: () => next() }, T.next + ' →');
    const kbToggle = H('button', { type: 'button', class: 'fv-btn ct-kb', 'aria-pressed': 'false', onclick: () => toggleKeys() }, '⌨ ' + T.keypad);
    const actions = H('div', { class: 'ct-actions' }, btnCheck, btnHint, btnSol, btnAsk, kbToggle, btnNext);
    const solBox = H('div', { class: 'ct-sol', hidden: true });
    const card = H('div', { class: 'ct-card' }, head, story, taskBox, stepsBox, hintBox, feedback, actions, keypad.el, solBox);

    // новый пример
    const topic = H('input', { type: 'text', class: 'ct-topic', placeholder: T.aiTopicPh, 'aria-label': T.aiTopic, maxlength: '80' });
    const aiStatus = H('div', { class: 'ct-aistatus', role: 'status', 'aria-live': 'polite' });
    const gen = H('div', { class: 'ct-gen' },
      H('button', { type: 'button', class: 'fv-btn', onclick: () => next() }, '🎲 ' + T.newGen),
      H('button', { type: 'button', class: 'fv-btn ct-ai-btn', onclick: () => fromAI() }, '✨ ' + T.newAI),
      topic);

    const weak = H('details', { class: 'ct-weak' }, H('summary', null, T.weakTitle), H('div', { class: 'ct-weak-body' }));
    host.replaceChildren(
      H('div', { class: 'ct-bar' },
        H('div', { class: 'ct-levels', role: 'group', 'aria-label': T.levelLabel }, levelBtns),
        H('div', { class: 'fv-seg' }, H('div', { class: 'fv-seg-btns', role: 'group', 'aria-label': T.modeLabel }, modeBtns))),
      lvHint, stats, card, gen, aiStatus, weak);

    const coarse = root.matchMedia && root.matchMedia('(pointer: coarse)').matches;
    let keysOn = S.keypad === null ? coarse : !!S.keypad;
    function toggleKeys(force) {
      keysOn = force === undefined ? !keysOn : force;
      if (force === undefined) {
        S.keypad = keysOn;
        save();
      }
      keypad.el.hidden = !keysOn;
      kbToggle.setAttribute('aria-pressed', String(keysOn));
      kbToggle.title = keysOn ? T.keypadOff : T.keypadOn;
      // на сенсорном экране с открытой клавиатурой тренажёра системная клавиатура не нужна
      host.querySelectorAll('.ct-field').forEach((i) => (coarse && keysOn ? i.setAttribute('inputmode', 'none') : i.removeAttribute('inputmode')));
    }
    toggleKeys(keysOn);

    // таймер
    setInterval(() => {
      if (st.problem && !st.done && !doc.hidden) statEls.time.textContent = fmtTime(Date.now() - st.t0);
    }, 1000);

    function renderStats() {
      statEls.solved.textContent = String(S.solved);
      statEls.first.textContent = S.solved ? Math.round((100 * S.first) / S.solved) + '%' : '—';
      statEls.streak.textContent = String(S.streak);
      statEls.best.textContent = '(' + T.best + ' ' + S.best + ')';
      renderWeak();
    }
    function renderWeak() {
      const body = weak.querySelector('.ct-weak-body');
      const rows = Object.keys(S.stats)
        .filter((f) => T.fams[f] && S.stats[f][0] >= 2)
        .map((f) => [f, S.stats[f][0], S.stats[f][1]])
        .sort((a, b) => b[2] / b[1] - a[2] / a[1]);
      body.replaceChildren();
      if (!rows.length) body.append(H('p', null, T.weakEmpty));
      else {
        body.append(H('ul', { class: 'ct-weak-list' }, rows.map(([f, a, e]) =>
          H('li', null, H('span', { class: 'ct-wn' }, T.fams[f]), H('span', { class: 'ct-wbar', 'aria-hidden': 'true' }, H('i', { style: 'width:' + Math.round((100 * e) / a) + '%' })), H('span', { class: 'ct-wv' }, T.errorsOf(e, a))))));
        body.append(H('p', { class: 'ct-weak-note' }, T.weakNote));
      }
      body.append(H('button', { type: 'button', class: 'fv-btn', onclick: () => {
        if (!root.confirm || root.confirm(T.resetQ)) {
          S = Object.assign({}, DEFAULT, { level: S.level, mode: S.mode, keypad: S.keypad });
          save();
          renderStats();
        }
      } }, T.reset));
    }

    function setLevel(l) {
      S.level = l;
      save();
      levelBtns.forEach((b, i) => b.setAttribute('aria-pressed', String(i + 1 === l)));
      lvHint.textContent = T.levelHint[l - 1];
      next();
    }
    function setMode(m) {
      S.mode = m;
      save();
      modeBtns[0].setAttribute('aria-pressed', String(m === 'steps'));
      modeBtns[1].setAttribute('aria-pressed', String(m === 'answer'));
      if (st.problem) show(st.problem);
    }

    /* ----------------------- показ задачи ----------------------- */
    function next() {
      cancelAI();
      const p = CT.generate(S.level, S.stats);
      if (p) {
        p.source = 'gen';
        show(p, true);
      }
    }
    function show(p, fresh) {
      st.problem = p;
      if (fresh) {
        st.n = ++S.n;
        save();
        st.t0 = Date.now();
        st.wrong = false;
        st.usedHelp = false;
        st.done = false;
        st.errFams = new Set();
        st.recent.unshift(CT.text(p.f, TL));
        st.recent.length = Math.min(st.recent.length, 6);
      }
      st.hints = 0;
      st.cur = 0;
      st.lastAnswer = '';
      head.replaceChildren(...[H('span', { class: 'ct-n' }, T.taskN(st.n)), H('span', { class: 'ct-lvl' }, T.level(p.level || S.level) + ' · ' + T.levels[(p.level || S.level) - 1]), p.source === 'ai' ? H('span', { class: 'ct-src' }, '✨ ' + T.fromAI) : null].filter(Boolean));
      story.hidden = !p.story;
      story.textContent = p.story || '';
      taskBox.replaceChildren(H('p', { class: 'ct-q' }, T.task + ':'), K('y = ' + tx(p.f), true));
      feedback.replaceChildren();
      hintBox.replaceChildren();
      solBox.hidden = true;
      solBox.replaceChildren();
      btnNext.hidden = !st.done;
      [btnCheck, btnHint, btnSol].forEach((b) => (b.disabled = st.done));
      buildSteps();
      toggleKeys(keysOn);
      statEls.time.textContent = fmtTime(st.done ? st.tEnd - st.t0 : Date.now() - st.t0);
    }

    /** Шаги: выбор внутренней функции и звено для каждого слоя, затем лист, затем ответ. */
    function buildSteps() {
      const p = st.problem;
      const ch = p.chain;
      st.steps = [];
      card.insertBefore(keypad.el, solBox); // клавиатура уходит из старых шагов
      stepsBox.replaceChildren();
      const stepMode = S.mode === 'steps' && ch.links.length > 0 && !(p.level === 6 || (p.source === 'ai' && ch.links.length === 0));
      if (S.mode === 'steps' && !stepMode) feedback.replaceChildren(H('p', { class: 'ct-note' }, T.stepsUnavailable));
      if (stepMode) {
        ch.links.forEach((L, j) => {
          st.steps.push({ kind: 'pick', j });
          st.steps.push({ kind: 'link', j });
        });
        st.steps.push({ kind: 'leaf' });
      }
      st.steps.push({ kind: 'final' });
      st.steps.forEach((s, i) => {
        s.li = H('li', { class: 'ct-step', hidden: i > 0 });
        stepsBox.append(s.li);
        renderStep(s, i);
      });
      activate(0);
    }
    const layerExpr = (j) => {
      const ch = st.problem.chain;
      return j === 0 ? st.problem.f : ch.links[j - 1].inner;
    };
    const varAbove = (j) => (j === 0 ? 'y' : st.problem.chain.links[j - 1].name);
    function renderStep(s, i) {
      const p = st.problem;
      const ch = p.chain;
      s.li.replaceChildren();
      if (s.kind === 'pick') {
        const L = ch.links[s.j];
        const E = layerExpr(s.j);
        s.li.append(H('p', { class: 'ct-sq' }, M(T.pickQ('$' + dname(varAbove(s.j)) + ' = ' + tx(E) + '$'))));
        const right = L.inner;
        const opts = [right];
        const add = (n) => n && !opts.some((o) => CT.key(o) === CT.key(n)) && opts.push(n);
        for (let k = s.j + 1; k < ch.links.length; k++) add(ch.links[k].inner);
        if (CT.key(ch.leaf) !== 'x') add(CT.X('x'));
        if (s.j > 0 || opts.length < 3) add(E);
        // внутренняя часть листа как ещё одна приманка
        if (opts.length < 4 && ch.leaf.t === 'add') add(ch.leaf.a.find((c) => CT.vars(c).size));
        const box = H('div', { class: 'ct-opts', role: 'group' });
        shuffle(opts.slice(0, 4)).forEach((o) => {
          const b = H('button', { type: 'button', class: 'ct-opt' }, K(tx(o), false));
          b.setAttribute('aria-label', CT.text(o, TL));
          b.addEventListener('click', () => {
            if (s.done) return;
            const ok = CT.key(o) === CT.key(right);
            if (ok) {
              s.done = true;
              b.classList.add('right');
              box.querySelectorAll('button').forEach((x) => (x.disabled = true));
              s.li.append(H('p', { class: 'ct-sdone' }, K(dname(varAbove(s.j)) + ' = ' + tx(L.F) + ',\\qquad ' + L.name + ' = ' + tx(L.inner), false)));
              say([H('p', { class: 'ct-ok' }, T.pickOk)]);
              activate(i + 1);
            } else {
              b.classList.add('wrong');
              b.disabled = true;
              miss(famOf(L.F));
              say([H('p', { class: 'ct-bad' }, CT.key(o) === CT.key(E) ? T.pickWhole : T.pickDeep)]);
            }
          });
          box.append(b);
        });
        s.li.append(box);
        s.focus = () => box.querySelector('button:not(:disabled)') && box.querySelector('button:not(:disabled)').focus({ preventScroll: true });
        return;
      }
      if (s.kind === 'link' || s.kind === 'leaf' || s.kind === 'final') {
        let label;
        let q;
        let allowed;
        if (s.kind === 'link') {
          const L = ch.links[s.j];
          label = { tex: dfrac(L.outerVar, L.name) + ' =' };
          q = T.linkQ('$' + dname(L.outerVar) + ' = ' + tx(L.F) + '$', '$' + L.name + '$');
          allowed = [L.name, 'x'];
        } else if (s.kind === 'leaf') {
          const last = ch.links[ch.links.length - 1];
          label = { tex: dfrac(last.name, 'x') + ' =' };
          q = T.leafQ('$' + last.name + ' = ' + tx(ch.leaf) + '$');
          allowed = ['x'];
        } else {
          label = { tex: '\\frac{dy}{dx} =' };
          q = st.steps.length > 1 ? T.finalQ : T.answerQ;
          allowed = ['x'];
        }
        s.field = makeField(label, allowed, () => checkCurrent());
        s.li.append(H('p', { class: 'ct-sq' }, M(q)));
        if (s.kind === 'final' && st.steps.length > 1) {
          const lst = ch.links.map((L) => dfrac(L.outerVar, L.name)).concat(dfrac(ch.links[ch.links.length - 1].name, 'x'));
          s.li.append(H('div', { class: 'ct-formula' }, K('\\frac{dy}{dx} = ' + lst.join('\\cdot '), false)));
        }
        s.li.append(s.field.box);
        if (s.kind === 'final' && st.steps.length > 1) {
          s.li.append(H('button', { type: 'button', class: 'fv-btn ct-asm', onclick: () => assemble(s) }, T.assemble));
        }
        s.focus = () => s.field.input.focus({ preventScroll: true });
      }
    }
    function activate(i) {
      st.cur = i;
      st.steps.forEach((s, k) => {
        s.li.hidden = k > i;
        s.li.classList.toggle('cur', k === i);
      });
      const s = st.steps[i];
      const isPick = s && s.kind === 'pick';
      btnCheck.hidden = isPick;
      if (s && s.field) keypad.setVars(s.field.allowed);
      // фокус переходим только по ходу решения, при открытии страницы его не трогаем
      if (s && s.focus && (i > 0 || host.contains(doc.activeElement))) setTimeout(() => s.focus(), 0);
    }
    /** «Собрать из звеньев»: введённые звенья, переменные заменены внутренними функциями. */
    function assemble(s) {
      const ch = st.problem.chain;
      const parts = [];
      for (const k of st.steps) {
        if ((k.kind === 'link' || k.kind === 'leaf') && k.value) {
          let n = k.value;
          for (let j = ch.links.length - 1; j >= 0; j--) n = CT.subst(n, ch.links[j].name, ch.links[j].inner);
          parts.push(n);
        }
      }
      if (!parts.length) return;
      const txt = parts.map((n) => {
        const t = CT.text(CT.tidy(n), TL);
        return /[+\-]/.test(t) || t.includes('/') ? '(' + t + ')' : t;
      }).join(' * ');
      s.field.input.value = txt;
      s.field.render();
      s.field.input.focus({ preventScroll: true });
    }

    /* ----------------------- проверка ----------------------- */
    function checkCurrent() {
      if (st.done) return;
      const s = st.steps[st.cur];
      if (!s || !s.field) return;
      const v = s.field.input.value;
      if (!v.trim()) {
        say([H('p', { class: 'ct-bad' }, T.err.empty)]);
        s.field.input.focus({ preventScroll: true });
        return;
      }
      st.lastAnswer = v;
      const r = CT.check(st.problem, v, s.kind, s.j);
      if (r.code === 'parse') {
        s.field.render();
        say([H('p', { class: 'ct-bad' }, T.err.parse + ' ' + (s.field.box.querySelector('.ct-perr').textContent || ''))]);
        return;
      }
      if (r.ok) {
        s.value = r.user;
        s.field.setState('ok');
        if (s.kind === 'final') return solved();
        say([H('p', { class: 'ct-ok' }, r.note === 'inX' ? T.noteInX : T.pickOk)]);
        activate(st.cur + 1);
        return;
      }
      s.field.setState('bad');
      st.wrong = true;
      const fam = r.link !== undefined ? famOf(st.problem.chain.links[r.link].F) : s.kind === 'link' ? famOf(st.problem.chain.links[s.j].F) : null;
      miss(fam);
      say(explain(r, s));
    }
    function miss(fam) {
      st.wrong = true;
      if (!st.errFams) st.errFams = new Set();
      if (fam) st.errFams.add(fam);
      else problemFams().forEach((f) => st.errFams.add(f));
    }
    function problemFams() {
      const p = st.problem;
      const f = p.chain.links.map((L) => famOf(L.F));
      if (p.level === 6) f.push('prod');
      if (!f.length) f.push('pow');
      return Array.from(new Set(f));
    }
    function layerTex(i) {
      const ch = st.problem.chain;
      if (i < ch.links.length) return '$' + dname(ch.links[i].outerVar) + ' = ' + tx(ch.links[i].F) + '$';
      return '$' + (ch.links.length ? ch.links[ch.links.length - 1].name : 'y') + ' = ' + tx(ch.leaf) + '$';
    }
    function explain(r, s) {
      const E = T.err;
      const ch = st.problem.chain;
      const out = [];
      const P = (...kids) => out.push(H('p', { class: 'ct-bad' }, ...kids));
      if (r.code === 'missing') {
        const list = r.miss.map((i) => (i < ch.links.length ? E.missingLayer(layerTex(i)) : E.missingLeaf(layerTex(i)))).join('; ');
        P(...M(E.missing(list)));
      } else if (r.code === 'atX') {
        const L = ch.links[s.j];
        P(...M(E.atX('$' + tx(L.F) + '$', '$' + L.name + '$')));
      } else if (r.code === 'atXFinal') {
        const L = ch.links[r.link];
        P(...M(E.atXFinal('$' + tx(L.F) + '$', '$' + L.name + '$')));
      } else if (r.code === 'tooMuch') {
        const L = ch.links[s.j];
        P(...M(E.tooMuch('$' + tx(L.F) + '$', '$' + L.name + '$')));
      } else if (r.code === 'factor') P(...M(E.factor(ratioText(r.ratio))));
      else if (E[r.code] && typeof E[r.code] === 'string') {
        const pre = r.link !== undefined ? E.layerOf('$' + tx(ch.links[r.link].F) + '$') : '';
        P(...M(pre + E[r.code]));
      }
      if (r.at && !['missing', 'sign'].includes(r.code)) {
        const vs = [];
        if (s.kind === 'link') vs.push(ch.links[s.j].name);
        out.push(H('p', { class: 'ct-bad ct-num' }, ...M(E.wrong(num(r.at.x) + vs.map((v) => ', ' + v + ' = ' + num(r.at.env[v])).join(''), num(r.at.user), num(r.at.ref)))));
      }
      if (!out.length) P(T.err.parse);
      return out;
    }
    function say(nodes) {
      feedback.replaceChildren(...nodes);
    }
    function solved() {
      st.done = true;
      st.tEnd = Date.now();
      const first = !st.wrong && !st.usedHelp;
      S.solved++;
      if (first) S.first++;
      S.streak = st.wrong || st.usedHelp ? 0 : S.streak + 1;
      S.best = Math.max(S.best, S.streak);
      problemFams().forEach((f) => {
        const a = S.stats[f] || [0, 0];
        S.stats[f] = [a[0] + 1, a[1] + (st.errFams && st.errFams.has(f) ? 1 : 0)];
      });
      save();
      renderStats();
      statEls.time.textContent = fmtTime(st.tEnd - st.t0);
      say([
        H('p', { class: 'ct-ok ct-win' }, (first ? T.rightFirst : T.right) + ' ' + T.solvedIn(fmtTime(st.tEnd - st.t0))),
        H('p', { class: 'ct-canon' }, T.canonical + ' ', K("y' = " + tx(st.problem.d), false)),
      ]);
      finish();
    }
    function finish() {
      [btnCheck, btnHint, btnSol].forEach((b) => (b.disabled = true));
      btnNext.hidden = false;
      st.steps.forEach((s) => {
        s.li.hidden = false;
        s.li.classList.remove('cur');
        if (s.field) s.field.input.readOnly = true;
        s.li.querySelectorAll('.ct-asm').forEach((b) => (b.disabled = true));
      });
      buildSolution();
      solBox.hidden = false;
      setTimeout(() => btnNext.focus({ preventScroll: true }), 0);
    }
    function failStats() {
      S.streak = 0;
      problemFams().forEach((f) => {
        const a = S.stats[f] || [0, 0];
        S.stats[f] = [a[0] + 1, a[1] + 1];
      });
      save();
      renderStats();
    }

    /* ----------------------- подсказки и решение ----------------------- */
    function hint() {
      if (st.done) return;
      st.usedHelp = true;
      const p = st.problem;
      const ch = p.chain;
      const s = st.steps[st.cur];
      const lines = [];
      if (s && s.kind === 'pick') {
        const L = ch.links[s.j];
        lines.push(M(T.hintSplit('$' + dname(varAbove(s.j)) + ' = ' + tx(L.F) + '$', '$' + L.name + ' = \\ldots$')));
      } else if (s && s.kind === 'link') {
        const L = ch.links[s.j];
        lines.push([T.rule + ' ', K(ruleOf(L.F, L.name), false)]);
      } else if (s && s.kind === 'leaf') {
        lines.push([T.rule + ' ', K("(c)' = 0,\\quad (x^n)' = n\\,x^{n-1},\\quad (\\sin x)' = \\cos x,\\quad (e^x)' = e^x,\\quad (\\ln x)' = \\frac1x", false)]);
      } else if (!ch.links.length) {
        lines.push(M(p.f.t === 'add' ? T.hintSum : T.hintProd));
        // вторая подсказка — производные частей, но не сам ответ
        const pp = productParts(p.f);
        const parts = pp || (p.f.t === 'add' ? p.f.a.filter((c) => CT.vars(c).size) : []);
        if (st.hints >= 1 && parts.length) lines.push([T.hintParts + ' ', K(parts.map((c) => '\\left(' + tx(c) + "\\right)' = " + tx(CT.diff(c))).join(',\\quad '), false)]);
        if (st.hints >= 2) lines.push([T.noMoreHints]);
      } else {
        const k = st.hints;
        if (k === 0) lines.push(M(T.hintSplit('$y = ' + tx(ch.links[0].F) + '$', '$' + ch.links[0].name + ' = ' + tx(ch.links[0].inner) + '$')));
        if (k >= 1) {
          const decomp = ch.links.map((L) => dname(L.outerVar) + ' = ' + tx(L.F)).concat((ch.links[ch.links.length - 1].name) + ' = ' + tx(ch.leaf)).join(',\\quad ');
          const lst = ch.links.map((L) => dfrac(L.outerVar, L.name)).concat(dfrac(ch.links[ch.links.length - 1].name, 'x'));
          lines.push([T.hintChain + ' ', K(decomp + ';\\qquad \\frac{dy}{dx} = ' + lst.join('\\cdot '), false)]);
        }
        if (k >= 2) {
          const ls = ch.links.map((L) => dfrac(L.outerVar, L.name) + ' = ' + tx(L.d)).concat(dfrac(ch.links[ch.links.length - 1].name, 'x') + ' = ' + tx(ch.leafD));
          lines.push([T.hintLinks + ' ', K(ls.join(',\\quad '), false)]);
        }
        if (k >= 3) lines.push([T.noMoreHints]);
      }
      st.hints++;
      hintBox.replaceChildren(...lines.map((l) => H('p', { class: 'ct-hint' }, '💡 ', ...l)));
    }
    function showSolution() {
      if (st.done) return;
      st.usedHelp = true;
      st.done = true;
      st.tEnd = Date.now();
      failStats();
      feedback.replaceChildren();
      finish();
    }
    const narrow = () => host.clientWidth < 560;
    /** Несколько равенств: в строку на широком экране, столбиком на узком. */
    const lines = (list) => (narrow() && list.length > 1 ? '\\begin{gathered}' + list.join('\\\\[2pt] ') + '\\end{gathered}' : list.join(',\\qquad '));
    /** y = A·B (или A/B = A·B⁻¹): два множителя для правила произведения. */
    function productParts(f) {
      if (f.t !== 'mul' || f.a.length < 2) return null;
      const k = f.a[0].t === 'n' ? 1 : 0;
      const live = f.a.slice(k);
      if (live.length < 2) return null;
      const A = k ? CT.mul(f.a[0], live[0]) : live[0];
      const B = live.length === 2 ? live[1] : CT.mul(...live.slice(1));
      return [CT.simplify(A), CT.simplify(B)];
    }
    function buildSolution() {
      const p = st.problem;
      const ch = p.chain;
      const rows = [];
      const row = (title, texSrc) => rows.push(H('li', null, H('p', null, title), H('div', { class: 'ct-eq' }, K(texSrc, true))));
      if (ch.links.length && p.level !== 6) {
        const decomp = ch.links.map((L) => dname(L.outerVar) + ' = ' + tx(L.F)).concat(ch.links[ch.links.length - 1].name + ' = ' + tx(ch.leaf));
        row(T.solSplit, lines(decomp));
        const lst = ch.links.map((L) => dfrac(L.outerVar, L.name)).concat(dfrac(ch.links[ch.links.length - 1].name, 'x'));
        row(T.solChain, '\\frac{dy}{dx} = ' + lst.join('\\cdot '));
        const ls = ch.links.map((L) => dfrac(L.outerVar, L.name) + ' = ' + tx(L.d)).concat(dfrac(ch.links[ch.links.length - 1].name, 'x') + ' = ' + tx(ch.leafD));
        row(T.solLinks, '\\begin{aligned}' + ls.map((l) => l.replace(' = ', ' &= ')).join('\\\\[2pt] ') + '\\end{aligned}');
        const fac = ch.links.map((L) => {
          let n = L.d;
          for (let j = ch.links.length - 1; j >= 0; j--) n = CT.subst(n, ch.links[j].name, ch.links[j].inner);
          return CT.simplify(n);
        }).concat([ch.leafD]);
        const wrap = (n) => (n.t === 'add' || (n.t === 'n' && n.p < 0) || (n.t === 'mul' && n.a[0].t === 'n' && n.a[0].p < 0) ? '\\left(' + tx(n) + '\\right)' : tx(n));
        row(T.solMult, '\\frac{dy}{dx} = ' + fac.map(wrap).join('\\cdot '));
        row(T.solSimp, "y' = " + tx(p.d));
      } else {
        const pp = productParts(p.f);
        if (pp) {
          const [Sa, Sb] = pp;
          const wrap = (n) => (n.t === 'add' ? '\\left(' + tx(n) + '\\right)' : tx(n));
          const t1 = '\\left(' + tx(Sa) + "\\right)'\\cdot " + wrap(Sb);
          const t2 = wrap(Sa) + '\\cdot\\left(' + tx(Sb) + "\\right)'";
          row(T.solProd, narrow() ? "\\begin{aligned} y' &= " + t1 + '\\\\ &\\quad + ' + t2 + '\\end{aligned}' : "y' = " + t1 + ' + ' + t2);
          row(T.hintParts.replace(':', ''), lines(["\\left(" + tx(Sa) + "\\right)' = " + tx(CT.diff(Sa)), '\\left(' + tx(Sb) + "\\right)' = " + tx(CT.diff(Sb))]));
        } else if (p.f.t === 'add') {
          row(T.hintParts.replace(':', ''), lines(p.f.a.filter((c) => CT.vars(c).size).map((c) => '\\left(' + tx(c) + "\\right)' = " + tx(CT.diff(c)))));
        }
        row(T.solDirect, "y' = " + tx(p.d));
      }
      solBox.replaceChildren(H('details', { class: 'ct-sold', open: true }, H('summary', null, T.solTitle), H('ol', { class: 'ct-solsteps' }, rows)));
    }

    /* ----------------------- ИИ ----------------------- */
    const ai = () => root.GBC && root.GBC.assistant && root.GBC.assistant.complete ? root.GBC.assistant : null;
    function cancelAI() {
      if (st.busy) {
        st.busy.abort();
        st.busy = null;
      }
      aiStatus.replaceChildren();
    }
    function parseAIReply(text) {
      const a = text.indexOf('{');
      const b = text.lastIndexOf('}');
      if (a >= 0 && b > a) {
        try {
          const j = JSON.parse(text.slice(a, b + 1));
          if (j && typeof j.f === 'string') return { f: j.f, story: typeof j.story === 'string' ? j.story : '' };
        } catch (e) {
          /* ниже — поиск по шаблону */
        }
      }
      const m = text.match(/"f"\s*:\s*"([^"]+)"/);
      return m ? { f: m[1], story: '' } : null;
    }
    async function fromAI() {
      const A = ai();
      cancelAI();
      if (!A) {
        aiStatus.replaceChildren(H('p', { class: 'ct-bad' }, T.aiOffline));
        return;
      }
      const ctl = new AbortController();
      st.busy = ctl;
      const lvl = S.level;
      aiStatus.replaceChildren(H('p', { class: 'ct-wait' }, H('span', { class: 'ct-spin', 'aria-hidden': 'true' }), T.aiWait + ' '), H('button', { type: 'button', class: 'fv-btn', onclick: () => cancelAI() }, T.aiCancel));
      const sys = T.aiSys(T.aiLvl[lvl - 1], T.aiLang, topic.value.trim().slice(0, 80), st.recent.slice(0, 6));
      const messages = [{ role: 'system', content: sys }, { role: 'user', content: T.aiUser }];
      try {
        for (let attempt = 0; attempt < 3; attempt++) {
          const reply = await A.complete(messages, { signal: ctl.signal });
          if (st.busy !== ctl) return;
          const j = parseAIReply(reply);
          const r = j ? CT.fromText(j.f, { level: lvl, source: 'ai', story: j.story, master: lvl === 6 }) : { error: 'parse' };
          if (r.problem && (lvl === 6 || r.problem.chain.links.length >= 1)) {
            r.problem.level = lvl;
            r.problem.source = 'ai';
            r.problem.story = (j.story || '').slice(0, 400);
            st.busy = null;
            aiStatus.replaceChildren();
            show(r.problem, true);
            return;
          }
          messages.push({ role: 'assistant', content: reply.slice(0, 600) }, { role: 'user', content: T.aiRetry(j ? j.f : reply.slice(0, 80), T.aiWhy[r.error] || r.error) });
        }
        st.busy = null;
        aiStatus.replaceChildren(H('p', { class: 'ct-bad' }, T.aiBad));
      } catch (e) {
        if (e.name === 'AbortError' || st.busy !== ctl) return;
        st.busy = null;
        if (e.kind === 'offline' || e.kind === 'forbidden' || e.kind === 'config') {
          aiStatus.replaceChildren(H('p', { class: 'ct-bad' }, T.aiOffline), H('button', { type: 'button', class: 'fv-btn', onclick: () => A.open(null) }, T.aiSetup));
        } else aiStatus.replaceChildren(H('p', { class: 'ct-bad' }, T.aiErr + ' ' + (e.message || '')));
      }
    }
    function askAI() {
      const A = ai();
      const p = st.problem;
      if (!p) return;
      const s = st.steps[st.cur];
      const links = p.chain.links;
      const stepName = s && s.kind === 'link' ? dfrac(links[s.j].outerVar, links[s.j].name) : s && s.kind === 'leaf' && links.length ? dfrac(links[links.length - 1].name, 'x') : '';
      const quote = { text: T.askQuote(tx(p.f), st.lastAnswer, stepName ? '$' + stepName + '$' : ''), section: T.section, context: '' };
      if (!A) {
        aiStatus.replaceChildren(H('p', { class: 'ct-bad' }, T.aiOffline));
        return;
      }
      A.ask(quote, st.lastAnswer && st.wrong ? T.askQ : T.askQNo);
    }

    renderStats();
    next();
    Object.defineProperty(host, '_ct', { value: { st, show, next } }); // для автоматических тестов страницы
  }

  function init() {
    doc.querySelectorAll('[data-ct]').forEach((host) => {
      if (host.dataset.ready) return;
      host.dataset.ready = '1';
      App(host);
    });
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init);
  else init();
})(typeof window !== 'undefined' ? window : globalThis);
