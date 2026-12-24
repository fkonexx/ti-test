// Список змін, який показує кнопка «Що нового» в головному меню.
// Нова версія — додай об'єкт НА ПОЧАТОК масиву і зміни GAME_VERSION у client.js.
window.CHANGELOG = [
  {
    v: '10.2', date: '24.12.2026', title: "Мегагерої",
    sections: [{ h: "⚔ Великі армії", items: ["Мегагерой: коли в тебе понад 50 воїнів, семеро однакових поруч самі стають одним великим.", "Золоте кільце під ним має сім поділок: скільки світиться, стільки воїнів живі.", "Великі бої навантажують сервер у кілька разів менше. Якщо він усе ж не встигає, гра сповільнюється, а не зависає."] }, { h: "🌳 Дерево знань", items: ["Від 5-ї хвилини очки ×2, від 10-ї ×3: відігратися можна й наприкінці.", "Хто відстає від першого на 10 000 очок, наймає швидше й бере з кола більше золота."] }, { h: "🧪 Алхімія", items: ["Нові малюнки зілль.", "Виправлено: на телефоні вікно алхіміка саме обирало «Камінь»."] }, { h: "🔧 Інше", items: ["Табори монстрів переїжджають, коли до них доростає зона твоєї гільдії.", "В історії боїв видно, який був режим."] }],
    en: { title: "Megaheroes", sections: [{ h: "⚔ Big armies", items: ["Megahero: once you have over 50 warriors, seven of a kind standing together merge into one big one.", "The golden ring under it has seven segments: each lit one is a living warrior.", "Big battles put several times less load on the server. If it still can’t keep up, the game slows down instead of freezing."] }, { h: "🌳 Tree of Knowledge", items: ["Points ×2 from minute 5 and ×3 from minute 10: a comeback is possible even late.", "Trailing the leader by 10,000 points, you hire faster and get more gold from the circle."] }, { h: "🧪 Alchemy", items: ["New potion art.", "Fixed: on phones the alchemist’s window picked “Stone” by itself."] }, { h: "🔧 Other", items: ["Monster camps move away when your guild’s zone grows up to them.", "The match history shows which mode was played."] }] },
    de: { title: "Megahelden", sections: [{ h: "⚔ Große Armeen", items: ["Megaheld: Ab über 50 Kriegern verschmelzen sieben gleiche nebeneinander zu einem großen.", "Der goldene Ring darunter hat sieben Abschnitte: Jeder leuchtende ist ein lebender Krieger.", "Große Schlachten belasten den Server um ein Vielfaches weniger. Kommt er trotzdem nicht nach, wird das Spiel langsamer, statt einzufrieren."] }, { h: "🌳 Baum der Weisheit", items: ["Punkte ×2 ab Minute 5 und ×3 ab Minute 10: Aufholen geht auch spät noch.", "Wer 10.000 Punkte hinter dem Ersten liegt, wirbt schneller an und bekommt mehr Gold aus dem Kreis."] }, { h: "🧪 Alchemie", items: ["Neue Bilder für die Tränke.", "Behoben: Auf dem Handy wählte das Fenster des Alchemisten von selbst „Stein“."] }, { h: "🔧 Sonstiges", items: ["Monsterlager ziehen um, wenn die Zone deiner Gilde bis zu ihnen wächst.", "Der Kampfverlauf zeigt den gespielten Modus."] }] },
  },
  {
    v: '10.1.1', date: '24.12.2026', title: "Бій більше не губиться",
    sections: [{ h: "🔧 Виправлено", items: ["Якщо зв’язок обірвався або сервер перезапустився, гра сама повертає тебе в той самий бій.", "Бій чекає на гравців 5 хвилин, навіть коли відпали всі.", "Після перезапуску сервера більше не треба входити в акаунт заново.", "Виправлено помилку, через яку сервер міг упасти посеред бою."] }],
    en: { title: "Matches no longer get lost", sections: [{ h: "🔧 Fixed", items: ["If the connection drops or the server restarts, the game brings you back into the same match by itself.", "A match waits 5 minutes for its players, even if everyone dropped out.", "You no longer have to sign in again after a server restart.", "Fixed an error that could crash the server mid-match."] }] },
    de: { title: "Kämpfe gehen nicht mehr verloren", sections: [{ h: "🔧 Behoben", items: ["Bricht die Verbindung ab oder startet der Server neu, bringt dich das Spiel von selbst in denselben Kampf zurück.", "Ein Kampf wartet 5 Minuten auf seine Spieler, auch wenn alle weg sind.", "Nach einem Serverneustart musst du dich nicht mehr neu anmelden.", "Ein Fehler, der den Server mitten im Kampf abstürzen lassen konnte, ist behoben."] }] },
  },
  {
    v: '10.1', date: '24.12.2026', title: "Боти",
    sections: [{ h: "🤖 Боти", items: ["У кімнаті є кнопка «Додати бота»: до трьох ботів, три рівні. Тапни рівень, щоб змінити його.", "Боти грають у всіх режимах за тими самими правилами, що й люди.", "Новий гравець займає місце бота, а за кодом кімнати може зайти навіть посеред бою.", "Бій лише з ботами не йде в статистику."] }, { h: "🎮 Режими", items: ["Через «Грати» особливість долини тепер відкривається лише на старті. У кімнаті з друзями її видно й можна змінити."] }, { h: "🔧 Виправлено", items: ["Дерево знань стоїть рівно посередині острова й кола."] }],
    en: { title: "Bots", sections: [{ h: "🤖 Bots", items: ["Rooms now have an “Add a bot” button: up to three bots, three levels. Tap the level to change it.", "Bots play every mode by the same rules as people.", "A new player takes a bot’s seat, and with the room code can even join mid-match.", "Matches against bots only don’t count in your stats."] }, { h: "🎮 Modes", items: ["With “Play” the valley twist is now revealed only at the start. In a room with friends you can see and change it."] }, { h: "🔧 Fixed", items: ["The Tree of Knowledge stands exactly in the middle of the island and the circle."] }] },
    de: { title: "Bots", sections: [{ h: "🤖 Bots", items: ["In Räumen gibt es jetzt „Bot hinzufügen“: bis zu drei Bots, drei Stufen. Tippe auf die Stufe, um sie zu ändern.", "Bots spielen alle Modi nach denselben Regeln wie Menschen.", "Ein neuer Spieler übernimmt den Platz eines Bots, mit dem Raumcode sogar mitten im Kampf.", "Kämpfe nur gegen Bots zählen nicht für die Statistik."] }, { h: "🎮 Modi", items: ["Über „Spielen“ wird die Laune des Tals erst beim Start enthüllt. Im Raum mit Freunden ist sie sichtbar und änderbar."] }, { h: "🔧 Behoben", items: ["Der Baum der Weisheit steht genau in der Mitte der Insel und des Kreises."] }] },
  },
  {
    v: '10.0', date: '24.12.2026', title: "Нові режими, герої й алхімія",
    sections: [{ h: "🎮 Режими", items: ["«Грати» тепер пропонує три режими. У кімнаті з друзями режим обирає господар.", "Дерево знань: 15 хвилин, очки за воїнів біля Дерева, безсмертні Застави, без стін.", "Характер долини: бій з однією з 13 особливостей, від густих лісів до безкінечного золота."] }, { h: "⚔ Герої", items: ["Щитоносець (Плац 2): вежі й пушки стріляють спершу в нього.", "Лісоруб (Плац 2): ламає споруди краще за інших звичайних.", "Арбалетниця (Плац 4): стріляє рідко, але дуже боляче. Не більше семи."] }, { h: "🧪 Алхімія", items: ["Дім алхіміка (Зодчівня 3) варить зілля на всю армію: Життя, Лють, Камінь або Вітер. Діє 2 хвилини."] }, { h: "✨ Менше натискань", items: ["Штурм: військо збирається біля ворога, чекає облогу й б’є разом.", "Повтор найму й точка збору для казарм.", "Розвідник може сам збирати дари, які бачить.", "Кнопка тривоги веде туди, де б’ють твою базу."] }, { h: "⚖ Баланс", items: ["За зруйновану споруду нападник отримує частину її ціни.", "Послаблення власної армії діє в усій зоні будівництва.", "«Великий мур»: стіни ще й самі лікуються."] }],
    en: { title: "New modes, heroes and alchemy", sections: [{ h: "🎮 Modes", items: ["“Play” now offers three modes. In a room with friends the host picks the mode.", "Tree of Knowledge: 15 minutes, points for warriors by the Tree, immortal Bastions, no walls.", "Valley twist: a match with one of 13 twists, from dense forests to endless gold."] }, { h: "⚔ Heroes", items: ["Shieldbearer (Drill Yard 2): towers and cannons shoot at him first.", "Lumberjack (Drill Yard 2): breaks buildings better than other standard heroes.", "Crossbow woman (Drill Yard 4): shoots rarely but hits very hard. No more than seven."] }, { h: "🧪 Alchemy", items: ["The alchemist’s house (Masons’ Lodge 3) brews potions for the whole army: Life, Fury, Stone or Wind. They last 2 minutes."] }, { h: "✨ Fewer taps", items: ["Assault: the army gathers near the enemy, waits for siege and strikes together.", "Repeat hiring and a rally point for barracks.", "The scout can collect gifts it sees on its own.", "The alarm button takes you to where your base is under attack."] }, { h: "⚖ Balance", items: ["Destroying a building gives the attacker part of its price.", "Your own army is weaker in the whole building zone.", "“Great wall”: walls now also repair themselves."] }] },
    de: { title: "Neue Modi, Helden und Alchemie", sections: [{ h: "🎮 Modi", items: ["„Spielen“ bietet jetzt drei Modi. Im Raum mit Freunden wählt der Gastgeber.", "Baum der Weisheit: 15 Minuten, Punkte für Krieger am Baum, unzerstörbare Bastionen, keine Mauern.", "Laune des Tals: ein Kampf mit einer von 13 Besonderheiten, von dichten Wäldern bis zu unendlich Gold."] }, { h: "⚔ Helden", items: ["Schildträger (Übungsplatz 2): Türme und Kanonen schießen zuerst auf ihn.", "Holzfäller (Übungsplatz 2): bricht Gebäude besser als andere Standardhelden.", "Armbrustschützin (Übungsplatz 4): schießt selten, trifft aber sehr hart. Höchstens sieben."] }, { h: "🧪 Alchemie", items: ["Das Haus des Alchemisten (Bauhütte 3) braut Tränke für die ganze Armee: Leben, Zorn, Stein oder Wind. Sie wirken 2 Minuten."] }, { h: "✨ Weniger Tippen", items: ["Sturm: Die Armee sammelt sich beim Feind, wartet auf die Belagerung und schlägt gemeinsam zu.", "Wiederholtes Anwerben und ein Sammelpunkt für Kasernen.", "Der Späher kann sichtbare Gaben selbst sammeln.", "Der Alarmknopf führt dorthin, wo deine Basis angegriffen wird."] }, { h: "⚖ Balance", items: ["Für ein zerstörtes Gebäude bekommt der Angreifer einen Teil des Preises.", "Die eigene Armee ist in der ganzen Bauzone schwächer.", "„Große Mauer“: Mauern reparieren sich jetzt auch selbst."] }] },
  },
  {
    v: '9.6', date: '24.12.2026', title: "Нова облога й перки",
    sections: [{ h: "⚔ Облога й бій", items: ["Вороже місто знову можна взяти. Облога б’є споруди ×2,5, стандартні воїни ×0,7, елітні ×0,85.", "Споруди б’ють стандартних воїнів ×1,3, елітних ×1.", "Тапни ворожу споруду, і військо штурмує: спершу знімає вежі, пушки й Заставу поруч, а не біжить повз них.", "Вибух пушки, катапульти чи мага зачіпає ціль і ще щонайбільше трьох поруч.", "За 10 клітинок від своєї гільдії власне військо має −20% HP і −15% шкоди."] }, { h: "✨ Гільдія", items: ["Слави приблизно в 1,6 раза більше з усіх джерел.", "17 нових або змінених перків. Найманці тепер безкоштовні: 6 мечників, 4 лучниці й жрець на 2 хвилини.", "Вікно гільдії більше не змінює розмір. На телефоні воно має три вкладки, а перк у дереві можна натиснути й прочитати.", "Кнопка вміння й картки перків надійніше ловлять дотик."] }, { h: "📊 Зручність", items: ["Наведи на ресурс або натисни його, щоб побачити дохід за хвилину.", "У профілі й історії боїв є нічиї."] }],
    en: { title: "New sieges and perks", sections: [{ h: "⚔ Siege and combat", items: ["Enemy bases can be taken again. Siege hits buildings ×2.5, standard heroes ×0.7, elite ×0.85.", "Buildings hit standard heroes ×1.3 and elite ×1.", "Tap an enemy building to storm it: the army first takes down towers, cannons and the Bastion nearby instead of running past them.", "Splash from cannons, catapults and mages hits the target and at most three others.", "Within 10 cells of your own guild your army has −20% HP and −15% damage."] }, { h: "✨ Guild", items: ["About 1.6 times more glory from every source.", "17 new or changed perks. Mercenaries are now free: 6 swordsmen, 4 archers and a priest for 2 minutes.", "The guild window no longer changes size. On phones it has three tabs, and you can tap a perk in the tree to read it.", "The ability button and perk cards react to touch more reliably."] }, { h: "📊 Comfort", items: ["Hover over or tap a resource to see its income per minute.", "Draws now appear in the profile and match history."] }] },
    de: { title: "Neue Belagerung und Perks", sections: [{ h: "⚔ Belagerung und Kampf", items: ["Feindliche Basen sind wieder einnehmbar. Belagerung trifft Gebäude ×2,5, Standardhelden ×0,7, Elite ×0,85.", "Gebäude treffen Standardhelden ×1,3 und Elite ×1.", "Tippe auf ein feindliches Gebäude, um es zu stürmen: Die Armee schaltet erst Türme, Kanonen und die Bastion in der Nähe aus, statt vorbeizulaufen.", "Flächenschaden von Kanonen, Katapulten und Magiern trifft das Ziel und höchstens drei weitere.", "Im Umkreis von 10 Feldern um die eigene Gilde hat deine Armee −20 % HP und −15 % Schaden."] }, { h: "✨ Gilde", items: ["Etwa 1,6-mal mehr Ruhm aus allen Quellen.", "17 neue oder geänderte Perks. Söldner sind jetzt kostenlos: 6 Schwertkämpfer, 4 Bogenschützinnen und ein Priester für 2 Minuten.", "Das Gildenfenster ändert seine Größe nicht mehr. Auf dem Handy hat es drei Tabs, und Perks im Baum lassen sich antippen und lesen.", "Der Fähigkeitsknopf und die Perk-Karten reagieren zuverlässiger auf Berührung."] }, { h: "📊 Komfort", items: ["Zeig auf eine Ressource oder tippe sie an, um das Einkommen pro Minute zu sehen.", "Unentschieden erscheinen jetzt im Profil und in der Kampfhistorie."] }] },
  },
  {
    v: '9.5.2', date: '23.12.2026', title: 'Карта на iPhone',
    sections: [{ h: "🔧 Виправлено", items: ["Виправлено карту на iPhone: у вертикальному режимі шматки біомів могли перемішуватись.", "При наближенні карта малюється економніше: телефон менше навантажений."] }],
    en: { title: 'Map on iPhone', sections: [{ h: "🔧 Fixed", items: ["Fixed the map on iPhone: in portrait mode pieces of terrain could get mixed up.", "The map is drawn more efficiently when zoomed in, so the phone works less."] }] },
    de: { title: 'Karte auf dem iPhone', sections: [{ h: "🔧 Behoben", items: ["Karte auf dem iPhone korrigiert: Im Hochformat konnten Geländestücke durcheinandergeraten.", "Beim Heranzoomen wird die Karte sparsamer gezeichnet, das entlastet das Handy."] }] },
  },
  {
    v: '9.5.1', date: '22.12.2026', title: 'Зручніший вибір',
    sections: [{ h: "🎯 Керування", items: ["Повторний клік по розвіднику, «Усі», групі чи герою знімає вибір.", "Біля ХП з’явилось око: переносить камеру до обраних.", "Зелена стрілка біля Плацу, Зодчівні й Застави: вистачає рівня і ресурсів на прокачку."] }],
    en: { title: 'Easier selection', sections: [{ h: "🎯 Controls", items: ["Click the scout, “All”, a group or a unit again to deselect it.", "A new eye button next to the HP moves the camera to the selection.", "A green arrow next to the Drill Yard, Masons’ Lodge and Bastion means you can afford an upgrade."] }] },
    de: { title: 'Bequemere Auswahl', sections: [{ h: "🎯 Steuerung", items: ["Ein zweiter Klick auf Späher, „Alle“, Gruppe oder Krieger hebt die Auswahl auf.", "Das neue Auge neben den HP bewegt die Kamera zur Auswahl.", "Ein grüner Pfeil bei Übungsplatz, Bauhütte und Bastion zeigt: Der Ausbau ist möglich."] }] },
  },
  {
    v: '9.5.0', date: '22.12.2026', title: 'Навчання за руку, три мови, відбудова',
    sections: [{ h: "🎓 Навчання", items: ["Повністю нове: веде крок за кроком і підсвічує, куди тиснути. Один крок — одна дія й одне-два речення.", "Показує все: ферма й казарма, військо й групи, розвідник, перки, завдання, прокачка, прапор, базар, аванпост, ріка, зима, облога.", "«Як грати» в меню гри відкриває коротку пам’ятку."] }, { h: "🌍 Мови", items: ["Гра тепер українською, англійською й німецькою. Перемикач — угорі головного меню."] }, { h: "🕊 Мир", items: ["Перші 1,5 хвилини військо й розвідник стоять на місці. Дари ріки з’являються після миру."] }, { h: "🏗 Відбудова", items: ["Знищені Хутір, Плац і Зодчівню можна відбудувати безкоштовно за 60 секунд.", "Поки триває будівництво, споруду не можна атакувати, прокачувати чи знести, і вона нічого не дає."] }, { h: "🔧 Виправлено", items: ["Дощ більше не йде разом зі снігом.", "Карта могла завмерти, коли видимість доходила до її краю.", "Значок рівня гільдії вгорі знову натискається."] }],
    en: { title: 'Guided tutorial, three languages, rebuilding', sections: [{ h: "🎓 Tutorial", items: ["Completely new: it leads you step by step and highlights where to tap. One step, one action, one or two sentences.", "It covers everything: farm and barracks, army and groups, scout, perks, quests, upgrades, flag, bazaar, outpost, river, winter and siege.", "“How to play” in the game menu opens a short guide."] }, { h: "🌍 Languages", items: ["The game is now in Ukrainian, English and German. The switch is at the top of the main menu."] }, { h: "🕊 Peace", items: ["For the first 1.5 minutes the army and the scout stand still. River gifts appear after the peace ends."] }, { h: "🏗 Rebuilding", items: ["A destroyed Homestead, Drill Yard or Masons’ Lodge can be rebuilt for free in 60 seconds.", "While under construction a building can’t be attacked, upgraded or demolished, and it gives nothing."] }, { h: "🔧 Fixed", items: ["Rain no longer falls together with snow.", "The map could freeze when your sight reached its edge.", "The guild level badge at the top can be tapped again."] }] },
    de: { title: 'Geführtes Tutorial, drei Sprachen, Wiederaufbau', sections: [{ h: "🎓 Tutorial", items: ["Ganz neu: Es führt dich Schritt für Schritt und zeigt, wohin du tippen musst. Ein Schritt, eine Aktion, ein bis zwei Sätze.", "Alles ist dabei: Farm und Kaserne, Heer und Gruppen, Späher, Perks, Aufträge, Ausbau, Flagge, Basar, Außenposten, Fluss, Winter und Belagerung.", "„Spielanleitung“ im Spielmenü öffnet eine kurze Übersicht."] }, { h: "🌍 Sprachen", items: ["Das Spiel gibt es jetzt auf Ukrainisch, Englisch und Deutsch. Der Umschalter ist oben im Hauptmenü."] }, { h: "🕊 Frieden", items: ["In den ersten 1,5 Minuten stehen Heer und Späher still. Flussgaben erscheinen erst nach dem Frieden."] }, { h: "🏗 Wiederaufbau", items: ["Gehöft, Übungsplatz und Bauhütte lassen sich nach der Zerstörung kostenlos in 60 Sekunden wieder aufbauen.", "Im Bau kann ein Gebäude weder angegriffen noch ausgebaut oder abgerissen werden, und es liefert nichts."] }, { h: "🔧 Behoben", items: ["Regen fällt nicht mehr zusammen mit Schnee.", "Die Karte konnte einfrieren, wenn die Sicht ihren Rand erreichte.", "Das Abzeichen mit der Gildenstufe oben lässt sich wieder antippen."] }] },
  },
  {
    v: '9.4.0', date: '22.12.2026', title: 'Нова карта, інформація, профіль і підсумок бою',
    sections: [
      { h: '🗺 Карта', items: [
        'Землю, ліси, скелі, гори, ріку й мости намальовано заново, у стилі спрайтів.',
        'Дерева, каміння, кристали, квіти, колосся, очерет і гори — окремі малюнки. Під спорудою дерева зникають.',
        'Ріка має глибину, піну біля берега й урвище. Мости дощаті, з поручнями й ліхтарями.',
        'Узимку сніг лежить на землі, деревах, мостах і горах, а біля берега з’являється крига.',
        'Межі біомів тепер вигнуті, без прямих ліній.',
        'Мінімапа й огляд показують ту саму карту.',
      ] },
      { h: '📜 Завдання гільдії', items: [
        'Усі імперії отримують однакові три завдання за спільним годинником: кожні 4 хвилини нові.',
        'Не встиг — завдання згоріло. Виконав раніше — чекаєш на наступні.',
      ] },
      { h: '⚔ У бою', items: [
        'Замість підказок при виборі: в одного героя чи розвідника видно ХП, у кількох — скільки обрано.',
        'Стіни зверху вниз стикуються рівно. Башти стоять лише на кінцях, кутах і розгалуженнях.',
      ] },
      { h: '🏆 Екрани', items: [
        'Новий підсумок бою: порівняння всіх гравців, графік війська, відзнаки.',
        'Новий профіль: звання за перемоги, відсоток перемог, середні числа за бій, останні бої.',
        'Новий лідерборд: п’єдестал, таблиця й твоє місце. Його відкриває кнопка «Лідери» в меню.',
      ] },
      { h: '📋 Інформація', items: [
        'Новий розділ у головному меню: усі числа героїв, споруд і монстрів, рівні споруд, усі 40 перків і таблиця, хто кого б’є.',
        '«Легенда» переїхала туди окремою вкладкою.',
      ] },
    ],
  },
  {
    v: '9.3.0', date: '22.12.2026', title: 'Нові анімовані спрайти',
    sections: [
      { h: '⚔ Герої та монстри', items: [
        'Усіх намальовано заново: мечник, списник, лучниця, маг, жрець, ассасін, командир, розвідник, таран, катапульта, вовк, розбійник, троль і вартовий.',
        'Дивляться у 8 боків. Є анімації спокою, ходи, удару та загибелі.',
        'Удар збігається з миттю, коли завдається шкода, а стрільці повертаються до цілі.',
      ] },
      { h: '🏰 Споруди', items: [
        'Усі споруди нові: дим із труб, прапори на вітрі, рухомі деталі.',
        'Гільдія росте на вигляд: з 7-го та з 13-го рівня вона більша й багатша.',
        'Базар відкритий удень і закритий уночі, і це видно на карті.',
        'Пушка повертається до ворога й показує постріл. Стіни з’єднуються між собою в усі боки.',
        'Нічийний і захоплений аванпост мають різний вигляд.',
        'Командний колір видно на дахах, прапорах, плащах і щитах.',
      ] },
      { h: '❄ Зима', items: [
        'Узимку споруди засніжені, а на землі лежать замети.',
      ] },
      { h: '🛠 Інше', items: [
        'Той, хто стоїть ближче, закриває того, хто далі.',
        'Ворог, який зайшов у туман, просто зникає — без анімації смерті.',
        'Картинки вантажаться лише тоді, коли потрібні, а на телефоні займають менше пам’яті.',
      ] },
    ],
  },
  {
    v: '9.2.0', date: '22.12.2026', title: 'Аванпости, справжній туман війни, SVG-іконки',
    sections: [
      { h: '🗼 Нейтральні аванпости', items: [
        'На кожному березі, подалік від ріки, стоїть один нічийний аванпост.',
        'Щоб захопити: хоча б один воїн (не розвідник) стоїть у його колі 1 хвилину, і поруч немає чужих воїнів. Якщо ворог зайшов або ти вийшов, відлік починається з нуля.',
        'Аванпост дуже далеко бачить, навіть уночі. Його можна відбити.',
        'З 30-ї хвилини, разом із Великою стужею, карту видно всім повністю.',
      ] },
      { h: '🌫 Туман війни', items: [
        'Нерозвідана земля — суцільна темрява: ні біомів, ні ріки, ні гір, ні на карті, ні на мінімапі.',
        'Базу ворога знайдено лише тоді, коли видно споруду біля його гільдії. Прапор і споруди біля прапора не рахуються.',
        'За краєм карти більше немає дивної гірської текстури. Самі гори перемальовано.',
      ] },
      { h: '🚩 Володіння', items: [
        'Воїни більше не лишають за собою зафарбованих клітинок.',
        'Коли прапор чи споруду зруйновано, їхня земля зникає.',
      ] },
      { h: '🎛 Інтерфейс', items: [
        'Прибрано велику стрічку «Обрано…» при виборі воїнів.',
        'Усі емодзі в кнопках, меню й на карті замінено на власні SVG-іконки: на Android раніше показувались системні емодзі.',
        'У пісочниці службові кнопки більше не закривають «Рух».',
      ] },
    ],
  },
  {
    v: '9.1.0', date: '22.12.2026', title: 'Нова долина, новий головний екран, перки до 20 рівня',
    sections: [
      { h: '🏰 Головний екран', items: [
        'Повністю новий: карта на весь екран будь-якого розміру, велика кнопка «Грати», профіль у куті, окремий вигляд для ПК, телефона вертикально й горизонтально.',
        'Кнопки й панелі перемальовано: об’ємні кнопки, латунні рамки, нові шрифти, єдині іконки замість емодзі.',
        'На ПК нижня панель у бою — компактний пульт по центру.',
      ] },
      { h: '🗺 Карта', items: [
        'Долина більше не квадратна: щоразу інший обрис, гірські хребти й озера. Крізь гори не пройти й не збудувати.',
        'Ріка тече в будь-якому напрямку — вертикально, горизонтально, навскоси. Мостів так само три.',
        'Гільдії стоять у випадкових місцях, але дорога до мосту в усіх майже однакова. Де ворог — покаже лише розвідка.',
        'Прибрано колоди, листя й очерет, що плавали рікою.',
        'Чотири стартові споруди стоять рівно через одну клітинку від гільдії.',
      ] },
      { h: '✨ Перки', items: [
        'Перк 12-го рівня більше не залежить від інших перків.',
        'На рівнях 14, 16, 18 і 20 тепер теж вибір з чотирьох гілок: 16 нових перків.',
        'Рівні 13–20 коштують по 700 слави замість 1500, щоб до них доходили.',
      ] },
      { h: '🎵 Музика', items: [
        'Нові теми: головне меню, зима, перемога, поразка. Треки плавно змінюють один одного.',
        'Музику можна вимкнути прямо в головному меню. У фоні вона замовкає.',
      ] },
      { h: '🎓 Навчання', items: [
        'Жовта стрілка показує, куди йти: до вовків, дару ріки й ворожої Застави.',
        'Навчальний ворог слабший, а крок «Облога» більше не перескакується завчасно.',
      ] },
      { h: '🎨 Для малюнків', items: [
        'Нові споруди, монстри й дари підхоплюють малюнок самі, щойно файл з’явиться в assets. Список назв — ASSETS.md.',
      ] },
    ],
  },
  {
    v: '9.0.1', date: '21.12.2026', title: 'Холодніший телефон, нова вода, «Вільні» воїни',
    sections: [
      { h: '🔥 Телефон гріється менше', items: [
        'Раніше карта перемальовувалась 60–120 разів на секунду в повній роздільності екрана. Тепер на телефоні — 30 кадрів/с (сервер однаково шле стан ~8 разів/с, плавність та сама).',
        'Роздільність полотна на телефоні в режимі «Авто» — до 1.5× замість 3×: у кілька разів менше пікселів на кожен кадр.',
        'Автоякість тепер міряє, скільки триває малювання кадру, а не паузу між кадрами.',
        'Режим «Економ» (☰ → Якість): 20 кадрів/с, роздільність 1×, без снігу, дощу й дрібниць на ріці. «Висока» — без обмежень.',
        'Коли гра у фоні, кадри не малюються зовсім.',
      ] },
      { h: '🌊 Нова вода', items: [
        'Ріка малюється в повній роздільності: плавні береги замість «сходинок», колір за глибиною, брижі вздовж течії, піна біля берега.',
        'Плавна смуга піску вздовж берегів. Мости — дерев’яні настили з дошками, поручнями й стовпчиками.',
      ] },
      { h: '👥 «Вільні» воїни', items: [
        'На панелі загонів — кнопка «Вільні»: обирає всіх воїнів, яких ще не записано в групи 1–4. Клавіша 0.',
        'Порожніх груп показується лише одна — наступна вільна, тож панель не тісна.',
      ] },
      { h: '🖥 Головне меню на ПК', items: [
        'Меню більше не обрізається на ноутбуках і при масштабі 125–150%: плитки — одним рядком, на низьких екранах заголовок компактніший.',
      ] },
    ],
  },
  {
    v: '9.0.0', date: '21.12.2026', title: 'Дизайн 3.0: ріка Злата, гільдія 1–20, перки, зима',
    sections: [
      { h: '🏛 Гільдія — твій герой', items: [
        'Гільдія росте з 1 до 20 рівня за славу: бій, монстри, дари ріки, завдання і трохи — з часом. Пік сили — 12-й рівень, рівні 13–20 дають лише дрібні бонуси.',
        'Жетони й 9 гілок технологій прибрано. Замість них — дерево перків: 4 гілки (Військо, Інженерія, Оборона, Господарство), вибір на рівнях 2, 4, 6, 8, 10, 12.',
        'На 10-му рівні — активне вміння з кнопкою: Бойовий клич, Каменепад, Неприступність або Найманці. На 12-му — вершина гілки (треба 3 перки в ній).',
        'Бити сильнішого вигідніше: за героїв гравця з вищим рівнем — більше слави.',
      ] },
      { h: '🏰 Старт із чотирма спорудами', items: [
        '⚔ Плац — нові воїни й сила армії (6 рівнів). 📐 Зодчівня — нові споруди й ширша зона будівництва (6 рівнів). Рівень N потребує гільдії 2N − 1.',
        '🗼 Застава — поки вона стоїть, гільдію не зачепити. Атака тепер має дві фази. Тут же прокачується 🔭 Дозор: розвідник, прапори, бачення мін.',
        '🏡 Хутір — потроху дає всі чотири ресурси, тож витратити все безповоротно неможливо.',
        'Розвідник є з першої секунди. Прапори відкриваються з Дозору 2 — раніше, ніж у 7.7.',
      ] },
      { h: '🌊 Карта: ріка Злата', items: [
        'Одна ріка ділить карту на два береги. Перейти можна лише трьома мостами: два бічні (під ними тролі) і центральний через ⚜ Золоту косу. Мости не ламаються, біля них не будують.',
        'Воїни самі знаходять найближчий міст. Стріли й магія летять через воду.',
        'Кожні 45 с на обох берегах ріка викидає дари: колоди, руду, зерно, рідко — золото. Підбирає будь-хто, хто першим стане поряд.',
        'Монстри: вовки й розбійники біля кожного дому, тролі під бічними мостами, Древній страж на Золотій косі. За табір — слава й ресурси.',
        'Щойно побачиш край ворожої домашньої зони, її позначено на карті — навіть якщо самої гільдії ще не видно.',
      ] },
      { h: '📦 Економіка', items: [
        'Усі числа поменшали вп’ятеро — ціни двозначні й читаються одразу.',
        'Автозбір для всіх: ферми й шахти самі складають ресурси. Ручного збору й «!» над спорудами більше немає.',
        'Нова споруда 📦 Склад: без складів — по 150 кожного ресурсу, кожен склад +100 (до 5).',
        'Стандартні воїни й базові споруди — без золота. Золото — для еліти, облоги, прапорів і старших рівнів прокачки.',
        'Базар: фіксований курс 3:1, як і раніше — лише вдень. Пасивне золото гільдії прибрано.',
      ] },
      { h: '⚔ Баланс без «хто кого б’є»', items: [
        'Чотири класи — стандартні, елітні, атакуючі споруди, споруди — і простий множник шкоди між ними. Облога б’є споруди ×2, але без охорони гине.',
        'Гільдія тепер міцніша й сама відстрілюється. Застава стріляє вдвічі сильніше за вежу.',
      ] },
      { h: '📜 Завдання і ❄ зима', items: [
        'Гільдія пропонує три завдання — бери одне, 4 хвилини на виконання. Однаково для всіх, нагорода росте з часом гри.',
        'Після 20:00 — зима (видобуток −30%, гільдії не лікуються), 25:00 — хуртовина, 30:00 — велика стужа: Застави падають, гільдії мерзнуть. Перемога, як і раніше, одна — остання гільдія.',
      ] },
      { h: '🎓 Навчання і легенда', items: [
        'Після реєстрації гра пропонує навчання: 6 хвилин, удвічі швидше, проти тихої бази — з підказками крок за кроком.',
        'У меню — «📜 Легенда» про чотири роди й долину Злати.',
      ] },
      { h: '🗑 Прибрано', items: [
        'Прокламентерку, торговця, перемир’я й обмін між гравцями. Арсенал (його роль — у Плаці). Перемикачі дипломатів у лобі.',
      ] },
    ],
  },
  {
    v: '8.1.0', date: '21.12.2026', title: 'Без лагів, горизонтальний режим, прості накази',
    sections: [
      { h: '⚡ Швидкість (виправлено лаги 8.0)', items: [
        'Знайдено причину лагів: у 8.0 карта, туман і територія щокадру перемальовувались на весь екран як збільшені картинки.',
        'Тепер фон складається з «плиток»: щокадру — одне копіювання готової картинки; перемальовуються лише плитки, де змінився туман чи кордони.',
        'Тест на «слабкому телефоні» (процесор сповільнено в 6 разів): 8.0 — 7 кадрів/с, 7.7 — 35, тепер — 42 (з туманом війни).',
        'Масштаб має фіксовані рівні: під час щипка картинка просто тягнеться, після відпускання плавно «доїжджає» до найближчого рівня.',
        'Декор біомів малюється з готових «штампів» — нові ділянки карти з\'являються швидше.',
        'Автоякість: якщо телефон не встигає, гра сама знижує роздільність. У меню ☰ — «Якість: Авто / Економ / Висока».',
        'Ніч — легкий синій шар поверх карти; воїни та споруди лишаються яскравими й читабельними.',
      ] },
      { h: '📱 Горизонтальний режим', items: [
        'Окремий макет для телефона боком: кнопки — стовпчиком праворуч, ресурси — одним рядком, мінімапа й масштаб — біля панелі.',
        'Найм, будівництво, розвиток і меню відкриваються збоку на всю висоту — карту видно.',
      ] },
      { h: '🎯 Накази — заново й простіше', items: [
        'Окреме меню «Накази» прибрано. Внизу завжди є загони: «Усі» і групи 1–4.',
        'Тапни «Усі» (або групу) → тапни карту: воїни йдуть туди й б\'ються дорогою. Тапни ворога — атакують його (червоний маркер).',
        'Нові дії з обраними: 🛡 «Стояти» — зупинитись і боронити місце, 🏠 «Додому» — відступ до гільдії без бою (новий наказ на сервері), 💾 «У групу», ✕ «Зняти».',
        'Запис у групу: порожня група з «＋» — тапни, і обрані воїни туди запишуться. Повторний тап по загону — камера до нього.',
        'Клавіші: A — уся армія, 1–4 — групи, Ctrl+1–4 — записати, X — стояти, G — додому.',
      ] },
      { h: '🏠 Головне меню', items: [
        '«⚔ Швидка гра» — одна кнопка: гра сама знаходить кімнату, де вже чекають гравці, або відкриває нову.',
        '«👥 Грати з другом» — закрита кімната з кодом або вхід за кодом друга. Без незрозумілого перемикача «відкрита/закрита».',
        'У лобі, поки ти сам, підказка: поділитися кодом або дочекатися гравця зі швидкої гри.',
      ] },
    ],
  },
  {
    v: '8.0.0', date: '21.12.2026', title: 'Новий вигляд і швидкість',
    sections: [
      { h: '🌍 Світ і біоми', items: [
        'Кожен біом тепер має власний вигляд: камінці на скелях, трава й квіти на рівнині, крони дерев у лісі, світлячки в прадавньому лісі, борозни на чорноземі, кристали на багатій руді, самородки на золотій жилі.',
        'М\'які хвилясті переходи між біомами замість квадратних клітинок.',
        'Тапни порожню клітинку — побачиш назву біому і що на ньому вигідно будувати.',
        'Сітка більше не заважає: вона з\'являється лише в режимі будівництва.',
      ] },
      { h: '🌫 Туман війни, ніч і погода', items: [
        'Туман з плавними краями: розвідане, але невидиме — у напівтемряві, нерозвідане — під хмарами, що повільно пливуть.',
        'Ніч тепер синя (а не просто темна), з легкою віньєткою по краях екрана.',
        'Кордони територій — чіткі кольорові лінії, сама територія — м\'який відтінок.',
      ] },
      { h: '⚔ Воїни і споруди', items: [
        'Тіні під воїнами й спорудами, кольорове кільце імперії під кожним воїном — одразу видно, чий він.',
        'Обрані воїни та споруди підсвічуються пульсуючим кільцем.',
        'Маркер точки наказу на карті, охайніші смужки здоров\'я та прогресу.',
        'Плавний рух однаковий на екранах 60, 90 і 120 Гц.',
      ] },
      { h: '🎮 Керування', items: [
        'Нова нижня панель з 5 кнопками: Будувати · Найм · Накази · Герої · Розвиток.',
        'Найм і будівництво — картки з картинкою, описом і ціною; чого не вистачає — підсвічено червоним.',
        '«Накази» і «Військо» об\'єднано: що робити → хто (уся армія, обрані, група 1–4) → точка на карті. Там же — запис у групи.',
        'Жовта плашка зверху показує поточний режим (будівництво чи наказ) і має кнопку «✕ Скасувати».',
        'Обрав воїнів — над панеллю з\'являються дії: «🎯 Наказ» і «✕». Обрав споруду — «Забрати», «Найм», «Базар», «Знести».',
        'Мінімапа в куті: тапни або веди пальцем, щоб перейти.',
        'Кнопка «✋ Рух / ⬚ Рамка» показує, що зараз робить палець.',
        'Угорі: скільки лишилось до ночі чи дня, час гри й пінг.',
        'Меню гри ☰: пауза і чат, окремо звуки й музика, мінімапа, весь екран, довідка, вихід.',
        'На комп\'ютері: гарячі клавіші (B, U, O, H, T, S, M, 1–4, Ctrl+1–4, Пробіл, Esc) і масштаб коліщатком.',
      ] },
      { h: '🏠 Меню', items: [
        'Нове головне меню з живою картою на фоні.',
        'Перемикач «Відкрита / Закрита кімната», вхід за кодом, відкриті кімнати, Навчання, Пісочниця.',
        'Лобі: кнопки «Копіювати» і «Поділитися» кодом кімнати.',
        'Оновлене навчання з підказками під нове керування.',
        'Цей список змін («Що нового») з позначкою NEW після оновлення.',
      ] },
      { h: '⚡ Швидкість і розмір', items: [
        'Картинки: 102 PNG по ~400 px (17 МБ) → WebP 160 px (≈0.9 МБ), у 20 разів менше.',
        'Музика перекодована (35 МБ → 16 МБ) і вантажиться лише тоді, коли трек справді звучить.',
        'Карта малюється шматками й кешується — замість тисяч прямокутників щокадру кілька готових картинок.',
        'Панелі (Базар, Арсенал, кнопки дій) не перебудовуються 8 разів на секунду без потреби.',
        'Сервер: пошук цілей і сусідів через просторову сітку замість перебору всіх юнітів; без нових масивів туману щотіку; стиснення трафіку.',
        'Браузер кешує картинки й музику на тиждень — повторний вхід майже миттєвий.',
        'Іконка й маніфест для встановлення на головний екран.',
      ] },
    ],
  },
];
