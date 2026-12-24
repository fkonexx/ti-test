# Чотири Імперії — онлайн RTS для 2–4 гравців

Стратегія в реальному часі. Один гравець створює кімнату, друзі заходять
за кодом зі своїх телефонів через одне посилання і грають разом.

Герої та споруди — анімовані спрайти на Canvas. Бекенд — Node.js + Socket.IO.

## Файли
- `index.html` — сторінка гри (меню, лобі, ігровий інтерфейс)
- `style.css` — оформлення
- `client.js` — логіка клієнта, інтерфейс, мережа
- `render.js` — рендер світу: плитки карти, територія, туман війни, мінімапа, фон меню
- `terrain.js` — земля, ріка, мости, гори, дерева
- `tutorial.js` — навчання «за руку»
- `i18n.js` — мови; `lang.js` — словник (українська | англійська | німецька)
- `screens.js` — підсумок бою, профіль, лідерборд, «Інформація»
- `changelog.js` — список змін для кнопки «Що нового» (і `CHANGELOG.md` — той самий список для GitHub)
- `modes.js` — режими, особливості долини, алхімія, Штурм (клієнт)
- `game.js` — ігрова логіка: генератор карти, ріка й мости, гільдія 1–20, перки, монстри, квести, зима
- `server.js`, `db.js` — сервер (кімнати, мережа) і база акаунтів
- `manifest.json` — щоб гру можна було «встановити» на головний екран
- `assets/` — картинки (WebP), `music/` — музика (MP3), `fonts/` — шрифти
- `icons.js` — SVG-іконки
- `sprites.js` і папка `sprites/` — анімовані герої та споруди
- `ASSETS.md` — назви файлів для нових малюнків

---

## Як грати
1. Один гравець тисне **«Створити кімнату»** → з'явиться код (напр. `ABC123`).
2. Друзі вводять цей код і тиснуть **«Приєднатися»**.
3. Коли всі в лобі — господар тисне **«Почати гру»** (мінімум 2 гравці).
4. Мета — знищити ворожі бази. Остання імперія перемагає.

**Керування (палець):**
- Тап по клітинці — вибір бази/юнітів або наказ руху обраному війську.
- Перетягування — рухає камеру.
- **Армія** — вибрати всіх своїх юнітів.
- **Створити** → Солдат / Лучник / Танк (з обраної бази чи казарми).
- **Будувати** → Шахта / Казарма / Вежа, далі тап по своїй клітинці.
- **Атака** — наступний тап відправить військо в атаку на ціль.

