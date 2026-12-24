# Картинки гри

## `sprites/` — анімовані герої та споруди
- `atlas.json` — де в картинці лежить кожен кадр.
- `назва.webp` — усі кадри одного героя чи споруди, `назва.m.webp` — які місця фарбувати в колір команди.
- `назва_w.webp` — зимовий вигляд споруди.

- `ground.webp` — текстури землі, `terrain.webp` і `terrain_w.webp` — дерева, гори, мости влітку й узимку, `terrain.json` — де що лежить.

Ці файли зібрано програмою. Вручну замінити один кадр складно: краще попросити перемалювати.

## `assets/` — нерухомі картинки
Їх видно на картках «Будівництво» й «Найм», у меню та поки вантажиться анімація. Такий файл можна замінити своїм із тією самою назвою (`.webp`, прозорий фон, більша сторона ≈ 170 px).

- Герої та споруди: `red_`, `blue_`, `green_`, `yellow_` + назва (`sword`, `archer`, `spear`, `mage`, `healer`, `assassin`, `commander`, `shield`, `axeman`, `crossbow`, `alchemist`, `peecker` — розвідник, `ram`, `catapult`; `guild`, `barn` — казарма, `farm`, `wood` — лісорубка, `mine`, `tower`, `canon`, `workshop`, `bazaar`, `explosive` — міна, `flag`, `outpost`, `farmstead`, `drill`, `craft`, `storage`, `wall`, `avanpost`).
- Монстри: `mob_wolf`, `mob_bandit`, `mob_troll`, `mob_guardian`.
- Дари ріки: `gift_wood`, `gift_stone`, `gift_food`, `gift_gold`. Нічийний аванпост: `neutral_avanpost`.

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

`music/truce.mp3`, `assets/*_arsenal.webp`, `assets/*_proclaimer.webp`, `assets/*_traider.webp`.
