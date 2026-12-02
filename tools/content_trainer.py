"""Page "The chain rule trainer" in three languages.

Built by tools/build.py (long_article). The trainer itself: assets/js/ct-core.js (the maths: parsing, derivatives,
checking, the generator) and assets/js/chain-trainer.js (the interface). The page texts are here; every input
example of the table "How to type an answer" is checked against the parser by tools/../scratchpad tests and by
check_inputs() below (python3 tools/content_trainer.py runs it through Node if Node is installed).
"""

SLUG = "chain-rule-trainer"
DATE = "2026-12-02"
MINUTES = 10
EXTRA_JS = ["chain-trainer"]

HERO = r"\frac{dy}{dx} = \frac{dy}{du}\cdot\frac{du}{dv}\cdot\frac{dv}{dx}"

TITLE = {
    "ru": "Тренажёр: цепное правило",
    "en": "Trainer: the chain rule",
    "uz": "Trenajyor: zanjir qoidasi",
}
EXCERPT = {
    "ru": "Бесконечные примеры на производную сложной функции — от разминки до функций нейросетей. Решайте прямо на странице, по шагам или сразу ответом: тренажёр проверяет каждое звено, узнаёт типичные ошибки и объясняет их. Примеры даёт генератор или ИИ-ассистент.",
    "en": "Endless problems on the derivative of a composite function, from a warm-up to neural network functions. Solve them right on the page, step by step or with the answer only: the trainer checks every link, recognises common mistakes and explains them. Problems come from the generator or from the AI assistant.",
    "uz": "Murakkab funksiya hosilasiga cheksiz misollar — qizdirishdan neyron tarmoq funksiyalarigacha. To‘g‘ridan-to‘g‘ri sahifada, qadamma-qadam yoki faqat javob bilan yeching: trenajyor har bir bo‘g‘inni tekshiradi, odatiy xatolarni taniydi va tushuntiradi. Misollarni generator yoki AI-yordamchi beradi.",
}
DEK = {
    "ru": "Без тетради и ручки: пример появляется на экране, вы разбираете его на слои, находите производную каждого звена и собираете ответ. Ответ вводится обычным текстом или кнопками, а под полем сразу видно, как тренажёр понял запись.",
    "en": "No notebook and no pen: a problem appears on the screen, you split it into layers, find the derivative of every link and assemble the answer. You type the answer as plain text or with buttons, and right under the field you see how the trainer read it.",
    "uz": "Daftar va ruchkasiz: misol ekranda paydo bo‘ladi, siz uni qatlamlarga ajratasiz, har bir bo‘g‘in hosilasini topasiz va javobni yig‘asiz. Javob oddiy matn yoki tugmalar bilan kiritiladi, maydon ostida esa trenajyor yozuvni qanday tushungani darhol ko‘rinadi.",
}
DESCRIPTION = {
    "ru": "Интерактивный тренажёр цепного правила: случайные примеры шести уровней и примеры от ИИ, решение по шагам прямо в браузере, проверка каждого звена и разбор типичных ошибок.",
    "en": "An interactive chain rule trainer: random problems at six levels and problems from the AI, step-by-step solving right in the browser, a check of every link and an explanation of common mistakes.",
    "uz": "Zanjir qoidasining interaktiv trenajyori: olti darajadagi tasodifiy misollar va AI misollari, brauzerning o‘zida qadamma-qadam yechish, har bir bo‘g‘inni tekshirish va odatiy xatolar tahlili.",
}
TAGS = {
    "ru": ["Тренажёр", "Производные", "Математический анализ"],
    "en": ["Trainer", "Derivatives", "Calculus"],
    "uz": ["Trenajyor", "Hosilalar", "Matematik analiz"],
}
RELATED = {
    "ru": [("../chain-rule/", "Цепное правило: производная сложной функции от определения до нейросетей", "Теория"),
           ("../derivative-gradient/", "Производная, частная производная и градиент", "Статья")],
    "en": [("../chain-rule/", "The chain rule: the derivative of a composite function from the definition to neural networks", "Theory"),
           ("../derivative-gradient/", "The derivative, the partial derivative and the gradient", "Article")],
    "uz": [("../chain-rule/", "Zanjir qoidasi: murakkab funksiya hosilasi — ta’rifdan neyron tarmoqlargacha", "Nazariya"),
           ("../derivative-gradient/", "Hosila, xususiy hosila va gradiyent", "Maqola")],
}

