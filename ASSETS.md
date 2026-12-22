# Назви файлів для малюнків

Поклади файл у папку `assets/` з точною назвою — гра підхопить його сама, код міняти не треба.
Поки файлу немає, гра показує тимчасовий вигляд (жетон або рамку з іконкою).

**Формат:** `.webp` (можна й `.png`), прозорий фон, більша сторона ≈ 160 px, до 20 КБ.
**Стиль:** як у наявних — вигляд трохи згори, темний контур, дах і прапори кольору імперії.
**Кольори в назві:** `red`, `blue`, `green`, `yellow`. Усі літери малі.

## Нові споруди — по 4 файли

| Споруда | Файли | Що намалювати |
|---|---|---|
| Застава | `red_outpost.webp`, `blue_outpost.webp`, `green_outpost.webp`, `yellow_outpost.webp` | найміцніша вежа з брамою, вища за звичайну. Зараз — збільшена вежа |
| Хутір | `red_farmstead.webp`, `blue_farmstead.webp`, `green_farmstead.webp`, `yellow_farmstead.webp` | хата з коморою: дрова, сніп, камінь |
| Плац | `red_drill.webp`, `blue_drill.webp`, `green_drill.webp`, `yellow_drill.webp` | майданчик з опудалами й стійкою зі зброєю. Зараз — старий арсенал |
| Зодчівня | `red_craft.webp`, `blue_craft.webp`, `green_craft.webp`, `yellow_craft.webp` | майстерня зодчого: креслення, риштування, кран |
| Склад | `red_storage.webp`, `blue_storage.webp`, `green_storage.webp`, `yellow_storage.webp` | комора з ящиками й бочками |
| Аванпост | `neutral_avanpost.webp` (нічийний) і `red_avanpost.webp`, `blue_avanpost.webp`, `green_avanpost.webp`, `yellow_avanpost.webp` | висока дозорна вежа з вогнищем нагорі; нічийна — сіра, без прапорів. Зараз — звичайна вежа. Усього 5 файлів |
| Стіна (за бажанням) | `red_wall.webp`, `blue_wall.webp`, `green_wall.webp`, `yellow_wall.webp` | один сегмент, квадрат. Без файлу стіни з'єднуються самі, як зараз |

## Нейтральні монстри — по 1 файлу

| Монстр | Файл | Де живе |
|---|---|---|
| Вовк | `mob_wolf.webp` | зграї по 3 біля імперій |
| Розбійник | `mob_bandit.webp` | табори по 3 |
| Троль | `mob_troll.webp` | бічні мости (у грі в 1,5 раза більший) |
| Древній страж | `mob_guardian.webp` | Золота коса (у грі в 1,8 раза більший) |

Монстра малюй у тій самій позі, що й воїнів (`red_sword.webp`): вигляд згори, обличчям донизу.

## Дари ріки — за бажанням

`gift_wood.webp`, `gift_stone.webp`, `gift_food.webp`, `gift_gold.webp`. Без них показуються звичайні іконки ресурсів.

## Музика (`music/`)

| Файл | Коли грає |
|---|---|
| `main_menu_ost.mp3` | меню й лобі, по колу |
| `peace_music.mp3` | перші 83 секунди матчу |
| `horn.mp3` | ріг перед війною |
| `war_music.mp3`, `war_music_2.mp3`, `war_music_3.mp3` | війна, по черзі, з випадкового |
| `winter_ost.mp3` | від початку зими до кінця матчу, по колу |
| `win_ost.mp3` / `lose_ost.mp3` | екран перемоги / поразки |

## Уже не використовуються (можна видалити)

`music/truce.mp3`, `assets/*_proclaimer.webp`, `assets/*_traider.webp`.
