# my-blog

Личный блог [javharbek.uz](https://javharbek.uz) на трёх языках: русский, o‘zbekcha, English.

Статический сайт без зависимостей: HTML, CSS и немного JavaScript для интерактивных графиков. Готовые страницы лежат в репозитории, GitHub Pages ничего не собирает.

## Структура

```
index.html                 выбор языка (по языку браузера, затем по сохранённому выбору)
ru/ en/ uz/                главная каждого языка: hero, записи с поиском и фильтром, разделы, формула недели, исследования
ru/about/                  страница «Обо мне» (аналогично en/, uz/)
ru/<slug>/index.html       запись (аналогично en/, uz/)
ru/materials/              раздел «Материалы»: список шпаргалок и справочников (аналогично en/, uz/)
ru/materials/<slug>/       материал целиком, например ml-formulas — шпаргалка формул нейросетей
assets/css/site.css        единый стиль: токены светлой и тёмной темы, компоненты
assets/js/site.js          тема, память языка, поиск и фильтр, прогресс чтения
assets/js/analytics.js     Google Analytics 4 (GA_ID): только на javharbek.uz, не при Do Not Track/GPC и не после ?analytics=off,
                           без рекламных cookie; подключает head() в tools/build.py и 404.html
assets/js/sigmoid.js       интерактивные графики записи о сигмоиде
assets/js/neuron.js        «Формула одного нейрона»: 14 видов рисунков на FV (viz.js) — анимированная схема нейрона, каскад вкладов,
                           скалярное произведение, граница решения, 3D-поверхность, смещение, активации, вентили, фильтр 3×3, обучение;
                           для практикума — точки на плоскости, ломаная из ReLU, XOR через скрытый слой
                           и 3D-модель сети 3–3–1 (раздел «Нейрон внутри сети»): вращение, прямой и обратный проход,
                           щелчок по нейрону — «влёт» внутрь: входы, синапсы с весами, вклады, ядро Σ со смещением, график
                           активации, аксон; переход в соседний нейрон изнутри, выход по Esc; полноэкранный режим:
                           колёсико — масштаб к курсору, правая кнопка / Shift — сдвиг, инерция вращения, щипок на телефоне,
                           плавающие окна управления и формул, панель инструментов; без Fullscreen API — режим «на всё окно»
                           Функция активации каждого нейрона (или слоя): сигмоида, tanh, ReLU, Leaky ReLU, ELU, GELU, SiLU,
                           Softplus, тождественная, ступенька; при не-сигмоидном выходе потери — MSE вместо BCE
assets/js/materials.js     страница материала: формулы KaTeX, фильтр по группам, «раскрыть всё»
assets/js/practice.js      практикум «MAE и MSE на простых примерах»: раскрыть разборы, калькулятор с пошаговым решением
assets/js/ce-workbook.js   «Перекрёстная энтропия в Excel»: листы тетради в браузере (BCE, CE), зоны логарифма, sigmoid, тренировка ✓/✗
assets/files/              тетради для скачивания: cross-entropy-practice-<ru|en|uz>.xlsx (собирает tools/workbook_ce.py)
assets/js/assistant.js     ИИ-ассистент на каждой странице (ru/en/uz): выделение → «Спросить ИИ», Alt+I, панель чата
assets/js/markdown.js      безопасный Markdown ответов ассистента (перенесён из курса бустинга)
assets/css/assistant.css   стили панели ассистента + «мост» токенов к палитре блога
assets/img/javharbek.png   фото автора
tools/build.py             генератор страниц; тексты интерфейса, разделы, список записей, «Обо мне»
tools/content_sigmoid.py   тексты статьи о сигмоиде
tools/content_forward.py   статья «Формула Forward Pass» (ru, en, uz): прямой проход сети 2–3–2–1, 8 примеров; числа проверяет
                           check_numbers(): python3 tools/content_forward.py; рисунки — assets/js/forward.js
tools/content_chain.py     статья «Цепное правило» (ru, en, uz): определение, доказательство, одна и несколько переменных,
                           10 разборов; формулы проверяет SymPy: python3 tools/content_chain.py; рисунки — assets/js/chain.js
tools/chain_drills.py      56 примеров практикума с решениями по шагам (ru, en, uz); проверка: python3 tools/chain_drills.py
tools/content_deriv.py     статья «Производная, частная производная и градиент» (ru, en, uz): всё по определению, 11 разборов;
                           проверка: python3 tools/content_deriv.py; рисунки — assets/js/deriv.js,
                           7 анимаций раздела «Производная в движении» — assets/js/deriv-motion.js
tools/deriv_drills.py      46 примеров практикума, решённых по определению (ru, en, uz); проверка: python3 tools/deriv_drills.py
tools/content_trainer.py   «Тренажёр: цепное правило» (ru, en, uz): тексты страницы; примеры ввода сверяет с разбором
                           python3 tools/content_trainer.py (нужен Node)
assets/js/ct-core.js       ядро тренажёра без DOM: разбор ввода (неявное умножение, sin x, sin²x, e^x, √, «,»), символьная
                           производная и упрощение, TeX, разбор на слои, генератор 6 уровней, проверка ответа в 12 точках
                           и диагноз типичных ошибок; работает и в Node: require('./assets/js/ct-core.js')
assets/js/chain-trainer.js интерфейс тренажёра: уровни, «по шагам» / «сразу ответ», поле с предпросмотром формулы, экранная
                           клавиатура, подсказки, решение, слабые места (localStorage ct:v1); «Пример от ИИ» и «Спросить ИИ» —
                           через GBC.assistant.complete / ask (assistant.js)
tools/content_neuron.py    статья «Формула одного нейрона» (ru, en, uz) в блоках страниц формул; числа проверяют check_numbers()
                           и check_practice() (17 примеров раздела «Практикум», блок "example" в build.render_blocks):
                           python3 tools/content_neuron.py
tools/content_formulas.py  тексты шпаргалки формул (три языка)
tools/content_mae_mse.py   практикум MAE и MSE: 20 примеров, тексты на трёх языках; числа разборов считаются точными дробями
tools/content_ce_workbook.py  разбор Excel-тетради по перекрёстной энтропии: тексты на трёх языках, числа считаются из входов тетради
tools/workbook_ce.py       тетрадь для скачивания: оригинал (ru) и переводы (en, uz) из tools/workbooks/cross_entropy_practice.xlsx;
                           переводятся только тексты, формулы и графики остаются; сборка детерминирована
tools/workbooks/           исходные .xlsx автора (выгрузка из Google Таблиц без изменений)
.github/workflows/pages.yml деплой на GitHub Pages при пуше в main
```

## Новая запись

Добавьте запись в список `POSTS` в `tools/build.py`, тексты статьи положите в `tools/content_<slug>.py` по образцу `content_sigmoid.py`, добавьте функцию рендера, затем:

```
python3 tools/build.py
```

и закоммитьте результат вместе со скриптом.

## Новый материал

Материал — долгоживущая справочная страница в разделе «Материалы». Положите тексты в `tools/content_<slug>.py` по образцу `content_formulas.py`, добавьте его в список `MATERIALS` и функцию рендера в `tools/build.py`. Подпись со счётчиком в списке материалов модуль может задать функцией `count_label(lang)` (образец — `content_mae_mse.py`, «20 примеров»). Чтобы о материале узнали с главной, добавьте в `POSTS` новость с относительным `url` (`materials/<slug>/`): такая строка показывает «Открыть материал →».

## ИИ-ассистент

На каждой странице, которую собирает `tools/build.py` (функция `head()` подключает `assistant.css`, `markdown.js`
и `assistant.js`), есть ИИ-ассистент: выделите фрагмент → кнопка «Спросить ИИ» (или `Alt+I`, или значок чата в шапке)
→ панель справа. Ассистент видит страницу (заголовок, разделы), раздел и выделенный фрагмент; формулы уходят в TeX.
Интерфейс — на языке страницы.

* **Бэкенд** — `claude-server` из курсов (`https://jakharbek.github.io/ml_gradient_boosting/claude-server.zip`): Claude Code
  на компьютере читателя, ключ API не нужен. Локально (`http://localhost:8000`) работает сразу после `npm start`.
* **С сайта javharbek.uz** серверу нужно разрешить этот адрес: `CLAUDE_SERVER_ALLOWED_ORIGINS=https://javharbek.uz npm start`
  (PowerShell: `$env:CLAUDE_SERVER_ALLOWED_ORIGINS="https://javharbek.uz"; npm start`) — панель показывает эту команду сама.
  Chrome при первом запросе спросит разрешение «доступ к локальной сети» (Local Network Access) — его нужно дать.
* **Безопасность:** ответ модели собирается в DOM через `textContent` (`markdown.js`), ссылки — только http/https;
  запрос не включает `allow_tools`, `permission_mode`, `cwd`. Настройки и диалоги — в `localStorage` этого браузера
  (`assistant:settings`, `assistant:chat:<путь страницы>`), скриншоты не сохраняются.
* Лимит запроса — 22 000 символов (как в курсе: командная строка Windows).

## Дизайн

Текущий дизайн (`main`) собран по макету «Блог учёного-инженера»: Manrope для текста, STIX Two Text для формул, светлая и тёмная тема, переключатель RU / EN / UZ. Первая, минималистичная версия сохранена в ветке `design-v1-minimal`.

## Локально

```
python3 -m http.server 8000
```

и откройте http://localhost:8000.