TRAINER = '<div class="ct" data-ct><noscript>{msg}</noscript></div>'
NOSCRIPT = {
    "ru": "Тренажёру нужен JavaScript: включите его в браузере.",
    "en": "The trainer needs JavaScript: turn it on in your browser.",
    "uz": "Trenajyorga JavaScript kerak: uni brauzerda yoqing.",
}

# How to type an answer: (what you type, how it is read). The inputs are checked against the parser by check_inputs().
INPUTS = [
    ("2x cos(x^2)", r"2x\cos\left(x^{2}\right)"),
    ("3*x^2*cos(x^3)", r"3x^{2}\cos\left(x^{3}\right)"),
    ("sin^2(3x)", r"\sin^{2}\left(3x\right)"),
    ("sin 2x", r"\sin\left(2x\right)"),
    ("e^(x^2)", r"e^{x^{2}}"),
    ("exp(-x)", r"e^{-x}"),
    ("sqrt(x^2+1)", r"\sqrt{x^{2} + 1}"),
    ("1/(x^2+1)", r"\frac{1}{x^{2} + 1}"),
    ("(2x+1)^-3", r"\frac{1}{\left(2x + 1\right)^{3}}"),
    ("ln x", r"\ln x"),
    ("tg(x^2)", r"\tg\left(x^{2}\right)"),
    ("arctg 2x", r"\arctg\left(2x\right)"),
    ("sigma(3x-1)", r"\sigma\left(3x - 1\right)"),
    ("0,5x", r"\frac{x}{2}"),
    ("x²", r"x^{2}"),
]


def _inputs_table(heads, notes, lang):
    rows = []
    for (src, t), note in zip(INPUTS, notes):
        if lang == "en":
            src = src.replace("arctg", "arctan").replace("tg(", "tan(")
        rows.append([f"<code>{src}</code>", f"${t}$" + (f" — {note}" if note else "")])
    return ("table", heads, rows)


# notes to the rows of INPUTS (empty: nothing to add)
_NOTES = {
    "ru": ["", "звёздочки можно ставить, а можно не ставить", "степень функции пишут и так: <code>sin(3x)^2</code>", "функция без скобок берёт ближайший множитель",
           "<code>e^2x</code> означает $e^2\\cdot x$ — показатель берите в скобки", "", "или <code>√(x^2+1)</code>", "", "минус в показателе можно без скобок",
           "<code>log</code> — тоже натуральный логарифм", "или <code>tan</code>", "или <code>arctan</code>, <code>atan</code>", "сигмоида; можно <code>σ(3x-1)</code>",
           "десятичная запятая или точка", "значки ² и ³ тоже понимаются"],
    "en": ["", "you may put the asterisks or leave them out", "a power of a function can also be typed as <code>sin(3x)^2</code>", "a function without brackets takes the nearest factor",
           "<code>e^2x</code> means $e^2\\cdot x$: put the exponent in brackets", "", "or <code>√(x^2+1)</code>", "", "a minus in the exponent needs no brackets",
           "<code>log</code> is the natural logarithm too", "or <code>tg</code>", "or <code>arctg</code>, <code>atan</code>", "the sigmoid; <code>σ(3x-1)</code> works too",
           "a decimal comma or a point", "the signs ² and ³ are read too"],
    "uz": ["", "yulduzchalarni qo‘yish ham, qo‘ymaslik ham mumkin", "funksiya darajasini shunday ham yozish mumkin: <code>sin(3x)^2</code>", "qavssiz funksiya eng yaqin ko‘paytuvchini oladi",
           "<code>e^2x</code> — bu $e^2\\cdot x$; ko‘rsatkichni qavsga oling", "", "yoki <code>√(x^2+1)</code>", "", "ko‘rsatkichdagi minusni qavssiz yozish mumkin",
           "<code>log</code> ham natural logarifm", "yoki <code>tan</code>", "yoki <code>arctan</code>, <code>atan</code>", "sigmoida; <code>σ(3x-1)</code> ham bo‘ladi",
           "o‘nli vergul yoki nuqta", "² va ³ belgilari ham tushuniladi"],
}