Юніти: Солдат (швидкий), Лучник (б'є здалеку), Танк (сильний, повільний).
Будівлі: База, Шахта (+ресурси), Казарма (робить військо), Вежа (сама стріляє).

---

## Запуск БЕЗ комп'ютера (тільки з телефона)

Найпростіший безкоштовний шлях — **GitHub + Render**. Усе робиться в браузері телефона.

### Крок 1. Завантаж файли на телефон
Збережи ці 5 файлів собі в телефон (вони вже є в цьому наборі):
`index.html`, `style.css`, `client.js`, `server.js`, `package.json`.

### Крок 2. Створи репозиторій на GitHub
1. Зайди на **github.com**, зареєструйся (безкоштовно).
2. Тисни **+** (вгорі) → **New repository**.
3. Назви його, напр. `three-empires`, зроби **Public**, тисни **Create repository**.
4. На сторінці репозиторію: **Add file → Upload files**.
5. Обери всі 5 файлів з телефона, тисни **Commit changes**.

> Важливо: файли мають лежати в корені репозиторію (не в підпапці).

### Крок 3. Задеплой на Render (безкоштовно)
1. Зайди на **render.com**, увійди через **GitHub**.
2. **New + → Web Service** → обери свій репозиторій `three-empires`.
3. Заповни:
   - **Runtime**: `Node`
   - **Build Command**: `npm install`
   - **Start Command**: `node server.js`
   - **Instance Type**: **Free**
4. Тисни **Create Web Service** і зачекай 1–2 хвилини (перший запуск).
5. Угорі з'явиться адреса типу **`https://three-empires-xxxx.onrender.com`**.

### Крок 4. Грайте
- Це посилання — і є ваша гра. Кинь його друзям у чат.
- Кожен відкриває його на своєму телефоні.
- Один тисне «Створити кімнату», решта вводять код. Господар — «Почати гру».

> На безкоштовному Render сервер «засинає» після ~15 хв без гравців.
> Тоді перше відкриття посилання триває ~30–60 сек (сервер прокидається) — це нормально.

---

## Альтернатива: Glitch (ще простіше, але менш стабільно)
1. Зайди на **glitch.com**, увійди.
2. **New project → Import from GitHub** → встав посилання на свій GitHub-репозиторій.
3. Glitch сам запустить сервер. Тисни **Share → Live site** — це і є посилання для друзів.

---

## Якщо колись буде комп'ютер (локальний запуск)
```bash
npm install
npm start
```
Відкрий `http://localhost:3000`. Щоб зайти з телефонів у тій самій Wi-Fi мережі —
використай локальну IP-адресу ПК, напр. `http://192.168.1.5:3000`.

## Перевірити гру самому (без друзів)
Відкрий посилання у 2–3 вкладках браузера. В одній створи кімнату,
в інших приєднайся за кодом — так можна протестувати мультиплеєр наодинці.

---

## Оновлення з 10.1.1 до 10.2 — що завантажити на GitHub

1. Замінити: `server.js`, `game.js`, `bots.js`, `db.js`, `client.js`, `modes.js`, `screens.js`, `index.html`, `style.css`, `lang.js`, `changelog.js`, `CHANGELOG.md`, `package.json`, `README.md`.
2. Папка `assets/`: додати `potion_life.webp`, `potion_fury.webp`, `potion_stone.webp`, `potion_wind.webp`.

База оновиться сама: у таблиці `matches` з’являться стовпці `mode` і `mod`. `/status.json` тепер показує навантаження кожного бою (`tickMs`: до 70 — добре).

---

## Оновлення з 10.1 до 10.1.1 — що завантажити на GitHub

Замінити: `server.js`, `db.js`, `client.js`, `index.html`, `style.css`, `lang.js`, `changelog.js`, `CHANGELOG.md`, `package.json`, `README.md`.
База оновиться сама: з’явиться таблиця `live_games` зі знімками боїв, що тривають. Знімки працюють лише з `DATABASE_URL`.
Стан сервера видно за адресою `/status.json`: коли запустився, скільки пам’яті займає, остання помилка.

---

## Оновлення з 10.0 до 10.1 — що завантажити на GitHub

1. **Новий файл `bots.js`** — без нього сервер не запуститься.
2. Замінити: `index.html`, `game.js`, `server.js`, `client.js`, `modes.js`, `lang.js`, `style.css`, `changelog.js`, `CHANGELOG.md`, `package.json`, `README.md`.

---

## Оновлення з 9.6 до 10.0 — що завантажити на GitHub

Змінилось багато, тому найпростіше завантажити весь вміст архіву поверх старого. Якщо частинами:

1. **Новий файл `modes.js`** — без нього гра не запуститься.
2. Замінити: `index.html`, `game.js`, `server.js`, `client.js`, `screens.js`, `sprites.js`, `tutorial.js`, `lang.js`, `style.css`, `changelog.js`, `CHANGELOG.md`, `package.json`, `README.md`, `ASSETS.md`.
3. Папка `sprites/`: замінити `atlas.json`, додати файли `shield*`, `axeman*`, `crossbow*`, `alchemist*`, `ktree*`.
4. Папка `assets/`: додати `knowledge_tree.webp` і файли `*_shield`, `*_axeman`, `*_crossbow`, `*_alchemist`.

---

## Оновлення з 9.5.2 до 9.6 — що завантажити на GitHub

Замінити: `game.js`, `server.js`, `db.js`, `client.js`, `screens.js`, `tutorial.js`, `lang.js`, `style.css`, `changelog.js`, `CHANGELOG.md`, `package.json`, `README.md`.
База даних оновиться сама під час першого запуску: у таблиці `users` з’явиться стовпець `draws` (нічиї).

---

## Оновлення з 9.5.1 до 9.5.2 — що завантажити на GitHub

Замінити: `render.js`, `terrain.js`, `client.js`, `changelog.js`, `CHANGELOG.md`, `package.json`, `README.md`.

---

## Оновлення з 9.5 до 9.5.1 — що завантажити на GitHub

Замінити: `client.js`, `style.css`, `lang.js`, `changelog.js`, `CHANGELOG.md`, `package.json`, `README.md`.

---

## Оновлення з 9.4 до 9.5 — що завантажити на GitHub

1. Нові файли: `tutorial.js`, `i18n.js`, `lang.js`.
2. Замінити: `game.js`, `server.js`, `client.js`, `render.js`, `screens.js`, `index.html`, `style.css`, `changelog.js`, `CHANGELOG.md`, `package.json`, `README.md`.
3. Папки `sprites`, `assets`, `music`, `fonts` і файл `db.js` — без змін.

---

## Оновлення з 9.3 до 9.4 — що завантажити на GitHub

1. Нові файли: `terrain.js`, `screens.js`.
2. Папка `sprites` — додати `ground.webp`, `terrain.webp`, `terrain_w.webp`, `terrain.json` і замінити `atlas.json`, `wall.webp`, `wall.m.webp`, `wall_w.webp`, `wall_w.m.webp`.
3. Замінити: `game.js`, `server.js`, `db.js`, `client.js`, `render.js`, `sprites.js`, `index.html`, `style.css`, `changelog.js`, `CHANGELOG.md`, `package.json`, `README.md`, `ASSETS.md`.
4. `assets`, `music`, `fonts`, `icons.js` — без змін. База акаунтів лишається як є.

---

## Оновлення з 9.2 до 9.3 — що завантажити на GitHub

1. **Нова папка `sprites`** — уся (110 файлів; GitHub приймає до 100 файлів за раз, тож завантаж двома частинами).
2. Новий файл `sprites.js`.
3. **Папка `assets`** — завантажити всю поверх старої (129 файлів, теж двома частинами).
4. Замінити: `game.js`, `server.js`, `client.js`, `render.js`, `index.html`, `changelog.js`, `CHANGELOG.md`, `package.json`, `README.md`, `ASSETS.md`.
5. `music`, `fonts`, `icons.js`, `style.css`, `db.js` — без змін. Старі `assets/*_arsenal.webp`, `*_proclaimer.webp`, `*_traider.webp` можна видалити.

---

## Оновлення з 9.1 до 9.2 — що завантажити на GitHub

1. Додати новий файл `icons.js`.
2. Замінити: `game.js`, `server.js`, `client.js`, `render.js`, `index.html`, `style.css`, `changelog.js`, `CHANGELOG.md`, `package.json`, `README.md`, `ASSETS.md`.
3. `assets`, `music`, `db.js` — без змін. Файл `fonts/fe-icons.woff2` більше не потрібен, його можна видалити.

---

## Оновлення з 9.0 до 9.1 — що завантажити на GitHub

1. **Нова папка `fonts`** — уся.
2. **Папка `music`** — додати 4 файли: `main_menu_ost.mp3`, `winter_ost.mp3`, `win_ost.mp3`, `lose_ost.mp3`.
3. Замінити: `game.js`, `server.js`, `client.js`, `render.js`, `index.html`, `style.css`, `changelog.js`, `CHANGELOG.md`, `package.json`, `README.md`. Додати `ASSETS.md`.
4. `assets`, `db.js`, `manifest.json` — без змін.

База гравців (акаунти й статистика) не змінюється.

---

## Оновлення до 9.0 — що завантажити на GitHub

1. **Новий файл `game.js`** — уся ігрова логіка (карта, ріка, мости, перки, монстри, зима). Без нього сервер не запуститься.
2. Замінити: `server.js`, `client.js`, `render.js`, `index.html`, `style.css`, `changelog.js`, `CHANGELOG.md`, `package.json`, `README.md`.
3. `assets`, `music`, `db.js`, `manifest.json` — без змін.

Render перезбереться автоматично після коміту (30–90 с). База гравців (акаунти й статистика) не змінюється.

### Як перевірити логіку без браузера
`node -e "const G=require('./game'); const s=G.initGame([0,1]); for(let i=0;i<5000;i++) G.step(s); console.log(s.t, s.winner)"`

---

## Оновлення до 8.0 — що завантажити на GitHub

1. Замінити: `index.html`, `style.css`, `client.js`, `server.js`, `package.json`.
2. Додати нові: `render.js`, `changelog.js`, `CHANGELOG.md`, `manifest.json`.
3. Папка `assets` — тепер картинки у форматі **`.webp`** (замість `.png`) + `icon-192.png`, `icon-512.png`. Залий усю папку. Старі `.png` можна видалити — гра їх більше не використовує.
4. Папка `music` — ті самі назви файлів, але менші (перекодовано). Заміни їх.

Render перезбереться автоматично після коміту (30–90 с).

### Як додати нову версію в «Що нового»
Відкрий `changelog.js`, додай новий блок **на початок** масиву (скопіюй попередній як зразок) і зміни `GAME_VERSION` у першому рядку `client.js`. Після оновлення в гравців на кнопці «Що нового» з'явиться позначка NEW.

### Нові спрайти
Ім'я файлу: `колір_назва.webp` (наприклад `blue_tower.webp`), розмір ~160 px по більшій стороні. Якщо файлу немає — об'єкт малюється простою фігурою.

Повний список назв для нових споруд і монстрів — у `ASSETS.md`.

## Подяки
Іконки — [game-icons.net](https://game-icons.net) (CC BY 3.0). Шрифти — Rubik і Alegreya SC (SIL Open Font License 1.1).