LEVELS = {
    "ru": [["1 · Разминка", "Два слоя: степень, корень, $\\sin$, $\\cos$, $e^u$ или $\\ln$ от линейной функции", r"$\sqrt{2x + 5}$"],
           ["2 · Два слоя", "Все основные функции, в том числе $\\tg$, $a^u$, $\\arctg$, $\\arcsin$; внутри — многочлены, $\\sin x$, $e^x$, $\\ln x$", r"$\cos\left(x^{2} + 4x + 3\right)$"],
           ["3 · Три слоя", "Три вложенные функции", r"$e^{\sin\left(\cos x\right)}$"],
           ["4 · Четыре слоя", "Четыре вложенные функции", r"$\sin^{2}\left(e^{\cos x}\right)$"],
           ["5 · Нейросети", "Сигмоида, $\\tanh$, softplus $\\ln(1 + e^u)$, логарифм правдоподобия и квадратичная потеря от $w x + b$", r"$\left(\sigma\left(2x - 1\right) - 1\right)^{2}$"],
           ["6 · Мастер", "Цепное правило внутри произведения, частного и суммы; решается сразу ответом", r"$x^{2}\cos^{3} x$"]],
    "en": [["1 · Warm-up", "Two layers: a power, a root, $\\sin$, $\\cos$, $e^u$ or $\\ln$ of a linear function", r"$\sqrt{2x + 5}$"],
           ["2 · Two layers", "All the basic functions, including $\\tg$, $a^u$, $\\arctg$, $\\arcsin$; inside: polynomials, $\\sin x$, $e^x$, $\\ln x$", r"$\cos\left(x^{2} + 4x + 3\right)$"],
           ["3 · Three layers", "Three nested functions", r"$e^{\sin\left(\cos x\right)}$"],
           ["4 · Four layers", "Four nested functions", r"$\sin^{2}\left(e^{\cos x}\right)$"],
           ["5 · Neural nets", "The sigmoid, $\\tanh$, softplus $\\ln(1 + e^u)$, the log-likelihood and the quadratic loss of $w x + b$", r"$\left(\sigma\left(2x - 1\right) - 1\right)^{2}$"],
           ["6 · Master", "The chain rule inside a product, a quotient and a sum; solved with the answer only", r"$x^{2}\cos^{3} x$"]],
    "uz": [["1 · Qizdirish", "Ikki qatlam: chiziqli funksiyadan daraja, ildiz, $\\sin$, $\\cos$, $e^u$ yoki $\\ln$", r"$\sqrt{2x + 5}$"],
           ["2 · Ikki qatlam", "Barcha asosiy funksiyalar, jumladan $\\tg$, $a^u$, $\\arctg$, $\\arcsin$; ichida — ko‘phadlar, $\\sin x$, $e^x$, $\\ln x$", r"$\cos\left(x^{2} + 4x + 3\right)$"],
           ["3 · Uch qatlam", "Uchta ichma-ich funksiya", r"$e^{\sin\left(\cos x\right)}$"],
           ["4 · To‘rt qatlam", "To‘rtta ichma-ich funksiya", r"$\sin^{2}\left(e^{\cos x}\right)$"],
           ["5 · Neyron tarmoqlar", "Sigmoida, $\\tanh$, softplus $\\ln(1 + e^u)$, haqiqatga o‘xshashlik logarifmi va $w x + b$ dan kvadratik yo‘qotish", r"$\left(\sigma\left(2x - 1\right) - 1\right)^{2}$"],
           ["6 · Usta", "Ko‘paytma, bo‘linma va yig‘indi ichidagi zanjir qoidasi; faqat javob bilan yechiladi", r"$x^{2}\cos^{3} x$"]],
}

SECTIONS = {
    "ru": [
        dict(id="trainer", title="Тренажёр", blocks=[
            ("html", TRAINER.replace("{msg}", NOSCRIPT["ru"])),
        ]),
        dict(id="how", title="Как решать по шагам", blocks=[
            ("p", "В режиме «По шагам» тренажёр ведёт по той же схеме, что и разборы в статье о цепном правиле. Каждый шаг проверяется сразу; следующий открывается, когда текущий решён."),
            ("ol", [
                "<b>Разбор на слои.</b> Тренажёр спрашивает, что стоит внутри внешней функции, и предлагает варианты. Внутренняя функция — это <i>весь</i> аргумент внешней, а не его кусок. После верного ответа появляется запись вида $y = u^3,\\ u = \\sin v$.",
                "<b>Производная каждого звена.</b> Внешний слой дифференцируют по <i>его собственной</i> переменной: для $y = u^3$ ответ $3u^2$, а не $3x^2$. Если сразу подставить внутреннюю функцию, тренажёр тоже засчитает ответ.",
                "<b>Самая внутренняя функция</b> — обычная производная по $x$.",
                "<b>Ответ.</b> Звенья перемножают и возвращаются к $x$. Кнопка «Собрать из звеньев» подставит введённые звенья в поле, а сократить и упростить ответ можно самому — тренажёр примет любую верную запись.",
            ]),
            ("p", "В режиме «Сразу ответ» остаётся одно поле — для тех, кто уже набил руку. Уровень «Мастер» решается только так: там цепное правило стоит внутри произведения, частного или суммы."),
            ("callout", "key", "Клавиши", "<b>Enter</b> — проверить; после верного ответа фокус на кнопке «Следующий пример», и Enter открывает новый пример. Экранная клавиатура (кнопка «Клавиатура») вставляет функции сразу со скобками и ставит курсор внутрь; на телефоне она открывается сама и заменяет системную."),
        ]),
        dict(id="input", title="Как вводить ответ", blocks=[
            ("p", "Ответ пишут так же, как в калькуляторе или в Python, только проще: умножение можно не ставить, скобки у функции — по желанию. Под полем сразу видно, как тренажёр понял запись, — если формула там не та, что вы имели в виду, поправьте ввод до проверки."),
            _inputs_table(["Ввод", "Как понимается"], _NOTES["ru"], "ru"),
            ("p", "В звеньях пошагового режима, кроме $x$, доступна переменная своего слоя: $u$, $v$, $w$ или $z$. Регистр букв не важен, пробелы — тоже."),
        ]),
        dict(id="check", title="Как тренажёр проверяет ответ", blocks=[
            ("p", "Одну и ту же производную можно записать по-разному: $-\\tg x$ и $-\\frac{\\sin x}{\\cos x}$, $\\frac{x}{\\sqrt{x^2+1}}$ и $x\\,(x^2 + 1)^{-1/2}$. Поэтому тренажёр не сравнивает строки, а вычисляет ваш ответ и верную производную в <b>12 точках</b>, где обе определены, и сравнивает числа с точностью до миллионной доли. Две разные элементарные функции, совпавшие во всех двенадцати случайных точках, на практике не встречаются, а точки у каждого примера свои."),
            ("p", "Верную производную тренажёр находит сам, символьно, по тем же правилам, что в статье: производные основных функций, правила суммы и произведения, цепное правило. Пример от ИИ проходит через тот же разбор — ИИ никогда не решает, верен ли ответ."),
            ("p", "Если ответ не совпал, тренажёр ищет причину. Он перебирает типичные ошибки и сравнивает ваш ответ с каждой из них в тех же точках:"),
            ("ul", [
                "забыт множитель — производная внутренней функции или одного из средних звеньев (тренажёр назовёт, какого именно);",
                "производная внешней функции взята от $x$, а не от внутренней функции: $\\cos x$ вместо $\\cos(2x + 1)$;",
                "в производную внешней функции подставлена производная внутренней: $F'(g'(x))$ вместо $F'(g(x))\\cdot g'(x)$;",
                "ошибка в формуле одного звена: показатель степени не уменьшен, потерян минус у косинуса, $(a^u)'$ без $\\ln a$, перепутаны $\\arcsin$ и $\\arctg$, неверная производная сигмоиды и другие;",
                "ответ отличается только знаком или постоянным множителем.",
            ]),
            ("p", "Если ни одна типичная ошибка не подошла, тренажёр показывает число: значение вашего выражения и верной производной в одной точке, например при $x = 1$. Этого обычно хватает, чтобы найти ошибку самому."),
        ]),
        dict(id="levels", title="Уровни", blocks=[
            ("table", ["Уровень", "Что внутри", "Пример"], LEVELS["ru"]),
            ("p", "Генератор подстраивается под вас: семейства функций, на которых вы ошибаетесь, выпадают чаще. Статистика — в блоке «Слабые места» под тренажёром; она, как и счёт, хранится только в этом браузере."),
        ]),
        dict(id="ai", title="Примеры и помощь от ИИ", blocks=[
            ("p", "Кнопка «Пример от ИИ» просит ИИ-ассистента блога составить пример нужного уровня — с коротким сюжетом: где такая зависимость встречается. В поле рядом можно задать тему: «физика», «экономика», «нейросети». Ассистент работает через claude-server — Claude на вашем компьютере, ключ API не нужен; как его запустить, показывает панель ассистента (значок чата в шапке)."),
            ("p", "Функцию от ИИ тренажёр сначала разбирает и проверяет: что в ней только $x$, что она определена на отрезке и в ней есть вложенные функции. Если пример не подошёл, ИИ получает причину и составляет другой. Производную и проверку ответа тренажёр всегда делает сам."),
            ("p", "Кнопка «Спросить ИИ» открывает панель ассистента с примером и вашим последним ответом и просит объяснить, где ошибка, не называя сразу готовый ответ. Без запущенного ассистента всё остальное — генератор, проверка, подсказки и решения — работает как обычно."),
        ]),
    ],
    "en": [
        dict(id="trainer", title="The trainer", blocks=[
            ("html", TRAINER.replace("{msg}", NOSCRIPT["en"])),
        ]),
        dict(id="how", title="How to solve step by step", blocks=[
            ("p", "In the “Step by step” mode the trainer follows the same scheme as the walkthroughs in the article on the chain rule. Every step is checked at once; the next one opens when the current one is solved."),
            ("ol", [
                "<b>Split into layers.</b> The trainer asks what sits inside the outer function and offers options. The inner function is the <i>whole</i> argument of the outer one, not a piece of it. After the right answer a record like $y = u^3,\\ u = \\sin v$ appears.",
                "<b>The derivative of every link.</b> The outer layer is differentiated with respect to <i>its own</i> variable: for $y = u^3$ the answer is $3u^2$, not $3x^2$. If you substitute the inner function right away, the trainer accepts that too.",
                "<b>The innermost function</b> is an ordinary derivative with respect to $x$.",
                "<b>The answer.</b> Multiply the links and return to $x$. The button “Assemble from the links” puts your links into the field, and you may cancel and simplify the answer yourself: the trainer accepts any correct form.",
            ]),
            ("p", "In the “Answer only” mode one field remains, for those who already have the knack. The “Master” level is solved only this way: there the chain rule sits inside a product, a quotient or a sum."),
            ("callout", "key", "Keys", "<b>Enter</b> checks; after a correct answer the focus moves to the “Next problem” button, and Enter opens a new problem. The on-screen keypad (the “Keypad” button) inserts functions together with brackets and puts the cursor inside; on a phone it opens by itself and replaces the system keyboard."),
        ]),
        dict(id="input", title="How to type an answer", blocks=[
            ("p", "You type the answer as in a calculator or in Python, only simpler: the multiplication sign is optional, and so are the brackets of a function. Right under the field you see how the trainer read the expression: if the formula there is not the one you meant, fix the input before checking."),
            _inputs_table(["Input", "Read as"], _NOTES["en"], "en"),
            ("p", "In the links of the step-by-step mode, besides $x$, the variable of the layer is available: $u$, $v$, $w$ or $z$. Letter case does not matter, and neither do spaces."),
        ]),
        dict(id="check", title="How the trainer checks an answer", blocks=[
            ("p", "The same derivative can be written in different ways: $-\\tg x$ and $-\\frac{\\sin x}{\\cos x}$, $\\frac{x}{\\sqrt{x^2+1}}$ and $x\\,(x^2 + 1)^{-1/2}$. So the trainer does not compare strings: it evaluates your answer and the right derivative at <b>12 points</b> where both are defined and compares the numbers to within a millionth. Two different elementary functions that coincide at all twelve random points do not occur in practice, and every problem has its own points."),
            ("p", "The trainer finds the right derivative itself, symbolically, by the same rules as in the article: the derivatives of the basic functions, the sum and product rules, the chain rule. A problem from the AI goes through the same analysis: the AI never decides whether an answer is right."),
            ("p", "If the answer does not match, the trainer looks for the cause. It goes through the common mistakes and compares your answer with each of them at the same points:"),
            ("ul", [
                "a missing factor: the derivative of the inner function or of one of the middle links (the trainer names which one);",
                "the derivative of the outer function taken at $x$ instead of the inner function: $\\cos x$ instead of $\\cos(2x + 1)$;",
                "the derivative of the inner function substituted into the derivative of the outer one: $F'(g'(x))$ instead of $F'(g(x))\\cdot g'(x)$;",
                "a mistake in the formula of one link: the exponent not lowered, the lost minus of the cosine, $(a^u)'$ without $\\ln a$, $\\arcsin$ and $\\arctg$ swapped, a wrong derivative of the sigmoid and others;",
                "an answer that differs only by its sign or by a constant factor.",
            ]),
            ("p", "If no common mistake fits, the trainer shows a number: the value of your expression and of the right derivative at one point, for example at $x = 1$. That is usually enough to find the mistake yourself."),
        ]),
        dict(id="levels", title="Levels", blocks=[
            ("table", ["Level", "What is inside", "Example"], LEVELS["en"]),
            ("p", "The generator adapts to you: the families of functions you make mistakes on come up more often. The statistics are in the “Weak spots” block under the trainer; like the score, they are kept only in this browser."),
        ]),
        dict(id="ai", title="Problems and help from the AI", blocks=[
            ("p", "The “Problem from the AI” button asks the blog’s AI assistant to write a problem of the chosen level, with a short story about where such a dependence occurs. In the field next to it you can set a topic: “physics”, “economics”, “neural networks”. The assistant works through claude-server, that is Claude on your computer, with no API key; the assistant panel (the chat icon in the header) shows how to start it."),
            ("p", "The trainer first parses and checks the function from the AI: that it contains only $x$, that it is defined on an interval and that it has nested functions. If a problem does not fit, the AI gets the reason and writes another one. The trainer always finds the derivative and checks the answer itself."),
            ("p", "The “Ask the AI” button opens the assistant panel with the problem and your last answer and asks it to explain where the mistake is without giving away the answer right away. Without a running assistant everything else works as usual: the generator, the checks, the hints and the solutions."),
        ]),
    ],
    "uz": [
        dict(id="trainer", title="Trenajyor", blocks=[
            ("html", TRAINER.replace("{msg}", NOSCRIPT["uz"])),
        ]),
        dict(id="how", title="Qadamma-qadam qanday yechiladi", blocks=[
            ("p", "«Qadamma-qadam» rejimida trenajyor zanjir qoidasi haqidagi maqoladagi tahlillar sxemasi bo‘yicha olib boradi. Har bir qadam darhol tekshiriladi; joriy qadam yechilgach, keyingisi ochiladi."),
            ("ol", [
                "<b>Qatlamlarga ajratish.</b> Trenajyor tashqi funksiya ichida nima turganini so‘raydi va variantlar taklif qiladi. Ichki funksiya — tashqi funksiyaning <i>butun</i> argumenti, uning bir bo‘lagi emas. To‘g‘ri javobdan keyin $y = u^3,\\ u = \\sin v$ kabi yozuv paydo bo‘ladi.",
                "<b>Har bir bo‘g‘in hosilasi.</b> Tashqi qatlam <i>o‘zining</i> o‘zgaruvchisi bo‘yicha differensiallanadi: $y = u^3$ uchun javob $3u^2$, $3x^2$ emas. Ichki funksiyani darhol qo‘ysangiz ham, trenajyor javobni qabul qiladi.",
                "<b>Eng ichki funksiya</b> — $x$ bo‘yicha oddiy hosila.",
                "<b>Javob.</b> Bo‘g‘inlar ko‘paytiriladi va $x$ ga qaytiladi. «Bo‘g‘inlardan yig‘ish» tugmasi kiritilgan bo‘g‘inlarni maydonga qo‘yadi, javobni esa o‘zingiz qisqartirib, soddalashtirishingiz mumkin — trenajyor istalgan to‘g‘ri yozuvni qabul qiladi.",
            ]),
            ("p", "«Faqat javob» rejimida bitta maydon qoladi — qo‘li kelib qolganlar uchun. «Usta» darajasi faqat shunday yechiladi: u yerda zanjir qoidasi ko‘paytma, bo‘linma yoki yig‘indi ichida turadi."),
            ("callout", "key", "Tugmalar", "<b>Enter</b> — tekshirish; to‘g‘ri javobdan keyin fokus «Keyingi misol» tugmasiga o‘tadi va Enter yangi misolni ochadi. Ekran klaviaturasi («Klaviatura» tugmasi) funksiyalarni qavslari bilan qo‘yadi va kursorni ichiga joylaydi; telefonda u o‘zi ochiladi va tizim klaviaturasi o‘rnini bosadi."),
        ]),
        dict(id="input", title="Javob qanday kiritiladi", blocks=[
            ("p", "Javob kalkulyator yoki Python’dagidek yoziladi, faqat soddaroq: ko‘paytirish belgisini qo‘ymasa ham bo‘ladi, funksiya qavslari — ixtiyoriy. Maydon ostida trenajyor yozuvni qanday tushungani darhol ko‘rinadi — u yerdagi formula siz nazarda tutgani bo‘lmasa, tekshirishdan oldin kiritishni tuzating."),
            _inputs_table(["Kiritish", "Qanday tushuniladi"], _NOTES["uz"], "uz"),
            ("p", "Qadamma-qadam rejimning bo‘g‘inlarida $x$ dan tashqari o‘z qatlamining o‘zgaruvchisi ham bor: $u$, $v$, $w$ yoki $z$. Harflar registri ham, bo‘shliqlar ham ahamiyatsiz."),
        ]),
        dict(id="check", title="Trenajyor javobni qanday tekshiradi", blocks=[
            ("p", "Bitta hosilani turlicha yozish mumkin: $-\\tg x$ va $-\\frac{\\sin x}{\\cos x}$, $\\frac{x}{\\sqrt{x^2+1}}$ va $x\\,(x^2 + 1)^{-1/2}$. Shuning uchun trenajyor satrlarni solishtirmaydi: javobingiz va to‘g‘ri hosilani ikkalasi ham aniqlangan <b>12 nuqtada</b> hisoblaydi va sonlarni milliondan bir aniqlikda solishtiradi. Barcha o‘n ikki tasodifiy nuqtada mos tushgan ikki xil elementar funksiya amalda uchramaydi, nuqtalar esa har bir misolda o‘zgacha."),
            ("p", "To‘g‘ri hosilani trenajyor o‘zi, simvolik ravishda, maqoladagi qoidalar bo‘yicha topadi: asosiy funksiyalar hosilalari, yig‘indi va ko‘paytma qoidalari, zanjir qoidasi. AI misoli ham xuddi shu tahlildan o‘tadi — javob to‘g‘rimi yoki yo‘qligini AI hech qachon hal qilmaydi."),
            ("p", "Javob mos kelmasa, trenajyor sababini qidiradi. U odatiy xatolarni birma-bir ko‘rib chiqadi va javobingizni har biri bilan o‘sha nuqtalarda solishtiradi:"),
            ("ul", [
                "ko‘paytuvchi unutilgan — ichki funksiya yoki o‘rta bo‘g‘inlardan birining hosilasi (trenajyor qaysi biri ekanini aytadi);",
                "tashqi funksiya hosilasi ichki funksiyadan emas, $x$ dan olingan: $\\cos(2x + 1)$ o‘rniga $\\cos x$;",
                "tashqi funksiya hosilasiga ichki funksiyaning hosilasi qo‘yilgan: $F'(g(x))\\cdot g'(x)$ o‘rniga $F'(g'(x))$;",
                "bitta bo‘g‘in formulasida xato: daraja ko‘rsatkichi kamaytirilmagan, kosinusning minusi yo‘qolgan, $(a^u)'$ da $\\ln a$ yo‘q, $\\arcsin$ va $\\arctg$ almashib ketgan, sigmoida hosilasi noto‘g‘ri va boshqalar;",
                "javob faqat ishorasi yoki o‘zgarmas ko‘paytuvchi bilan farq qiladi.",
            ]),
            ("p", "Hech bir odatiy xato mos kelmasa, trenajyor sonni ko‘rsatadi: ifodangiz va to‘g‘ri hosilaning bitta nuqtadagi, masalan $x = 1$ dagi qiymati. Odatda bu xatoni o‘zingiz topishingiz uchun yetarli."),
        ]),
        dict(id="levels", title="Darajalar", blocks=[
            ("table", ["Daraja", "Ichida nima bor", "Misol"], LEVELS["uz"]),
            ("p", "Generator sizga moslashadi: siz xato qiladigan funksiyalar oilalari ko‘proq tushadi. Statistika trenajyor ostidagi «Zaif joylar» blokida; u ham, hisob ham faqat shu brauzerda saqlanadi."),
        ]),
        dict(id="ai", title="AI’dan misollar va yordam", blocks=[
            ("p", "«AI’dan misol» tugmasi blogning AI-yordamchisidan kerakli darajadagi misolni qisqa syujet bilan tuzishni so‘raydi: bunday bog‘liqlik qayerda uchraydi. Yonidagi maydonda mavzuni berish mumkin: «fizika», «iqtisod», «neyron tarmoqlar». Yordamchi claude-server orqali ishlaydi — kompyuteringizdagi Claude, API kaliti kerak emas; uni qanday ishga tushirishni yordamchi paneli (sarlavhadagi chat belgisi) ko‘rsatadi."),
            ("p", "AI funksiyasini trenajyor avval tahlil qilib tekshiradi: unda faqat $x$ borligini, u kesmada aniqlanganini va unda ichma-ich funksiyalar borligini. Misol mos kelmasa, AI sababini oladi va boshqasini tuzadi. Hosilani topish va javobni tekshirishni trenajyor har doim o‘zi bajaradi."),
            ("p", "«AI’dan so‘rash» tugmasi yordamchi panelini misol va oxirgi javobingiz bilan ochadi va tayyor javobni darhol aytmasdan, xato qayerdaligini tushuntirishni so‘raydi. Yordamchi ishga tushirilmagan bo‘lsa ham, qolgan hammasi — generator, tekshiruv, maslahatlar va yechimlar — odatdagidek ishlaydi."),
        ]),
    ],
}


# \tg and \arctg are the trainer's KaTeX macros; on the page (auto-render) they become the notation of the language.
def _loc(v, lang):
    if isinstance(v, str):
        if lang == "en":
            return v.replace("\\arctg", "\\arctan").replace("\\tg", "\\tan")
        return v.replace("\\arctg", "\\operatorname{arctg}").replace("\\tg", "\\operatorname{tg}")
    if isinstance(v, tuple):
        return tuple(_loc(x, lang) for x in v)
    if isinstance(v, list):
        return [_loc(x, lang) for x in v]
    if isinstance(v, dict):
        return {k: _loc(x, lang) for k, x in v.items()}
    return v


SECTIONS = {lang: _loc(secs, lang) for lang, secs in SECTIONS.items()}


def check_inputs():
    """Every input of the table is read by the parser exactly as the table says (needs Node)."""
    import json, pathlib, shutil, subprocess
    node = shutil.which("node")
    if not node:
        print("node not found: input examples not checked")
        return
    core = pathlib.Path(__file__).resolve().parent.parent / "assets" / "js" / "ct-core.js"
    js = ("const CT=require(%s);const rows=%s;let bad=[];for(const [s,t] of rows){"
          "const got=CT.tex(CT.tidy(CT.parse(s)),'ru').replace('\\\\operatorname{tg}','\\\\tg').replace('\\\\operatorname{arctg}','\\\\arctg');"
          "if(got!==t)bad.push(s+' -> '+got+' (table: '+t+')')}console.log(JSON.stringify(bad))") % (json.dumps(str(core)), json.dumps(INPUTS))
    bad = json.loads(subprocess.run([node, "-e", js], capture_output=True, text=True, check=True).stdout)
    assert not bad, bad
    for lang in ("ru", "en", "uz"):
        assert len(_NOTES[lang]) == len(INPUTS)
    print("inputs ok")


if __name__ == "__main__":
    check_inputs()
