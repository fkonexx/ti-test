// Словник: українська|english|deutsch. {} — місце для числа чи слова. Порядок рядків не важливий.
const LANG_TABLE = `
Мета|Goal|Ziel
Це твоя гільдія. Вистоїть останньою — переможеш.|This is your guild. If it’s the last one standing, you win.|Das ist deine Gilde. Steht sie als letzte, gewinnst du.
Застава|Bastion|Bastion
Вона захищає гільдію. Поки Застава стоїть, гільдію не поранити.|It shields the guild. While the Bastion stands, the guild can’t be hurt.|Sie schützt die Gilde. Solange die Bastion steht, ist die Gilde unverwundbar.
Карта|Map|Karte
Потягни карту. Масштаб — двома пальцями або коліщатком.|Drag the map. Zoom with two fingers or the mouse wheel.|Zieh die Karte. Zoome mit zwei Fingern oder dem Mausrad.
Ресурси|Resources|Rohstoffe
Дерево, камінь, їжа й золото. Споруди добувають їх самі, місця — 150 на кожен.|Wood, stone, food and gold. Buildings gather them on their own. You can hold 150 of each.|Holz, Stein, Nahrung und Gold. Gebäude sammeln von selbst. Platz: je 150.
Ферма|Farm|Farm
Постав ферму на зелену клітинку. На рівнині вона дає більше.|Place a farm on a green tile. It yields more on plains.|Setz eine Farm auf ein grünes Feld. Auf Ebenen bringt sie mehr.
Казарма|Barracks|Kaserne
Вона наймає воїнів і дає 7 місць в армії.|It trains warriors and gives 7 army slots.|Sie wirbt Krieger an und gibt 7 Armeeplätze.
Найм|Hire|Anwerben
Найми 4 мечників. Просто тапни картку кілька разів.|Hire 4 swordsmen. Just tap the card a few times.|Wirb 4 Schwertkämpfer an. Tippe die Karte einfach mehrmals an.
Мир|Peace|Frieden
У справжньому бою перші 1,5 хвилини — мир: військо стоїть, усі будуються.|In a real match the first 1.5 minutes are peace: armies stand still, everyone builds.|Im echten Spiel herrscht 1,5 Minuten Frieden: Armeen stehen still, alle bauen.
Військо|Army|Heer
Тапни «Усі» — обереш усіх воїнів.|Tap “All” to select every warrior.|Tippe auf „Alle“, um alle Krieger zu wählen.
Група|Group|Gruppe
Кнопка з плюсом запам’ятає обраних як групу 1.|The plus button saves the selection as group 1.|Der Plus-Knopf speichert die Auswahl als Gruppe 1.
Перший бій|First fight|Erster Kampf
Тапни біля вовків. Воїни дійдуть і поб’ються самі.|Tap near the wolves. Your warriors will walk there and fight on their own.|Tippe neben die Wölfe. Deine Krieger gehen hin und kämpfen von selbst.
Розвідник|Scout|Späher
Він швидкий і далеко бачить. Обери його й тапни дар на березі ріки.|Fast, with a long sight range. Select him and tap the gift on the riverbank.|Schnell und mit weiter Sicht. Wähl ihn und tippe auf die Gabe am Flussufer.
Слава й перки|Glory and perks|Ruhm und Perks
Бої, дари й завдання дають славу. На парних рівнях обираєш один перк із чотирьох.|Fights, gifts and quests earn glory. On even levels you pick one of four perks.|Kämpfe, Gaben und Aufträge bringen Ruhm. Auf geraden Stufen wählst du einen von vier Perks.
Завдання|Quests|Aufträge
Кожні 4 хвилини всім гравцям пропонують ті самі три. Обери одне.|Every 4 minutes all players get the same three. Pick one.|Alle 4 Minuten bekommen alle Spieler dieselben drei. Wähl einen.
Плац|Drill Yard|Übungsplatz
Плац відкриває нових воїнів і посилює армію. Покращ його.|The Drill Yard unlocks new warriors and strengthens the army. Upgrade it.|Der Übungsplatz schaltet Krieger frei und stärkt das Heer. Bau ihn aus.
Зодчівня|Masons’ Lodge|Bauhütte
Зодчівня відкриває споруди й розширює землю для них. Підніми її до 3-го рівня.|The Masons’ Lodge unlocks buildings and widens your building area. Raise it to level 3.|Die Bauhütte schaltet Gebäude frei und vergrößert die Baufläche. Bring sie auf Stufe 3.
Дозор|Watch|Wache
Його прокачує Застава. На 2-му рівні з’являються прапори.|You upgrade it at the Bastion. Level 2 unlocks flags.|Du baust sie in der Bastion aus. Stufe 2 schaltet Flaggen frei.
Прапор|Flag|Flagge
Прапор дає нову землю далеко від гільдії. Купи його, відведи розвідника вбік і постав.|A flag claims new land far from the guild. Buy one, move the scout away and place it.|Eine Flagge bringt neues Land fern der Gilde. Kauf sie, führ den Späher weg und setz sie.
Базар|Bazaar|Basar
Міняє ресурси 3 до 1. Уночі зачинений, а вночі ще й гірше видно.|Trades resources 3 to 1. Closed at night, when sight is shorter too.|Tauscht Rohstoffe 3 zu 1. Nachts geschlossen, dann siehst du auch weniger weit.
Аванпост|Outpost|Außenposten
Протримай тут воїна хвилину без ворогів, і він твій. Бачить дуже далеко.|Keep a warrior here for a minute with no enemies around and it’s yours. It sees very far.|Halt hier eine Minute lang einen Krieger ohne Feinde in der Nähe, dann gehört er dir. Er sieht sehr weit.
Ріка|River|Fluss
Через неї ведуть лише три мости. На Золотій косі є золото, але її стереже Древній страж.|Only three bridges cross it. The Golden Spit holds gold, but the Ancient Guardian protects it.|Nur drei Brücken führen hinüber. Auf der Goldenen Landzunge liegt Gold, bewacht vom Uralten Wächter.
Зима|Winter|Winter
Приходить на 20-й хвилині: видобуток падає, лікування немає. На 30-й Застави впадуть.|It comes at minute 20: less income, no healing. At minute 30 the Bastions fall.|Er kommt in Minute 20: weniger Ertrag, keine Heilung. In Minute 30 fallen die Bastionen.
Майстерня|Workshop|Werkstatt
Без облоги споруди не зламати. Збудуй Майстерню.|You need siege units to break buildings. Build a Workshop.|Gebäude brechen nur mit Belagerungswaffen. Bau eine Werkstatt.
Таран|Battering ram|Rammbock
Б’є споруди вдвічі сильніше, але беззахисний проти людей. Найми один.|Hits buildings twice as hard but is helpless against people. Hire one.|Trifft Gebäude doppelt so hart, ist gegen Menschen aber wehrlos. Wirb einen an.
Облога|Siege|Belagerung
Прийшло підкріплення. Обери всіх і веди до ворожої Застави.|Reinforcements are here. Select everyone and march to the enemy Bastion.|Verstärkung ist da. Wähl alle und zieh zur feindlichen Bastion.
Перемога|Victory|Sieg
Застава впала. Знищ гільдію!|The Bastion has fallen. Destroy the guild!|Die Bastion ist gefallen. Zerstöre die Gilde!
Далі|Next|Weiter
Пропустити крок|Skip step|Schritt überspringen
Новобранець|Recruit|Rekrut
Воїн|Warrior|Krieger
Десятник|Sergeant|Rottmeister
Сотник|Captain|Hauptmann
Воєвода|General|Feldherr
Князь|Prince|Fürst
Гетьман|Hetman|Hetman
Гравець|Player|Spieler
Змінити ім’я|Change name|Namen ändern
гість|guest|Gast
перемога|win|Sieg
перемоги|wins|Siege
перемог|wins|Siege
Ще {} {} до звання «{}»|{} more {} to reach “{}”|Noch {} {} bis zum Rang „{}“
Найвище звання|Highest rank|Höchster Rang
Гість не зберігає статистику. Створи акаунт, щоб потрапити в лідерборд.|Guests don’t keep statistics. Create an account to appear on the leaderboard.|Als Gast wird keine Statistik gespeichert. Erstell ein Konto, um in die Rangliste zu kommen.
бій|battle|Kampf
бої|battles|Kämpfe
боїв|battles|Kämpfe
поразка|loss|Niederlage
поразки|losses|Niederlagen
поразок|losses|Niederlagen
Вбито ворогів|Enemies killed|Feinde besiegt
Знищено споруд|Buildings razed|Gebäude zerstört
Найнято воїнів|Warriors hired|Krieger angeworben
Збудовано|Built|Gebaut
Добуто ресурсів|Resources gathered|Rohstoffe gesammelt
{} за бій|{} per battle|{} pro Kampf
Найвища гільдія|Highest guild level|Höchste Gildenstufe
з 20 рівнів|out of 20 levels|von 20 Stufen
Останні бої|Recent battles|Letzte Kämpfe
Ще немає зіграних боїв.|No battles played yet.|Noch keine Kämpfe gespielt.
П|W|S
Х|L|N
Поразка|Defeat|Niederlage
гравець|player|Spieler
гравці|players|Spieler
гравців|players|Spieler
Завантаження…|Loading…|Wird geladen…
Поки порожньо. Зіграй перший бій!|Empty for now. Play the first battle!|Noch leer. Spiel den ersten Kampf!
Перемоги|Wins|Siege
Бої|Battles|Kämpfe
Місце — за кількістю перемог. Тапни гравця, щоб побачити його профіль.|Ranked by wins. Tap a player to see their profile.|Sortiert nach Siegen. Tippe auf einen Spieler, um sein Profil zu sehen.
Багряні|Crimson|Purpurne
Сині|Blue|Blaue
Зелені|Green|Grüne
Золоті|Golden|Goldene
Рівень гільдії|Guild level|Gildenstufe
Територія|Territory|Gebiet
Втрачено воїнів|Warriors lost|Krieger verloren
Виконано завдань|Quests completed|Aufträge erfüllt
Найгрізніший|Deadliest|Gefährlichster
Руйнівник|Wrecker|Zerstörer
Зодчий|Master builder|Baumeister
Господар|Best economy|Beste Wirtschaft
Нічия|Draw|Unentschieden
Жодна гільдія не вистояла|No guild survived|Keine Gilde hat überlebt
Твоя гільдія вистояла останньою|Your guild is the last one standing|Deine Gilde steht als letzte
Долина тепер належить|The valley now belongs to|Das Tal gehört nun
імперія|empire|Reich
імперії|empires|Reiche
імперій|empires|Reiche
навчання пройдено|tutorial complete|Tutorial geschafft
вибули|eliminated|ausgeschieden
{} місце|place {}|Platz {}
Ще один бій|Play again|Noch ein Kampf
У головне меню|Main menu|Hauptmenü
Кількість воїнів протягом бою|Number of warriors during the battle|Zahl der Krieger im Lauf des Kampfes
Військо протягом бою|Army size over time|Heeresgröße im Verlauf
найбільше: {}|peak: {}|Höchstwert: {}
Основа війська. Дешевий, швидко наймається.|The backbone of the army. Cheap and quick to hire.|Rückgrat des Heeres. Günstig und schnell angeworben.
Б’є здалеку, але крихка. Тримай за мечниками.|Shoots from afar but is fragile. Keep her behind swordsmen.|Schießt aus der Ferne, hält aber wenig aus. Stell sie hinter Schwertkämpfer.
Довший удар і більше здоров’я, ніж у мечника.|Longer reach and more health than a swordsman.|Mehr Reichweite und Leben als ein Schwertkämpfer.
Вражає всіх поруч із ціллю.|Hits everyone near the target.|Trifft alle in der Nähe des Ziels.
Не б’ється. Лікує найпораненішого воїна поруч.|Doesn’t fight. Heals the most wounded warrior nearby.|Kämpft nicht. Heilt den am schwersten Verwundeten in der Nähe.
Найшвидший воїн. Зручно ловити магів і лучниць.|The fastest warrior. Good for catching mages and archers.|Der schnellste Krieger. Gut gegen Magier und Bogenschützinnen.
Не б’ється. Воїни навколо завдають більше шкоди. Лише один на імперію.|Doesn’t fight. Warriors around him deal more damage. Only one per empire.|Kämpft nicht. Krieger um ihn herum richten mehr Schaden an. Nur einer pro Reich.
Подвійна шкода спорудам. Слабкий проти людей.|Double damage to buildings. Weak against people.|Doppelter Schaden an Gebäuden. Schwach gegen Menschen.
Б’є по площі з найбільшої відстані. Повільна, потребує охорони.|Area damage from the longest range. Slow, needs guards.|Flächenschaden aus größter Entfernung. Langsam, braucht Schutz.
Не б’ється. Розвідує карту, підбирає дари й ставить прапори. Не займає місця в армії.|Doesn’t fight. Explores the map, picks up gifts and places flags. Takes no army slot.|Kämpft nicht. Erkundet die Karte, sammelt Gaben und setzt Flaggen. Braucht keinen Armeeplatz.
Серце імперії. Впаде — ти програв. Поки стоїть Застава, гільдію не поранити.|The heart of your empire. If it falls, you lose. While the Bastion stands, it can’t be hurt.|Das Herz deines Reichs. Fällt sie, hast du verloren. Solange die Bastion steht, ist sie unverwundbar.
Захищає гільдію і стріляє. У ній прокачують Дозор. Після руйнування не відбудувати.|Shields the guild and shoots. The Watch is upgraded here. Can’t be rebuilt once destroyed.|Schützt die Gilde und schießt. Hier wird die Wache ausgebaut. Einmal zerstört, bleibt sie es.
Потроху дає всі чотири ресурси.|Slowly gives all four resources.|Liefert nach und nach alle vier Rohstoffe.
Відкриває нових воїнів і посилює армію.|Unlocks new warriors and strengthens the army.|Schaltet neue Krieger frei und stärkt das Heer.
Відкриває нові споруди й розширює зону будівництва.|Unlocks new buildings and widens the building area.|Schaltet neue Gebäude frei und vergrößert die Baufläche.
Дає їжу. Найкраще — на рівнині та чорноземі.|Gives food. Best on plains and black soil.|Liefert Nahrung. Am besten auf Ebenen und Schwarzerde.
Дає дерево. Найкраще — у лісі.|Gives wood. Best in forests.|Liefert Holz. Am besten im Wald.
Дає камінь. На Золотій косі — золото.|Gives stone. On the Golden Spit it gives gold.|Liefert Stein. Auf der Goldenen Landzunge Gold.
Збільшує ліміт кожного ресурсу.|Raises the limit of every resource.|Erhöht das Limit jedes Rohstoffs.
Наймає воїнів і дає місця в армії.|Trains warriors and gives army slots.|Wirbt Krieger an und gibt Armeeplätze.
Не пускає ворога. Сусідні стіни з’єднуються.|Keeps enemies out. Neighbouring walls connect.|Hält Feinde auf. Benachbarte Mauern verbinden sich.
Стріляє по ворогах сама.|Shoots at enemies on its own.|Schießt von selbst auf Feinde.
Міняє ресурси 3:1. Уночі закритий.|Trades resources 3:1. Closed at night.|Tauscht Rohstoffe 3:1. Nachts geschlossen.
Потрібна для тарана й катапульти.|Needed for the ram and the catapult.|Nötig für Rammbock und Katapult.
Потужний постріл по площі.|A powerful area shot.|Starker Flächenschuss.
Невидима пастка. Вибухає під ворогом.|An invisible trap. Explodes under enemies.|Unsichtbare Falle. Explodiert unter Feinden.
Дає власну землю далеко від гільдії. Ставить розвідник, відкриває Дозор 2.|Claims land far from the guild. Placed by the scout, unlocked by Watch 2.|Bringt Land fern der Gilde. Der Späher setzt sie, Wache 2 schaltet sie frei.
Зграї по три біля імперій.|Packs of three near empires.|Dreierrudel in der Nähe der Reiche.
Табори по три.|Camps of three.|Lager zu dritt.
Стереже бічні мости.|Guards the side bridges.|Bewacht die seitlichen Brücken.
Стереже Золоту косу. Б’є по площі.|Guards the Golden Spit. Deals area damage.|Bewacht die Goldene Landzunge. Flächenschaden.
Стандартний|Standard|Standard
Елітний|Elite|Elite
Облоговий|Siege|Belagerung
Не вдалося завантажити. Спробуй ще раз.|Couldn’t load. Try again.|Laden fehlgeschlagen. Versuch es noch einmal.
безкоштовно|free|kostenlos
Твоя гільдія має вистояти останньою. Поки стоїть Застава, гільдію не поранити.|Your guild must be the last one standing. While the Bastion stands, the guild can’t be hurt.|Deine Gilde muss als letzte stehen. Solange die Bastion steht, ist die Gilde unverwundbar.
Перші 1,5 хвилини військо й розвідник стоять на місці. Будуйся й наймай.|For the first 1.5 minutes the army and the scout stand still. Build and hire.|In den ersten 1,5 Minuten stehen Heer und Späher still. Bau und wirb an.
Споруди добувають самі. Біом під спорудою змінює видобуток. Ліміт збільшує Склад.|Buildings gather on their own. The terrain below changes the income. The Storehouse raises the limit.|Gebäude sammeln von selbst. Das Gelände darunter ändert den Ertrag. Das Lager erhöht das Limit.
Обери воїнів і тапни карту: дійдуть і поб’ються самі. Облога ламає споруди, але потребує охорони.|Select warriors and tap the map: they walk and fight on their own. Siege units break buildings but need guards.|Wähl Krieger und tippe auf die Karte: Sie gehen und kämpfen von selbst. Belagerungswaffen brechen Gebäude, brauchen aber Schutz.
Відкриває туман, збирає дари ріки, ставить прапори. Базу ворога знайдено, коли видно споруду біля його гільдії.|Clears the fog, collects river gifts, places flags. An enemy base is found once you see a building next to its guild.|Lichtet den Nebel, sammelt Flussgaben, setzt Flaggen. Eine Feindbasis gilt als gefunden, sobald du ein Gebäude neben ihrer Gilde siehst.
Слава піднімає рівень гільдії. На кожному парному рівні обираєш один перк із чотирьох.|Glory raises the guild level. On every even level you pick one of four perks.|Ruhm hebt die Gildenstufe. Auf jeder geraden Stufe wählst du einen von vier Perks.
Кожні 4 хвилини всі отримують ті самі три завдання. Обери одне. Не встиг — згоріло.|Every 4 minutes everyone gets the same three quests. Pick one. If time runs out, it’s gone.|Alle 4 Minuten bekommen alle dieselben drei Aufträge. Wähl einen. Ist die Zeit um, verfällt er.
Відбудова|Rebuilding|Wiederaufbau
Знищені Хутір, Плац і Зодчівню можна відбудувати безкоштовно за 60 секунд. Заставу — ні.|A destroyed Homestead, Drill Yard or Masons’ Lodge can be rebuilt for free in 60 seconds. The Bastion can’t.|Gehöft, Übungsplatz und Bauhütte lassen sich kostenlos in 60 Sekunden wieder aufbauen. Die Bastion nicht.
Перейти можна лише трьома мостами. На Золотій косі шахта дає золото.|Only three bridges cross it. A mine on the Golden Spit gives gold.|Nur drei Brücken führen hinüber. Eine Mine auf der Goldenen Landzunge liefert Gold.
Аванпости|Outposts|Außenposten
По одному на кожному березі. Протримай воїна в колі хвилину без ворогів, і він твій.|One on each bank. Keep a warrior in the circle for a minute with no enemies and it’s yours.|Einer an jedem Ufer. Halt eine Minute lang einen Krieger ohne Feinde im Kreis, dann gehört er dir.
День і ніч|Day and night|Tag und Nacht
Уночі видно гірше, а Базар зачинений.|At night sight is shorter and the Bazaar is closed.|Nachts siehst du weniger weit und der Basar ist zu.
20-та хвилина: видобуток −30%. 25-та: Застави слабшають. 30-та: Застави падають, гільдії мерзнуть.|Minute 20: income −30%. Minute 25: Bastions weaken. Minute 30: Bastions fall and guilds freeze.|Minute 20: Ertrag −30 %. Minute 25: Bastionen werden schwächer. Minute 30: Bastionen fallen, Gilden erfrieren.
Клавіші|Keys|Tasten
B будувати, U найм, H розвідник, T гільдія, Q вміння, A уся армія, 1–4 групи, 0 воїни поза групами, M карта, пробіл — додому.|B build, U hire, H scout, T guild, Q ability, A whole army, 1–4 groups, 0 warriors without a group, M map, Space — home.|B bauen, U anwerben, H Späher, T Gilde, Q Fähigkeit, A ganzes Heer, 1–4 Gruppen, 0 Krieger ohne Gruppe, M Karte, Leertaste — nach Hause.
Числа без перків і прокачки. Шкода залежить від того, хто кого б’є — таблиця внизу.|Numbers without perks and upgrades. Damage depends on who hits whom, see the table below.|Werte ohne Perks und Ausbau. Der Schaden hängt davon ab, wer wen trifft, siehe Tabelle unten.
Безкоштовний, з’являється сам|Free, appears on its own|Kostenlos, erscheint von selbst
+ Майстерня|+ Workshop|+ Werkstatt
{} + Майстерня|{} + Workshop|{} + Werkstatt
Здоров’я|Health|Leben
Шкода|Damage|Schaden
За секунду|Per second|Pro Sekunde
Дальність|Range|Reichweite
Швидкість|Speed|Tempo
Час найму|Hire time|Anwerbezeit
{} с|{} s|{} s
Удар кожні|Attacks every|Angriff alle
По площі|Area damage|Flächenschaden
радіус {}, {}% шкоди|radius {}, {}% damage|Radius {}, {} % Schaden
Лікує|Heals|Heilt
{} HP кожні {} с, радіус {}|{} HP every {} s, radius {}|{} HP alle {} s, Radius {}
Аура|Aura|Aura
+{}% шкоди, радіус {}|+{}% damage, radius {}|+{} % Schaden, Radius {}
Огляд|Overview|Übersicht
{} (Дозор 1–5)|{} (Watch 1–5)|{} (Wache 1–5)
Повертається через|Returns after|Kehrt zurück nach
{} хв|{} min|{} Min.
Стандартні|Standard|Standard
Елітні|Elite|Elite
Споруди|Buildings|Gebäude
Хто кого б’є: множник шкоди|Who beats whom: damage multiplier|Wer schlägt wen: Schadensfaktor
Б’є ↓ кого →|Attacker ↓ target →|Angreifer ↓ Ziel →
Споруди відкриває Зодчівня. Споруда, яку не чіпали хвилину, потроху ремонтується.|The Masons’ Lodge unlocks buildings. A building left alone for a minute slowly repairs itself.|Die Bauhütte schaltet Gebäude frei. Wird ein Gebäude eine Minute nicht angegriffen, repariert es sich langsam.
Є на старті|Available from the start|Von Anfang an da
Дозор 2|Watch 2|Wache 2
Дозор {}|Watch {}|Wache {}
Зодчівня {}|Masons’ Lodge {}|Bauhütte {}
Є на старті. Відбудова безкоштовна, {} с|There from the start. Free to rebuild, {} s|Von Anfang an da. Wiederaufbau kostenlos, {} s
не більше {}|max {}|höchstens {}
Міцність|Durability|Haltbarkeit
Постріл кожні|Shoots every|Schuss alle
Видобуток|Income|Ertrag
{} за хвилину|{} per minute|{} pro Minute
На Золотій косі|On the Golden Spit|Auf der Goldenen Landzunge
{} золота за хвилину|{} gold per minute|{} Gold pro Minute
Кожного ресурсу|Of each resource|Von jedem Rohstoff
Ліміт|Limit|Limit
+{} (на старті {})|+{} (starts at {})|+{} (anfangs {})
Місць в армії|Army slots|Armeeplätze
Вибух|Explosion|Explosion
до {} шкоди|up to {} damage|bis zu {} Schaden
гільдія {}|guild {}|Gilde {}
{}: рівні|{}: levels|{}: Stufen
На кожному парному рівні гільдії обираєш один перк із чотирьох гілок. Гілки можна змішувати. Перк 10-го рівня дає кнопку вміння.|On every even guild level you pick one perk from four branches. You can mix branches. The level 10 perk gives an ability button.|Auf jeder geraden Gildenstufe wählst du einen Perk aus vier Zweigen. Die Zweige lassen sich mischen. Der Perk der Stufe 10 bringt eine Fähigkeit.
Рівень {}|Level {}|Stufe {}
рівень {}|level {}|Stufe {}
Перезарядка вміння — {} хв.|Ability cooldown: {} min.|Abklingzeit der Fähigkeit: {} Min.
У таборі {}|{} per camp|{} pro Lager
Один|Single|Einzeln
★ {} слави|★ {} glory|★ {} Ruhm
Коли впала Стара Корона, її печатку розбили на чотири частини. Кожну взяв один із родів-спадкоємців —|When the Old Crown fell, its seal was broken into four pieces. Each was taken by one of the heir clans:|Als die Alte Krone fiel, zerbrach man ihr Siegel in vier Teile. Jedes nahm einer der Erbclans an sich:
та|and|und
. Вони заснували гільдії в долині Злати-ріки. Гільдія — серце роду: що більше слави вона здобуває, то сильніша її печатка.|. They founded guilds in the valley of the Zlata river. The guild is the heart of a clan: the more glory it wins, the stronger its seal.|. Sie gründeten Gilden im Tal des Flusses Zlata. Die Gilde ist das Herz des Clans: Je mehr Ruhm sie erringt, desto stärker ihr Siegel.
Злата тече через усю долину й приносить на береги дари з верхів’їв: колоди, руду, зерно, а часом і золото. Посеред ріки лежить Золота коса. Її стереже Древній страж, а під двома бічними мостами тролі беруть мито кров’ю.|The Zlata flows through the whole valley and washes up gifts from its headwaters: logs, ore, grain and sometimes gold. In mid-river lies the Golden Spit. The Ancient Guardian watches over it, and under the two side bridges trolls take their toll in blood.|Die Zlata fließt durch das ganze Tal und spült Gaben vom Oberlauf an die Ufer: Stämme, Erz, Korn und manchmal Gold. Mitten im Fluss liegt die Goldene Landzunge. Der Uralte Wächter hütet sie, und unter den beiden seitlichen Brücken fordern Trolle ihren Zoll in Blut.
Кожна зима в долині довша за попередню. Хто не об’єднає печатку до великої стужі, той замерзне разом зі своєю гільдією. Тому роди не можуть чекати вічно.|Every winter in the valley is longer than the last. Whoever fails to reunite the seal before the great frost will freeze along with their guild. So the clans can’t wait forever.|Jeder Winter im Tal ist länger als der vorige. Wer das Siegel nicht vor dem großen Frost vereint, erfriert mitsamt seiner Gilde. Darum können die Clans nicht ewig warten.
Шукаємо суперників…|Looking for opponents…|Gegner werden gesucht…
Гість|Guest|Gast
{} → тапни зелене|{} → tap a green tile|{} → tippe auf Grün
Тримати|Hold|Halten
Атака|Attack|Angriff
{} → тапни точку|{} → tap a spot|{} → tippe auf einen Punkt
ближній бій|melee|Nahkampf
стріляє здалеку|shoots from afar|Fernkampf
магія по площі|area magic|Flächenmagie
міцна піхота|tough infantry|zähe Infanterie
лікує своїх|heals allies|heilt Verbündete
дуже швидкий|very fast|sehr schnell
×2 по спорудах, по площі|×2 vs buildings, area|×2 gegen Gebäude, Fläche
×2 лише по спорудах|×2 vs buildings only|×2 nur gegen Gebäude
+25% шкоди поруч|+25% damage nearby|+25 % Schaden im Umkreis
дерево|wood|Holz
камінь|stone|Stein
камінь / {} на Золотій косі|stone / {} on the Golden Spit|Stein / {} auf der Landzunge
камінь /|stone /|Stein /
на Золотій косі|on the Golden Spit|auf der Landzunge
+100 до кожного ресурсу|+100 to each resource|+100 je Rohstoff
найм · +7 до армії|hiring · +7 army|Anwerben · +7 Armee
ворог не пройде|blocks enemies|hält Feinde auf
обмін 3:1, лише вдень|trade 3:1, daytime only|Tausch 3:1, nur tagsüber
стріляє сама|shoots on its own|schießt von selbst
сильна, по площі|strong, area damage|stark, Flächenschaden
для облоги|for siege units|für Belagerung
невидима пастка|invisible trap|unsichtbare Falle
Закрити|Close|Schließen
Найм воїнів|Hire warriors|Krieger anwerben
Армія {}/{}|Army {}/{}|Heer {}/{}
армія {}|army {}|Heer {}
Спершу збудуй|First build a|Bau zuerst eine
Казарму|Barracks|Kaserne
(«Будувати»). Кожна казарма дає +7 місць в армії.|(“Build”). Each barracks gives +7 army slots.|(„Bauen“). Jede Kaserne gibt +7 Armeeplätze.
Армія заповнена — збудуй ще одну казарму, щоб наймати більше.|The army is full. Build another barracks to hire more.|Das Heer ist voll. Bau eine weitere Kaserne, um mehr anzuwerben.
Стандартні — за їжу, елітні — за золото, облога — у Майстерні. Нових воїнів відкриває|Standard units cost food, elite units cost gold, siege needs a Workshop. New warriors are unlocked by the|Standardkrieger kosten Nahrung, Elite kostet Gold, Belagerung braucht die Werkstatt. Neue Krieger bringt:
вже є|already built|vorhanden
еліта|elite|Elite
облога|siege|Belager.
Будівництво|Construction|Bauen
Обери споруду, потім тапни зелену клітинку біля гільдії чи прапора. Нові споруди відкриває|Pick a building, then tap a green tile near the guild or a flag. New buildings are unlocked by the|Wähl ein Gebäude und tippe auf ein grünes Feld bei Gilde oder Flagge. Neue Gebäude bringt:
відбудувати|rebuild|wieder aufbauen
макс. 5|max 5|max. 5
ставить розвідник|placed by the scout|setzt der Späher
нова зона будівництва|new building area|neue Baufläche
Каменепад: тапни ворожі споруди, які бачиш|Rockfall: tap enemy buildings you can see|Steinschlag: tippe auf sichtbare Feindgebäude
Скасувати|Cancel|Abbrechen
Поставити прапор ({})|Place flag ({})|Flagge setzen ({})
Купити прапор|Buy a flag|Flagge kaufen
Стояти|Hold|Halten
Додому|Home|Rückzug
У групу|Group|Gruppe
Зняти|Clear|Aufheben
Споруда|Building|Gebäude
{}/хв|{}/min|{}/Min.
під захистом Застави|protected by the Bastion|von der Bastion geschützt
Знести|Demolish|Abreißen
Обрано|Selected|Gewählt
Прапор ставиться на місці розвідника…|Placing the flag where the scout stands…|Die Flagge kommt an den Platz des Spähers…
Знести споруду? Ресурси не повертаються.|Demolish this building? Resources are not refunded.|Gebäude abreißen? Rohstoffe gibt es nicht zurück.
Споруду знесено|Building demolished|Gebäude abgerissen
Стоять і боронять місце|Holding this position|Halten die Stellung
Відступаємо до гільдії — без бою|Retreating to the guild without a fight|Rückzug zur Gilde, ohne Kampf
Тапни номер групи внизу|Tap a group number below|Tippe unten auf eine Gruppennummer
червона|red|rot
синя|blue|blau
зелена|green|grün
жовта|yellow|gelb
Мечник|Swordsman|Schwertkämpfer
Лучниця|Archer|Bogenschützin
Списоносець|Spearman|Speerträger
Маг|Mage|Magier
Жрець|Priest|Priester
Ассасін|Assassin|Assassine
Командир|Commander|Kommandant
Катапульта|Catapult|Katapult
Лісорубка|Lumber camp|Holzfäller
Шахта|Mine|Mine
Склад|Storehouse|Lager
Стіна|Wall|Mauer
Вежа|Tower|Turm
Пушка|Cannon|Kanone
Міна|Land mine|Landmine
Хутір|Homestead|Gehöft
Гільдія|Guild|Gilde
їжа|food|Nahrung
золото|gold|Gold
Мечник, лучниця|Swordsman, archer|Schwertkämpfer, Bogenschützin
Списоносець · стандартні герої +5% HP|Spearman · standard units +5% HP|Speerträger · Standardkrieger +5 % HP
Маг, жрець|Mage, priest|Magier, Priester
Ассасін · усі герої +5% шкоди|Assassin · all units +5% damage|Assassine · alle Krieger +5 % Schaden
Командир · жерці лікують і в бою|Commander · priests heal in combat too|Kommandant · Priester heilen auch im Kampf
Усі герої +10% HP і шкоди|All units +10% HP and damage|Alle Krieger +10 % HP und Schaden
Ферма, лісорубка, шахта, склад, казарма, стіна|Farm, lumber camp, mine, storehouse, barracks, wall|Farm, Holzfäller, Mine, Lager, Kaserne, Mauer
Вежа, базар|Tower, bazaar|Turm, Basar
Майстерня, таран|Workshop, battering ram|Werkstatt, Rammbock
Катапульта, пушка|Catapult, cannon|Katapult, Kanone
Міни|Land mines|Landminen
Усі споруди +20% HP, ремонт ×2|All buildings +20% HP, repair ×2|Alle Gebäude +20 % HP, Reparatur ×2
Кожен рівень: +2 клітинки зони будівництва|Each level: +2 tiles of building area|Jede Stufe: +2 Felder Baufläche
Розвідник з першої секунди, огляд 7|Scout from the first second, sight 7|Späher ab der ersten Sekunde, Sicht 7
Прапори: 1 · огляд 8|Flags: 1 · sight 8|Flaggen: 1 · Sicht 8
Прапори: 2 · +10% швидкості · бачить міни поруч|Flags: 2 · +10% speed · sees nearby land mines|Flaggen: 2 · +10 % Tempo · sieht nahe Landminen
Прапори: 3 · огляд 11 · міни на 4 клітинки|Flags: 3 · sight 11 · land mines within 4 tiles|Flaggen: 3 · Sicht 11 · Landminen bis 4 Felder
Огляд 13 · міни на 6 · розвідник за 1 хв · прапори +50% HP|Sight 13 · land mines within 6 · scout back in 1 min · flags +50% HP|Sicht 13 · Landminen bis 6 · Späher nach 1 Min. · Flaggen +50 % HP
Інженерія|Engineering|Technik
Оборона|Defence|Abwehr
Господарство|Economy|Wirtschaft
Інжен.|Engin.|Technik
Госп.|Econ.|Wirtsch.
Гартована сталь|Tempered steel|Gehärteter Stahl
стандартні герої +10% шкоди|standard units +10% damage|Standardkrieger +10 % Schaden
Марш|March|Marsch
+15% швидкості поза своєю землею|+15% speed outside your land|+15 % Tempo außerhalb deines Landes
Ветерани|Veterans|Veteranen
після 3 вбивств — зірка: +20% HP і шкоди|a star after 3 kills: +20% HP and damage|nach 3 Siegen ein Stern: +20 % HP und Schaden
Дружина|Household guard|Leibgarde
елітні герої −20% ціни|elite units cost 20% less|Elite kostet 20 % weniger
Бойовий клич|War cry|Kriegsschrei
КНОПКА: армія +30% швидкості й шкоди на 20 с|BUTTON: army +30% speed and damage for 20 s|KNOPF: Heer +30 % Tempo und Schaden für 20 s
Легіон|Legion|Legion
ліміт армії +10|army limit +10|Armeelimit +10
Гострі клинки|Sharp blades|Scharfe Klingen
усі воїни +8% шкоди|all warriors +8% damage|alle Krieger +8 % Schaden
Похідні лікарі|Field medics|Feldärzte
герої поза боєм +1 HP/с|units out of combat +1 HP/s|Krieger außerhalb des Kampfes +1 HP/s
Жага битви|Bloodlust|Kampfrausch
вбивство лікує 15 HP|a kill heals 15 HP|ein Sieg heilt 15 HP
Чемпіони|Champions|Champions
усі воїни +10% HP, ліміт армії +5|all warriors +10% HP, army limit +5|alle Krieger +10 % HP, Armeelimit +5
Теслярі|Carpenters|Zimmerleute
споруди −15% ціни|buildings cost 15% less|Gebäude kosten 15 % weniger
Облогова школа|Siege school|Belagerungsschule
атакуючі споруди −25% ціни|siege units cost 25% less|Belagerungswaffen kosten 25 % weniger
Важкі снаряди|Heavy shot|Schwere Geschosse
облога +25% шкоди по спорудах|siege +25% damage to buildings|Belagerung +25 % Schaden an Gebäuden
Польова майстерня|Field workshop|Feldwerkstatt
облога лікується біля свого прапора|siege units heal near your flag|Belagerungswaffen heilen bei eigener Flagge
Каменепад|Rockfall|Steinschlag
КНОПКА: 300 шкоди спорудам у точці|BUTTON: 300 damage to buildings at a spot|KNOPF: 300 Schaden an Gebäuden am Zielpunkt
Майстри облоги|Siege masters|Belagerungsmeister
атакуючі споруди +50% HP|siege units +50% HP|Belagerungswaffen +50 % HP
Ковані осі|Forged axles|Eiserne Achsen
облога +25% швидкості|siege units +25% speed|Belagerung +25 % Tempo
Далекобійність|Long range|Große Reichweite
катапульти й пушки +1 дальність|catapults and cannons +1 range|Katapulte und Kanonen +1 Reichweite
Швидка подача|Quick loading|Schnellladung
вежі й пушки стріляють на 20% частіше|towers and cannons fire 20% faster|Türme und Kanonen feuern 20 % schneller
Руйнівники|Wreckers|Abrisstrupp
облога +20% шкоди по спорудах|siege +20% damage to buildings|Belagerung +20 % Schaden an Gebäuden
Мурування|Masonry|Mauerwerk
стіни й вежі +25% HP|walls and towers +25% HP|Mauern und Türme +25 % HP
Варта|Sentries|Wachposten
вежі +1 дальність, б’ють розвідників|towers +1 range and hit scouts|Türme +1 Reichweite, treffen Späher
Ополчення|Militia|Miliz
коли б’ють Заставу — 4 мечники (раз на 3 хв)|when the Bastion is hit: 4 swordsmen (every 3 min)|Angriff auf die Bastion ruft 4 Schwertkämpfer (alle 3 Min.)
Незламна застава|Unbroken bastion|Unbeugsame Bastion
Застава +40% HP і шкоди|Bastion +40% HP and damage|Bastion +40 % HP und Schaden
Неприступність|Bulwark|Bollwerk
КНОПКА: споруди −50% шкоди на 20 с|BUTTON: buildings take 50% less damage for 20 s|KNOPF: Gebäude −50 % Schaden für 20 s
Стіни предків|Ancestral walls|Mauern der Ahnen
Застава й гільдія лікуються 2%/с поза боєм (до зими)|Bastion and guild heal 2%/s out of combat (until winter)|Bastion und Gilde heilen 2 %/s außerhalb des Kampfes (bis zum Winter)
Трясовина|Quagmire|Morast
вороги на твоїй землі −15% швидкості|enemies on your land −15% speed|Feinde auf deinem Land −15 % Tempo
Сигнальні вогні|Beacons|Signalfeuer
споруди бачать на 2 клітинки далі, і вночі теж|buildings see 2 tiles farther, at night too|Gebäude sehen 2 Felder weiter, auch nachts
Кам’яна шкіра|Stone skin|Steinhaut
усі споруди отримують на 10% менше шкоди|all buildings take 10% less damage|alle Gebäude erleiden 10 % weniger Schaden
Остання межа|Last stand|Letztes Gefecht
гільдія +25% HP і б’є вдвічі сильніше|guild +25% HP and hits twice as hard|Gilde +25 % HP und doppelter Schaden
Щедра земля|Fertile land|Fruchtbares Land
видобуток +15%|income +15%|Ertrag +15 %
Повні комори|Full granaries|Volle Speicher
склади +50%|storage +50%|Lager +50 %
Мисливці|Hunters|Jäger
+50% нагород з монстрів і дарів|+50% rewards from monsters and gifts|+50 % Belohnung von Monstern und Gaben
Торговий дім|Trading house|Handelshaus
базар 2:1 замість 3:1|bazaar 2:1 instead of 3:1|Basar 2:1 statt 3:1
Найманці|Mercenaries|Söldner
КНОПКА: 6 мечників на 60 с за 15 золота|BUTTON: 6 swordsmen for 60 s, costs 15 gold|KNOPF: 6 Schwertkämpfer für 60 s, kostet 15 Gold
Золотий вік|Golden age|Goldenes Zeitalter
Хутір дає ×3|Homestead gives ×3|Gehöft bringt ×3
Щедрі жнива|Rich harvest|Reiche Ernte
видобуток ще +10%|another +10% income|weitere +10 % Ertrag
Ополченський збір|Levy|Aushebung
найм воїнів −15% ціни|warriors cost 15% less|Krieger kosten 15 % weniger
Скарбниця|Treasury|Schatzkammer
+0,15 золота за секунду|+0.15 gold per second|+0,15 Gold pro Sekunde
Зимові запаси|Winter stores|Wintervorräte
зима не зменшує видобуток|winter doesn’t cut income|der Winter senkt den Ertrag nicht
Вовк|Wolf|Wolf
Розбійник|Bandit|Räuber
Троль|Troll|Troll
Древній страж|Ancient Guardian|Uralter Wächter
Введи код кімнати|Enter the room code|Gib den Raumcode ein
Ти|You|Du
Відкрита кімната — видно у списку|Public room, shown in the list|Offener Raum, in der Liste sichtbar
Закрита кімната — вхід лише за кодом|Private room, entry by code only|Privater Raum, nur mit Code
{} онлайн|{} online|{} online
онлайн|online|online
Вийти з бою в головне меню? (Повернутися можна кнопкою «Повернутися до бою».)|Leave the battle for the main menu? (You can come back with the “Return to battle” button.)|Den Kampf verlassen und ins Hauptmenü? (Mit „Zurück in den Kampf“ kommst du wieder hinein.)
Рамка|Box|Rahmen
Рух|Move|Ziehen
Рамка: обведи воїнів пальцем, щоб обрати|Box: draw around warriors to select them|Rahmen: umkreise Krieger, um sie zu wählen
Рух: палець рухає карту|Move: your finger drags the map|Ziehen: dein Finger bewegt die Karte
Туман: УВІМК|Fog: ON|Nebel: AN
Туман: ВИМК|Fog: OFF|Nebel: AUS
готовий|ready|bereit
офлайн|offline|offline
господар|host|Gastgeber
Почати гру (тест)|Start game (test)|Spiel starten (Test)
Пісочниця: усі 4 імперії — твої, перемикайся кнопкою зверху|Sandbox: all 4 empires are yours, switch with the button above|Sandkasten: Alle 4 Reiche gehören dir, wechsle mit dem Knopf oben
Скасувати готовність|Not ready|Doch nicht bereit
Готово|Ready|Bereit
гра почнеться, коли всі натиснуть «Готово»|the game starts when everyone taps “Ready”|das Spiel beginnt, wenn alle auf „Bereit“ tippen
чекаємо суперника. Надішли код другові або додай бота.|waiting for an opponent. Send the code to a friend or add a bot.|warte auf einen Gegner. Schick einem Freund den Code oder füge einen Bot hinzu.
Готові: {}/{}|Ready: {}/{}|Bereit: {}/{}
Півтори хвилини миру: будуйся й наймай. Військо й розвідник рушать після нього|A minute and a half of peace: build and hire. The army and the scout can move afterwards|Anderthalb Minuten Frieden: Bau und wirb an. Danach können Heer und Späher los
Оновлення…|Refreshing…|Wird aktualisiert…
Немає публічних кімнат.|No public rooms.|Keine offenen Räume.
Створи свою — і друзі побачать її тут.|Create one and friends will see it here.|Erstell einen, dann sehen ihn Freunde hier.
Бій іде|Battle in progress|Kampf läuft
Повна|Full|Voll
Очікування|Waiting|Wartet
Іде бій|In battle|Im Kampf
Увійти|Log in|Anmelden
Створити акаунт|Create account|Konto erstellen
Нікнейм для гостя (без збереження статистики)|Guest nickname (statistics are not saved)|Spitzname für Gäste (Statistik wird nicht gespeichert)
Новий гравець|New player|Neuer Spieler
Новий нікнейм (до 16)|New nickname (up to 16)|Neuer Spitzname (bis 16)
Порада для iPhone: «Поділитися» → «На початковий екран»|iPhone tip: “Share” → “Add to Home Screen”|iPhone-Tipp: „Teilen“ → „Zum Home-Bildschirm“
iPhone: «Поділитися» → «На початковий екран», запусти з іконки|iPhone: “Share” → “Add to Home Screen”, then open it from the icon|iPhone: „Teilen“ → „Zum Home-Bildschirm“, dann über das Symbol starten
Написати повідомлення…|Write a message…|Nachricht schreiben…
ПАУЗА|PAUSE|PAUSE
Зняти свою паузу|Withdraw your pause|Eigene Pause aufheben
Повідомлень ще немає…|No messages yet…|Noch keine Nachrichten…
Гравець вийшов · пауза {}|A player left · pause {}|Ein Spieler ging · Pause {}
чекаємо на повернення до бою…|waiting for them to return…|warten auf die Rückkehr…
гру зупинено — можна поспілкуватись|game paused, feel free to chat|Spiel pausiert, ihr könnt chatten
Ви за паузу ({}/{})|You voted to pause ({}/{})|Du bist für Pause ({}/{})
гра зупиниться, коли всі згодні|the game stops when everyone agrees|das Spiel hält an, wenn alle zustimmen
{}/{} за паузу|{}/{} for a pause|{}/{} für Pause
{} імперію знищено|{} empire destroyed|{}: Reich vernichtet
{} зруйнувала Заставу — {} гільдія відкрита|{} destroyed the Bastion: {} guild is exposed|{} zerstörte die Bastion: Gilde {} ist ungeschützt
{} здолала Древнього стража|{} defeated the Ancient Guardian|{} besiegte den Uralten Wächter
Зима: видобуток −30%, гільдії не лікуються|Winter: income −30%, guilds don’t heal|Winter: Ertrag −30 %, Gilden heilen nicht
Хуртовина: Застави слабшають, удари по гільдіях — ×2 слави|Blizzard: Bastions weaken, hitting guilds gives ×2 glory|Schneesturm: Bastionen schwächer, Treffer auf Gilden bringen ×2 Ruhm
Велика стужа: Застави впали, гільдії мерзнуть, карту відкрито всім|Great frost: Bastions fell, guilds freeze, the map is revealed to all|Großer Frost: Bastionen gefallen, Gilden erfrieren, Karte für alle offen
{} захопила аванпост|{} captured an outpost|{} eroberte einen Außenposten
Мир {}|Peace {}|Frieden {}
військо стоїть|the army waits|das Heer wartet
Гільдія: рівень і перки|Guild: level and perks|Gilde: Stufe und Perks
{}: {} / {} (склад)|{}: {} / {} (storage)|{}: {} / {} (Lager)
Вашу гільдію знищено|Your guild has been destroyed|Deine Gilde wurde zerstört
Розвідник повернеться до гільдії за {}|The scout returns to the guild in {}|Der Späher ist in {} zurück
Потрібно: {}|Needed: {}|Nötig: {}
Потрібна Майстерня|You need a Workshop|Du brauchst eine Werkstatt
Командир може бути лише один|You can have only one Commander|Es kann nur einen Kommandanten geben
Потрібна казарма|You need a barracks|Du brauchst eine Kaserne
Ліміт армії — побудуй ще казарму|Army limit reached, build another barracks|Armeelimit erreicht, bau noch eine Kaserne
Прапори відкриває Дозор 2 у Заставі|Flags are unlocked by Watch 2 in the Bastion|Flaggen schaltet Wache 2 in der Bastion frei
Максимум прапорів: {}|Maximum flags: {}|Höchstzahl Flaggen: {}
Прапор куплено — обери розвідника й постав його|Flag bought. Select the scout and place it|Flagge gekauft. Wähl den Späher und setz sie
Мир: військо рушить через {}|Peace: the army can move in {}|Frieden: Das Heer kann in {} los
Атакуємо ціль!|Attacking the target!|Angriff auf das Ziel!
Ідемо через міст|Crossing the bridge|Über die Brücke
Ідемо — б'ємось дорогою|On the way, fighting as we go|Unterwegs, wir kämpfen auf dem Weg
дерева|wood|Holz
каменю|stone|Stein
їжі|food|Nahrung
золота|gold|Gold
ресурсів|resources|Rohstoffe
Недостатньо {}|Not enough {}|Zu wenig {}
Поза межами карти|Outside the map|Außerhalb der Karte
Це вода — тут не будують|That’s water, you can’t build here|Das ist Wasser, hier kannst du nicht bauen
Це гори — тут не будують|Those are mountains, you can’t build here|Das sind Berge, hier kannst du nicht bauen
Біля мосту будувати не можна — переправа має лишатися вільною|You can’t build near a bridge, the crossing must stay clear|An der Brücke darfst du nicht bauen, der Übergang muss frei bleiben
Тут вже є споруда|There’s already a building here|Hier steht schon ein Gebäude
Стіни не можна ставити біля прапора|Walls can’t be placed near a flag|Mauern dürfen nicht bei einer Flagge stehen
Занадто близько до іншої споруди (потрібен проміжок)|Too close to another building (leave a gap)|Zu nah an einem anderen Gebäude (Lücke nötig)
Поза зоною гільдії/прапора|Outside the guild or flag area|Außerhalb des Bereichs von Gilde oder Flagge
Уся карта — тапни «Огляд» ще раз, щоб повернутись|Whole map. Tap “Overview” again to go back|Ganze Karte. Tippe noch einmal auf „Übersicht“, um zurückzukehren
Звичайний масштаб|Normal zoom|Normaler Zoom
Треба бачити ціль — постав туди розвідника чи військо|You need to see the target. Send a scout or warriors there|Du musst das Ziel sehen. Schick einen Späher oder Krieger hin
Каменепад!|Rockfall!|Steinschlag!
{}: ще {} с. Поки будується, її не можна атакувати чи прокачувати|{}: {} s left. While under construction it can’t be attacked or upgraded|{}: noch {} s. Im Bau kann es weder angegriffen noch ausgebaut werden
Хутір: потроху дає всі чотири ресурси — навіть коли все витрачено|Homestead: slowly gives all four resources, even when you’re broke|Gehöft: liefert nach und nach alle vier Rohstoffe, auch wenn alles ausgegeben ist
Склад: +100 місця для кожного ресурсу (зараз {})|Storehouse: +100 space for each resource (now {})|Lager: +100 Platz je Rohstoff (jetzt {})
Гільдія під захистом Застави — поки Застава стоїть, ворог її не зачепить|The Bastion protects your guild. While it stands, enemies can’t touch it|Die Bastion schützt deine Gilde. Solange sie steht, kommt kein Feind heran
Гільдія відкрита — Заставу втрачено!|Your guild is exposed, the Bastion is lost!|Deine Gilde ist ungeschützt, die Bastion ist verloren!
споруда|building|Gebäude
спершу зруйнуй Заставу|destroy the Bastion first|zerstöre zuerst die Bastion
розбий табір заради слави й ресурсів|clear the camp for glory and resources|räum das Lager für Ruhm und Rohstoffe
Твій аванпост: бачить далеко навколо. Стеж, щоб не відбили|Your outpost: it sees far around. Don’t let anyone take it|Dein Außenposten: Er sieht weit. Pass auf, dass ihn keiner nimmt
Нічийний аванпост|Neutral outpost|Neutraler Außenposten
Ворожий аванпост|Enemy outpost|Feindlicher Außenposten
тримай у колі воїна 1 хвилину без ворогів, і він твій|keep a warrior in the circle for 1 minute with no enemies and it’s yours|halt 1 Minute lang einen Krieger ohne Feinde im Kreis, dann gehört er dir
Нерозвідана земля — відправ розвідника|Unexplored land. Send the scout|Unerforschtes Land. Schick den Späher
Вода — Злату переходь мостами (їх три)|Water. Cross the Zlata by one of three bridges|Wasser. Über die Zlata führen drei Brücken
Гори — не пройти й не збудувати. Обходь|Mountains. No way through and no building here|Berge. Hier kommt man nicht durch und kann nicht bauen
Міст — його не зруйнувати, і біля нього не можна будувати|A bridge. It can’t be destroyed, and you can’t build next to it|Eine Brücke. Sie ist unzerstörbar, daneben darf man nicht bauen
Золота коса — тут шахта видобуває золото. Острів стереже Древній страж|Golden Spit. Mines here give gold. The Ancient Guardian protects the island|Goldene Landzunge. Minen liefern hier Gold. Der Uralte Wächter bewacht die Insel
Плац {}|Drill Yard {}|Übungsplatz {}
Захоплення {}|Capturing {}|Eroberung {}
ПОТОЧНА|CURRENT|AKTUELL
Хуртовина|Blizzard|Schneesturm
Стужа|Frost|Frost
Зима {}|Winter {}|Winter {}
Хуртовина {}|Blizzard {}|Schneesturm {}
Стужа {}|Frost {}|Frost {}
{}мс|{} ms|{} ms
мс|ms|ms
+Ресурси|+Resources|+Rohstoffe
+5 хв|+5 min|+5 Min.
Завершити|Finish|Beenden
Пісочниця: ресурси до 500, +1000 слави|Sandbox: resources up to 500, +1000 glory|Sandkasten: Rohstoffe auf 500, +1000 Ruhm
Пісочниця: +5 хвилин|Sandbox: +5 minutes|Sandkasten: +5 Minuten
За: {}|As: {}|Als: {}
Для повного екрана без адресної стрічки: Поділитися → «На початковий екран», і запусти з іконки|For full screen without the address bar: Share → “Add to Home Screen”, then open it from the icon|Für Vollbild ohne Adressleiste: Teilen → „Zum Home-Bildschirm“, dann über das Symbol starten
Дерево|Wood|Holz
Камінь|Stone|Stein
Їжа|Food|Nahrung
Золото|Gold|Gold
Завдання виконано.|Quest complete.|Auftrag erfüllt.
Наступні — за {}|Next ones in {}|Nächste in {}
максимум|maximum|Maximum
{} / {} слави|{} / {} glory|{} / {} Ruhm
лишилось {}|{} left|noch {}
Можна обрати перк.|You can pick a perk.|Du kannst einen Perk wählen.
Наступний перк — на рівні {}.|Next perk at level {}.|Nächster Perk auf Stufe {}.
Усі десять перків обрано.|All ten perks chosen.|Alle zehn Perks gewählt.
Після 12-го кожен рівень ще дає +3% HP гільдії, +2% видобутку і +1 місце в армії.|After level 12 each level also gives +3% guild HP, +2% income and +1 army slot.|Ab Stufe 12 gibt jede Stufe +3 % Gilden-HP, +2 % Ertrag und +1 Armeeplatz.
Слава приходить за бій, монстрів, дари ріки й завдання.|You earn glory from fighting, monsters, river gifts and quests.|Ruhm gibt es für Kämpfe, Monster, Flussgaben und Aufträge.
активне вміння|active ability|aktive Fähigkeit
Обери перк|Pick a perk|Wähl einen Perk
віха рівня {}|level {} milestone|Meilenstein Stufe {}
Дерево перків|Perk tree|Perk-Baum
Завдання гільдії|Guild quests|Gildenaufträge
для всіх|for everyone|für alle
нагорода {} слави|reward {} glory|Belohnung {} Ruhm
карта|map|Karte
господарство|economy|Wirtschaft
Взяти|Take|Annehmen
Перк обрано: {}|Perk chosen: {}|Perk gewählt: {}
У навчанні зиму вмикає окремий крок.|In the tutorial winter has its own step.|Im Tutorial kommt der Winter in einem eigenen Schritt.
Через {} настане зима: видобуток −30%, гільдії й Застави перестануть лікуватися.|Winter comes in {}: income −30%, guilds and Bastions stop healing.|In {} kommt der Winter: Ertrag −30 %, Gilden und Bastionen heilen nicht mehr.
Зима. Через {} — хуртовина: Застави слабшають, удари по гільдіях дають ×2 слави.|Winter. Blizzard in {}: Bastions weaken, hitting guilds gives ×2 glory.|Winter. In {} Schneesturm: Bastionen werden schwächer, Treffer auf Gilden bringen ×2 Ruhm.
Хуртовина. Через {} — велика стужа: Застави впадуть, гільдії почнуть мерзнути.|Blizzard. Great frost in {}: Bastions will fall and guilds start to freeze.|Schneesturm. In {} großer Frost: Bastionen fallen, Gilden beginnen zu erfrieren.
Велика стужа: гільдії втрачають 1% HP кожні 3 с. Переможе той, чия гільдія втримається найдовше.|Great frost: guilds lose 1% HP every 3 s. The guild that lasts longest wins.|Großer Frost: Gilden verlieren alle 3 s 1 % HP. Wessen Gilde am längsten hält, gewinnt.
{} (зараз {})|{} (now {})|{} (jetzt {})
Максимальний рівень|Maximum level|Höchste Stufe
потрібна гільдія ★{}|needs guild ★{}|Gilde ★{} nötig
ПОКРАЩИТИ|UPGRADE|AUSBAUEN
Бракує ресурсів|Not enough resources|Zu wenig Rohstoffe
Гільдія ★{}|Guild ★{}|Gilde ★{}
відкрито|open|geöffnet
ніч|night|Nacht
БАЗАР|BAZAAR|BASAR
Базар зруйновано — збудуй новий (Зодчівня 2).|The Bazaar was destroyed. Build a new one (Masons’ Lodge 2).|Der Basar wurde zerstört. Bau einen neuen (Bauhütte 2).
Уночі базар зачинений. Відкриється зранку.|The Bazaar is closed at night. It opens in the morning.|Nachts ist der Basar zu. Er öffnet am Morgen.
перк «Торговий дім» дає 2:1|the “Trading house” perk gives 2:1|der Perk „Handelshaus“ gibt 2:1
Курс {}:1 — віддаєш {}, отримуєш 1|Rate {}:1. You give {} and get 1|Kurs {}:1. Du gibst {} und bekommst 1
Віддаю|I give|Ich gebe
Отримую|I get|Ich bekomme
Віддаєш {}|You give {}|Du gibst {}
→ отримуєш {}|→ you get {}|→ du bekommst {}
ОБМІНЯТИ|TRADE|TAUSCHEN
Вміння перезаряджається: {}|Ability recharging: {}|Fähigkeit lädt: {}
Тапни ціль — ворожі споруди в радіусі 2 отримають 300 шкоди|Tap a target. Enemy buildings within 2 tiles take 300 damage|Tippe auf ein Ziel. Feindgebäude im Umkreis von 2 erleiden 300 Schaden
Найманці коштують 15 золота|Mercenaries cost 15 gold|Söldner kosten 15 Gold
Бойовий клич! Армія +30% швидкості й шкоди на 20 с|War cry! Army +30% speed and damage for 20 s|Kriegsschrei! Heer +30 % Tempo und Schaden für 20 s
Неприступність! Споруди −50% шкоди на 20 с|Bulwark! Buildings take 50% less damage for 20 s|Bollwerk! Gebäude −50 % Schaden für 20 s
Найманці прибули на 60 с|Mercenaries arrived for 60 s|Söldner sind für 60 s da
{}с|{}s|{}s
Спершу виділи воїнів|Select warriors first|Wähl zuerst Krieger
Група {}: {} юнітів|Group {}: {} units|Gruppe {}: {} Einheiten
Група {} порожня|Group {} is empty|Gruppe {} ist leer
Групу {} розпущено|Group {} disbanded|Gruppe {} aufgelöst
Уся армія|Whole army|Ganzes Heer
Обрані|Selected|Gewählte
Група {}|Group {}|Gruppe {}
{} воїн.|{} units|{} Krieger
обраних ({})|selected ({})|Gewählte ({})
обраних воїнів|selected warriors|gewählte Krieger
{} зараз|{} now|{} jetzt
Накази|Orders|Befehle
1) що робити → 2) хто → 3) тапни точку на карті.|1) what to do → 2) who → 3) tap a spot on the map.|1) was → 2) wer → 3) tippe auf einen Punkt der Karte.
Що робити|What to do|Was tun
Атакувати|Attack|Angreifen
іти й битися дорогою|move and fight on the way|gehen und unterwegs kämpfen
Утримувати|Hold|Halten
стояти й боронити точку|stand and defend a spot|stehen und einen Punkt verteidigen
Хто|Who|Wer
Обрати точку на карті|Pick a spot on the map|Punkt auf der Karte wählen
Групи — записати {}|Groups: save {}|Gruppen: {} speichern
Розпустити групу|Disband group|Gruppe auflösen
Армії ще немає — найми воїнів|No army yet. Hire warriors|Noch kein Heer. Wirb Krieger an
У цій групі нікого немає|This group is empty|Diese Gruppe ist leer
Немає воїнів для наказу|No warriors to command|Keine Krieger für den Befehl
Тримаємо точку|Holding the spot|Wir halten den Punkt
В атаку!|Attack!|Zum Angriff!
вимк|off|aus
увімк|on|an
Звуки: {}|Sounds: {}|Töne: {}
Музика: {}|Music: {}|Musik: {}
Якість: {}|Quality: {}|Qualität: {}
Мінімапа: {}|Minimap: {}|Minikarte: {}
увімкнена|on|an
вимкнена|off|aus
Код {} скопійовано|Code {} copied|Code {} kopiert
Скопіюй код|Copy the code|Kopier den Code
Заходь у «Чотири Імперії»! Код кімнати: {}|Join me in Four Empires! Room code: {}|Spiel mit mir Vier Reiche! Raumcode: {}
Чотири Імперії|Four Empires|Vier Reiche
Авто|Auto|Auto
Висока|High|Hoch
Економ|Eco|Sparsam
{} кадрів/с|{} fps|{} fps
Армії ще немає — найми воїнів («Найм»)|No army yet. Hire warriors (“Hire”)|Noch kein Heer. Wirb Krieger an („Anwerben“)
Усі воїни вже в групах|All warriors are already in groups|Alle Krieger sind schon in Gruppen
Усі|All|Alle
Усі воїни поза групами (клавіша 0)|All warriors without a group (key 0)|Alle Krieger ohne Gruppe (Taste 0)
Вільні|Free|Freie
Група {} порожня: обери воїнів і тапни тут, щоб записати|Group {} is empty: select warriors and tap here to save them|Gruppe {} ist leer: Wähl Krieger und tippe hier, um sie zu speichern
Скелі|Rocks|Felsen
шахта ×1.5|mine ×1.5|Mine ×1,5
ферма і лісорубка ×0.75|farm and lumber camp ×0.75|Farm und Holzfäller ×0,75
Родюча рівнина|Fertile plain|Fruchtbare Ebene
ферма ×1.5|farm ×1.5|Farm ×1,5
шахта ×0.75|mine ×0.75|Mine ×0,75
Ліс|Forest|Wald
лісорубка ×1.5|lumber camp ×1.5|Holzfäller ×1,5
шахта і ферма ×0.75|mine and farm ×0.75|Mine und Farm ×0,75
Прадавній ліс|Ancient forest|Uralter Wald
лісорубка ×2 (рідкісний)|lumber camp ×2 (rare)|Holzfäller ×2 (selten)
Чорнозем|Black soil|Schwarzerde
ферма ×2 (рідкісний)|farm ×2 (rare)|Farm ×2 (selten)
Багата руда|Rich ore|Reiches Erz
шахта ×2 (рідкісний)|mine ×2 (rare)|Mine ×2 (selten)
Золота коса|Golden Spit|Goldene Landzunge
шахта видобуває золото|mines give gold|Minen liefern Gold
Знищ 6 ворожих воїнів|Kill 6 enemy warriors|Besiege 6 feindliche Krieger
Зруйнуй 2 ворожі споруди|Destroy 2 enemy buildings|Zerstöre 2 feindliche Gebäude
Розбий будь-який табір монстрів|Clear any monster camp|Räum ein beliebiges Monsterlager
Здолай троля біля мосту|Defeat a troll at a bridge|Besiege einen Troll an einer Brücke
Збери 4 дари ріки|Collect 4 river gifts|Sammle 4 Flussgaben
Утримай Золоту косу 60 с|Hold the Golden Spit for 60 s|Halte die Goldene Landzunge 60 s
Постав прапор за річкою|Place a flag across the river|Setz eine Flagge jenseits des Flusses
Знайди ворожу імперію|Find an enemy empire|Finde ein feindliches Reich
Збудуй 4 споруди|Build 4 buildings|Bau 4 Gebäude
Найми 6 воїнів|Hire 6 warriors|Wirb 6 Krieger an
Видобудь 120 ресурсів|Gather 120 resources|Sammle 120 Rohstoffe
Прокачай Плац, Зодчівню або Дозор|Upgrade the Drill Yard, Masons’ Lodge or Watch|Bau Übungsplatz, Bauhütte oder Wache aus
обери перк!|pick a perk!|wähl einen Perk!
★ Гільдія — рівень {}|★ Guild level {}|★ Gilde Stufe {}
Твій аванпост захопили|Your outpost was captured|Dein Außenposten wurde erobert
Аванпост твій: видно все довкола|The outpost is yours: you see everything around|Der Außenposten gehört dir: Du siehst alles ringsum
+{} слави|+{} glory|+{} Ruhm
Древнього стража здолано: +50% золота з Коси на 3 хв|Ancient Guardian defeated: +50% gold from the Spit for 3 min|Uralter Wächter besiegt: 3 Min. lang +50 % Gold von der Landzunge
Вовків розбито|Wolves defeated|Wölfe besiegt
Розбійників розбито|Bandits defeated|Räuber besiegt
Троля розбито|Troll defeated|Troll besiegt
Відбудовано: {}|Rebuilt: {}|Wieder aufgebaut: {}
Ополчення вийшло боронити Заставу|The militia came out to defend the Bastion|Die Miliz verteidigt die Bastion
Дар ріки: +{}|River gift: +{}|Flussgabe: +{}
Завдання виконано: +{} слави|Quest complete: +{} glory|Auftrag erfüllt: +{} Ruhm
Не встиг.|Time’s up.|Zeit abgelaufen.
Гільдія пропонує нові завдання|The guild offers new quests|Die Gilde bietet neue Aufträge an
червону|red|rot
синю|blue|blau
зелену|green|grün
жовту|yellow|gelb
Знайдено {} імперію|Empire found: {}|Reich gefunden: {}
Твою імперію помітили|Your empire has been spotted|Dein Reich wurde entdeckt
Імперія {}|Empire {}|Reich {}
Гравець {}|Player {}|Spieler {}
Тренувальна база|Training base|Übungsbasis
Логін: 3–16 символів (літери, цифри, _)|Login: 3–16 characters (letters, digits, _)|Login: 3–16 Zeichen (Buchstaben, Ziffern, _)
Пароль: щонайменше 4 символи|Password: at least 4 characters|Passwort: mindestens 4 Zeichen
Такий логін уже зайнятий|This login is already taken|Dieser Login ist schon vergeben
Помилка реєстрації|Registration failed|Registrierung fehlgeschlagen
Невірний логін або пароль|Wrong login or password|Falscher Login oder falsches Passwort
Помилка входу|Login failed|Anmeldung fehlgeschlagen
Кімнату не знайдено|Room not found|Raum nicht gefunden
Гра вже почалась|The game has already started|Das Spiel läuft schon
Кімната повна (макс. 4)|The room is full (max 4)|Der Raum ist voll (max. 4)
Потрібно щонайменше 2 гравці|At least 2 players are needed|Mindestens 2 Spieler nötig
Бій уже завершився|The battle is already over|Der Kampf ist schon vorbei
Не вдалося повернутися до бою|Couldn’t return to the battle|Rückkehr in den Kampf fehlgeschlagen
Логін (латиниця, цифри, _)|Login (Latin letters, digits, _)|Login (Buchstaben, Ziffern, _)
Нікнейм (як тебе бачитимуть)|Nickname (how others see you)|Spitzname (so sehen dich andere)
Пароль (від 4 символів)|Password (4+ characters)|Passwort (ab 4 Zeichen)
Музика|Music|Musik
Весь екран|Full screen|Vollbild
КОД|CODE|CODE
Меню гри (Esc)|Game menu (Esc)|Spielmenü (Esc)
Меню гри|Game menu|Spielmenü
Мінімапа — тапни, щоб перейти|Minimap: tap to jump there|Minikarte: tippen, um hinzuspringen
Що робить палець (S)|What your finger does (S)|Was dein Finger macht (S)
Уся карта (M)|Whole map (M)|Ganze Karte (M)
Наблизити|Zoom in|Vergrößern
Віддалити|Zoom out|Verkleinern
До гільдії (Пробіл)|To the guild (Space)|Zur Gilde (Leertaste)
До гільдії|To the guild|Zur Gilde
Активне вміння (Q)|Active ability (Q)|Aktive Fähigkeit (Q)
Оновити|Refresh|Aktualisieren
Чотири|Four|Vier
Імперії|Empires|Reiche
Стратегія для телефона й ПК|Strategy for phone and PC|Strategie für Handy und PC
2–4 гравці|2–4 players|2–4 Spieler
Вхід|Log in|Anmelden
Реєстрація|Sign up|Registrieren
Грати гостем|Play as guest|Als Gast spielen
без збереження статистики|statistics not saved|ohne Statistik
Профіль і статистика|Profile and statistics|Profil und Statistik
Повернутися до бою|Return to battle|Zurück in den Kampf
Грати|Play|Spielen
швидкий бій|quick match|Schnellspiel
З другом|With a friend|Mit Freund
Кімнати|Rooms|Räume
Навчання|Tutorial|Tutorial
Пісочниця|Sandbox|Sandkasten
Інформація|Info|Info
Лідери|Leaders|Rangliste
Що нового|What’s new|Neuigkeiten
Грати з другом|Play with a friend|Mit Freund spielen
Створити кімнату|Create a room|Raum erstellen
Отримаєш код — надішли його другові.|You’ll get a code to send to your friend.|Du bekommst einen Code, den du verschicken kannst.
або введи код від друга|or enter a friend’s code|oder gib den Code eines Freundes ein
Код кімнати|Room code|Raumcode
Копіювати|Copy|Kopieren
Поділитися|Share|Teilen
Гравці|Players|Spieler
Почати гру|Start game|Spiel starten
Чекаємо гравців…|Waiting for players…|Warten auf Spieler…
Пауза і чат|Pause and chat|Pause und Chat
Як грати|How to play|Spielanleitung
Вийти в меню|Quit to menu|Zum Menü
Будувати|Build|Bauen
Нова гра|New game|Neues Spiel
Іконки: game-icons.net (CC BY 3.0). Шрифти: Rubik, Alegreya SC (OFL).|Icons: game-icons.net (CC BY 3.0). Fonts: Rubik, Alegreya SC (OFL).|Symbole: game-icons.net (CC BY 3.0). Schriften: Rubik, Alegreya SC (OFL).
Основи|Basics|Grundlagen
Герої|Units|Krieger
Перки|Perks|Perks
Монстри|Monsters|Monster
Легенда|Legend|Legende
Ласкаво просимо!|Welcome!|Willkommen!
Навчання проведе за руку: по одному кроку, з підсвіткою, куди тиснути. Це 10 хвилин, і вийти можна будь-коли.|The tutorial guides you step by step and highlights where to tap. It takes about 10 minutes and you can leave any time.|Das Tutorial führt dich Schritt für Schritt und zeigt, wohin du tippen musst. Es dauert etwa 10 Minuten, du kannst jederzeit aufhören.
Пройти навчання|Start the tutorial|Tutorial starten
Пропустити — я розберуся|Skip, I’ll figure it out|Überspringen, ich komme klar
Відкриті кімнати|Open rooms|Offene Räume
Мій профіль|My profile|Mein Profil
Лідерборд|Leaderboard|Rangliste
Вийти з акаунта|Log out|Abmelden
Мова|Language|Sprache
Показати на карті|Show on map|Auf der Karte zeigen
елітні герої коштують на 30% менше золота|elite heroes cost 30% less gold|Elitehelden kosten 30 % weniger Gold
Бойовий темп|Battle tempo|Kampftempo
усі герої б’ють на 10% частіше|all heroes attack 10% faster|alle Helden greifen 10 % schneller an
Загартування|Tempering|Stählung
усі герої +5% HP, шкоди й швидкості атаки|all heroes +5% HP, damage and attack speed|alle Helden +5 % HP, Schaden und Angriffstempo
Велике військо|Great host|Großes Heer
казарма дає 11 місць замість 7|a barracks gives 11 army slots instead of 7|eine Kaserne gibt 11 Plätze statt 7
Влучні бійниці|Keen embrasures|Gute Schießscharten
усі споруди +10% шкоди|all buildings +10% damage|alle Gebäude +10 % Schaden
Цілющий двір|Healing yard|Heilender Hof
армія біля гільдії лікується: 2 HP/с у радіусі 6|army heals near the guild: 2 HP/s within 6 cells|Armee heilt nahe der Gilde: 2 HP/s im Umkreis von 6
тарани й катапульти +35% HP|rams and catapults +35% HP|Rammböcke und Katapulte +35 % HP
облога +50% шкоди по спорудах|siege +50% damage to buildings|Belagerung +50 % Schaden an Gebäuden
коли б’ють Заставу — 4 мечники (раз на 2 хв)|when the Bastion is hit, 4 swordsmen appear (every 2 min)|wird die Bastion angegriffen, kommen 4 Schwertkämpfer (alle 2 Min.)
Твердиня|Stronghold|Festung
усі споруди +25% HP, а бойові ще й +15% шкоди|all buildings +25% HP, armed ones also +15% damage|alle Gebäude +25 % HP, bewaffnete auch +15 % Schaden
Сапери|Sappers|Mineure
міни +75% шкоди|mines +75% damage|Minen +75 % Schaden
Невтомна варта|Tireless watch|Unermüdliche Wache
бойові споруди стріляють на 20% частіше|armed buildings shoot 20% faster|bewaffnete Gebäude schießen 20 % schneller
Великий мур|Great wall|Große Mauer
стіни +30% HP|walls +30% HP|Mauern +30 % HP
місця на складі +25%|storage space +25%|Lagerplatz +25 %
КНОПКА: 6 мечників, 4 лучниці й жрець на 2 хв, безкоштовно|BUTTON: 6 swordsmen, 4 archers and a priest for 2 min, free|TASTE: 6 Schwertkämpfer, 4 Bogenschützinnen und ein Priester für 2 Min., kostenlos
+0,3 золота за секунду|+0.3 gold per second|+0,3 Gold pro Sekunde
Найманці прибули на 2 хвилини|Mercenaries are here for 2 minutes|Söldner sind für 2 Minuten da
Натисни перк, щоб прочитати, що він дає.|Tap a perk to read what it does.|Tippe auf einen Perk, um zu lesen, was er bringt.
Перк|Perk|Perk
Обери перк · рівень {}|Pick a perk · level {}|Wähl einen Perk · Stufe {}
Наступний вибір · рівень {}|Next choice · level {}|Nächste Wahl · Stufe {}
Склад повний|Storage full|Lager voll
+{} за хвилину|+{} per minute|+{} pro Minute
−20% HP, −15% шкоди|−20% HP, −15% damage|−20 % HP, −15 % Schaden
Біля своєї гільдії військо слабше|Your army is weaker near your own guild|Nahe der eigenen Gilde ist deine Armee schwächer
Своя база|Home base|Eigene Basis
За 10 клітинок від гільдії твоє військо має −20% HP і −15% шкоди. Базу мають тримати споруди.|Within 10 cells of your guild your army has −20% HP and −15% damage. Buildings should hold the base.|Im Umkreis von 10 Feldern um deine Gilde hat deine Armee −20 % HP und −15 % Schaden. Die Basis sollen Gebäude halten.
Обери воїнів і тапни карту: дійдуть і поб’ються самі. Щоб штурмувати, тапни ворожу споруду: військо спершу зніме вежі, пушки й Заставу поруч.|Pick units and tap the map: they walk and fight on their own. To storm a base, tap an enemy building: the army first takes down towers, cannons and the Bastion nearby.|Wähle Krieger und tippe auf die Karte: Sie laufen und kämpfen von selbst. Für einen Sturm tippe auf ein feindliches Gebäude: Die Armee schaltet erst Türme, Kanonen und die Bastion in der Nähe aus.
Шкода спорудам ×2,5. Слабкий проти людей.|Damage to buildings ×2.5. Weak against people.|Schaden an Gebäuden ×2,5. Schwach gegen Menschen.
нічия|draw|Unentschieden
нічиї|draws|Unentschieden
нічиїх|draws|Unentschieden
Н|D|U
Б’є споруди у 2,5 раза сильніше, але беззахисний проти людей. Найми один.|Hits buildings 2.5 times harder but is helpless against people. Hire one.|Trifft Gebäude 2,5-mal stärker, ist aber hilflos gegen Menschen. Heuere einen an.
Усі перки|All perks|Alle Perks
Обери режим|Choose a mode|Modus wählen
обери режим|choose a mode|Modus wählen
Режим|Mode|Modus
Режими|Modes|Modi
Класика|Classic|Klassisch
Знищ ворожі гільдії й вистій останнім.|Destroy the enemy guilds and be the last one standing.|Zerstöre die feindlichen Gilden und bleib als Letzter übrig.
Характер долини|Valley twist|Laune des Tals
Звичайний бій з однією випадковою особливістю.|A normal match with one random twist.|Ein normaler Kampf mit einer zufälligen Besonderheit.
Дерево знань|Tree of Knowledge|Baum der Weisheit
15 хвилин. Тримай воїнів біля Дерева й набирай очки.|15 minutes. Keep warriors by the Tree and score points.|15 Minuten. Halte Krieger am Baum und sammle Punkte.
Дерево знань: 15 хвилин. Веди воїнів у коло біля Дерева й набирай очки|Tree of Knowledge: 15 minutes. Lead warriors into the circle by the Tree and score points|Baum der Weisheit: 15 Minuten. Führe Krieger in den Kreis am Baum und sammle Punkte
Густі ліси|Dense forests|Dichte Wälder
дерева видобувається вдвічі більше, каменю на 30% менше|twice as much wood, 30% less stone|doppelt so viel Holz, 30 % weniger Stein
Рання зима|Early winter|Früher Winter
зима приходить на 12-й хвилині|winter comes at minute 12|der Winter kommt in Minute 12
Дикі землі|Wild lands|Wildes Land
удвічі більше монстрів і нагород за них|twice the monsters and twice the rewards|doppelt so viele Monster und Belohnungen
Золота лихоманка|Gold rush|Goldrausch
золоті жили є на обох берегах|gold veins on both banks|Goldadern an beiden Ufern
Довгі ночі|Long nights|Lange Nächte
ніч удвічі довша|nights are twice as long|die Nacht dauert doppelt so lang
Велика вода|High water|Hochwasser
бічних мостів немає, лише центральний|no side bridges, only the central one|keine Seitenbrücken, nur die mittlere
Щедра ріка|Generous river|Großzügiger Fluss
дари з’являються втричі частіше|gifts appear three times as often|Gaben erscheinen dreimal so oft
Довгий мир|Long peace|Langer Frieden
перші 4 хвилини без війни|the first 4 minutes are peaceful|die ersten 4 Minuten ohne Krieg
Родючий рік|Fertile year|Fruchtbares Jahr
увесь видобуток +25%|all income +25%|gesamter Ertrag +25 %
Час облоги|Age of siege|Zeit der Belagerung
тарани й катапульти на 30% дешевші|rams and catapults cost 30% less|Rammböcke und Katapulte 30 % billiger
Міцні мури|Strong walls|Starke Mauern
стіни й вежі вдвічі дешевші|walls and towers at half price|Mauern und Türme zum halben Preis
Густий туман|Thick fog|Dichter Nebel
усі бачать на чверть ближче|everyone sees a quarter less far|alle sehen ein Viertel weniger weit
Дотик Мідаса|Touch of Midas|Hand des Midas
золото в усіх безкінечне|everyone has endless gold|alle haben unendlich Gold
безкінечне|endless|unendlich
Дотик Мідаса: безкінечне|Touch of Midas: endless|Hand des Midas: unendlich
Інша|Another|Andere
Особливість долини|Valley twist|Besonderheit des Tals
Щитоносець|Shieldbearer|Schildträger
Лісоруб|Lumberjack|Holzfäller
Арбалетниця|Crossbow woman|Armbrustschützin
приймає постріли веж|draws tower fire|zieht Turmfeuer auf sich
ламає споруди|breaks buildings|bricht Gebäude
сильна, до 7 штук|strong, up to 7|stark, bis zu 7
×2,5 по спорудах, по площі|×2.5 to buildings, splash|×2,5 gegen Gebäude, Fläche
×2,5 лише по спорудах|×2.5, buildings only|×2,5, nur Gebäude
Дім алхіміка|Alchemist’s house|Haus des Alchemisten
зілля для всієї армії|potions for the whole army|Tränke für die ganze Armee
макс. 7|max. 7|max. 7
не в цьому режимі|not in this mode|nicht in diesem Modus
Списоносець, щитоносець, лісоруб|Spearman, shieldbearer, lumberjack|Speerträger, Schildträger, Holzfäller
Ассасін, арбалетниця|Assassin, crossbow woman|Assassine, Armbrustschützin
Майстерня, таран, дім алхіміка|Workshop, ram, alchemist’s house|Werkstatt, Rammbock, Haus des Alchemisten
Повторювати найм|Repeat hiring|Anwerben wiederholen
Повтор:|Repeat:|Wiederholen:
Обери воїна…|Pick a warrior…|Wähle einen Krieger…
Обери воїна: казарми найматимуть його самі, поки є ресурси й місце.|Pick a warrior: barracks will keep hiring it while you have resources and room.|Wähle einen Krieger: Die Kasernen werben ihn weiter an, solange Rohstoffe und Platz da sind.
Точка збору|Rally point|Sammelpunkt
Точка збору: є|Rally point: set|Sammelpunkt: gesetzt
Точку збору прибрано|Rally point removed|Sammelpunkt entfernt
Повтор найму вимкнено|Repeat hiring is off|Wiederholtes Anwerben ist aus
Казарми самі наймають: {}|Barracks keep hiring: {}|Kasernen werben weiter an: {}
Цього воїна ще не відкрито|This warrior isn’t unlocked yet|Dieser Krieger ist noch nicht frei
Нові воїни йтимуть сюди самі|New warriors will walk here on their own|Neue Krieger laufen von selbst hierher
Тапни місце, куди йтимуть нові воїни|Tap where new warriors should go|Tippe, wohin neue Krieger gehen sollen
Штурм|Assault|Sturm
Штурм: тапни ворожу споруду|Assault: tap an enemy building|Sturm: Tippe auf ein feindliches Gebäude
Тапни ворожу споруду, яку видно|Tap an enemy building you can see|Tippe auf ein sichtbares feindliches Gebäude
Штурм: військо збереться поруч, дочекається облоги й ударить разом|Assault: the army gathers nearby, waits for siege and strikes together|Sturm: Die Armee sammelt sich in der Nähe, wartet auf die Belagerung und schlägt gemeinsam zu
Штурм: зібралось {} з {}|Assault: {} of {} gathered|Sturm: {} von {} da
Штурм триває|Assault under way|Sturm läuft
Усі на місці — штурм!|Everyone is here, attack!|Alle sind da, Sturm!
Штурм завершено|Assault finished|Sturm beendet
Збирати дари самому|Collect gifts automatically|Gaben selbst sammeln
Збирає дари сам|Collecting gifts|Sammelt Gaben selbst
Розвідник чекає наказів|The scout awaits orders|Der Späher wartet auf Befehle
Розвідник сам збиратиме дари, які бачить|The scout will collect gifts it can see|Der Späher sammelt Gaben, die er sieht
Базу атакують|Base under attack|Basis wird angegriffen
Зілля|Potions|Tränke
Життя|Life|Leben
Лють|Fury|Zorn
Вітер|Wind|Wind
армія лікується, 2 HP/с, навіть у бою|the army heals 2 HP/s, even in combat|die Armee heilt 2 HP/s, auch im Kampf
армія завдає на 20% більше шкоди|the army deals 20% more damage|die Armee macht 20 % mehr Schaden
армія отримує на 20% менше шкоди|the army takes 20% less damage|die Armee erleidet 20 % weniger Schaden
армія рухається на 20% швидше|the army moves 20% faster|die Armee läuft 20 % schneller
Дім алхіміка зруйновано.|The alchemist’s house is destroyed.|Das Haus des Alchemisten ist zerstört.
{} діє ще {}|{} lasts {} more|{} wirkt noch {}
Котел холоне: {}|The cauldron is cooling: {}|Der Kessel kühlt ab: {}
Обери зілля. Воно одразу подіє на всю армію на 2 хвилини.|Pick a potion. It affects your whole army at once for 2 minutes.|Wähle einen Trank. Er wirkt sofort 2 Minuten lang auf die ganze Armee.
Ціна:|Cost:|Preis:
Тут росте Дерево знань|The Tree of Knowledge grows here|Hier wächst der Baum der Weisheit
Біля Дерева можна ставити лише вежі|Only towers can be built near the Tree|Am Baum sind nur Türme erlaubt
Дерево знань: воїни в колі приносять очки. Рахуються до 20 на гравця|Tree of Knowledge: warriors in the circle score points. Up to 20 per player count|Baum der Weisheit: Krieger im Kreis bringen Punkte. Bis zu 20 pro Spieler zählen
Вода — у цій долині Злату можна перейти лише центральним мостом|Water. In this valley the Zlata can only be crossed by the central bridge|Wasser. In diesem Tal führt nur die mittlere Brücke über die Zlata
Коса біля Дерева: вежі ставлять біля прапора, пушки й міни — ні|The spit by the Tree: towers go next to a flag, cannons and mines are not allowed|Die Landzunge am Baum: Türme neben einer Flagge, keine Kanonen und Minen
Дерево знань: правила|Tree of Knowledge: rules|Baum der Weisheit: Regeln
Кожен воїн у колі щосекунди приносить очки: звичайний 10, елітний 13, облога 15.|Each warrior in the circle scores every second: standard 10, elite 13, siege 15.|Jeder Krieger im Kreis bringt pro Sekunde Punkte: Standard 10, Elite 13, Belagerung 15.
Рахуються до 20 воїнів гравця. Якщо їх більше, гра бере найцінніших.|Up to 20 warriors per player count. If there are more, the most valuable ones are used.|Es zählen bis zu 20 Krieger pro Spieler. Bei mehr nimmt das Spiel die wertvollsten.
Поки в колі є хоч один твій воїн, маєш +0,5 золота за секунду.|While at least one of your warriors is in the circle, you get +0.5 gold per second.|Solange mindestens ein Krieger im Kreis steht, bekommst du +0,5 Gold pro Sekunde.
Застави й гільдії знищити не можна. Стін немає.|Bastions and guilds can’t be destroyed. There are no walls.|Bastionen und Gilden sind unzerstörbar. Es gibt keine Mauern.
Біля Дерева можна ставити вежі, але лише поруч зі своїм прапором.|You can build towers near the Tree, but only next to your flag.|Am Baum darfst du Türme bauen, aber nur neben deiner Flagge.
Слава йде в 1,5 раза швидше. Перк «Великий мур» тут зміцнює вежі.|Glory comes 1.5 times faster. The “Great wall” perk strengthens towers here.|Ruhm kommt 1,5-mal schneller. Der Perk „Große Mauer“ stärkt hier Türme.
Очки й час видно всім. На 15-й хвилині перемагає той, у кого очок більше.|Points and time are visible to all. At minute 15 the highest score wins.|Punkte und Zeit sehen alle. In Minute 15 gewinnt, wer mehr Punkte hat.
Особливості долини|Valley twists|Besonderheiten des Tals
Зілля діє 2 хвилини. Наступне можна варити через хвилину після закінчення.|A potion lasts 2 minutes. The next one can be brewed a minute after it ends.|Ein Trank wirkt 2 Minuten. Den nächsten kannst du eine Minute danach brauen.
Вежі, пушки й Застава стріляють спершу в нього, поки він поруч. Сам б’є слабко.|Towers, cannons and the Bastion shoot at him first while he is in range. Hits weakly.|Türme, Kanonen und die Bastion schießen zuerst auf ihn, solange er nah ist. Schlägt schwach zu.
Ламає споруди краще за інших звичайних воїнів.|Breaks buildings better than other standard warriors.|Bricht Gebäude besser als andere Standardkrieger.
Стріляє рідко, але дуже боляче. На імперію — не більше семи.|Shoots rarely but hits very hard. No more than seven per empire.|Schießt selten, trifft aber sehr hart. Höchstens sieben pro Reich.
Варить зілля, що діє 2 хвилини одразу на всю армію.|Brews potions that affect the whole army for 2 minutes.|Braut Tränke, die 2 Minuten auf die ganze Armee wirken.
У зоні будівництва своєї гільдії твоє військо має −20% HP і −15% шкоди. Базу мають тримати споруди.|Inside your guild’s building zone your army has −20% HP and −15% damage. Buildings should hold the base.|In der Bauzone deiner Gilde hat deine Armee −20 % HP und −15 % Schaden. Die Basis sollen Gebäude halten.
По спорудах|To buildings|Gegen Gebäude
По елітних|To elite|Gegen Elite
Очок порівну|Equal points|Punktgleichstand
Дерево знань обрало тебе|The Tree of Knowledge chose you|Der Baum der Weisheit hat dich gewählt
Дерево знань обрало:|The Tree of Knowledge chose:|Der Baum der Weisheit wählte:
Очки Дерева|Tree points|Baumpunkte
стіни +30% HP і лікуються самі поза боєм|walls +30% HP and repair themselves out of combat|Mauern +30 % HP und reparieren sich außerhalb des Kampfes
Штурм: тапни Дерево або ворожу споруду|Assault: tap the Tree or an enemy building|Sturm: Tippe auf den Baum oder ein feindliches Gebäude
Додати бота|Add a bot|Bot hinzufügen
легкий|easy|leicht
звичайний|normal|normal
складний|hard|schwer
Змінити рівень бота|Change bot level|Bot-Stufe ändern
Прибрати бота|Remove bot|Bot entfernen
Якщо зайде гравець, він займе місце бота. Бій лише з ботами не йде в статистику.|If a player joins, they take a bot’s seat. Matches against bots only don’t count in your stats.|Kommt ein Spieler dazu, übernimmt er den Platz eines Bots. Kämpfe nur gegen Bots zählen nicht für die Statistik.
Яка саме особливість — дізнаєшся на старті|You’ll find out which twist when the match starts|Welche Besonderheit es ist, erfährst du beim Start
Зв’язок перервався|Connection lost|Verbindung unterbrochen
Повертаємо тебе в бій. Він чекає 5 хвилин.|Getting you back into the match. It waits for 5 minutes.|Wir bringen dich zurück in den Kampf. Er wartet 5 Minuten.
Ти знову в бою|You’re back in the match|Du bist zurück im Kampf
Зв’язок переривався. Зайди в кімнату ще раз|The connection dropped. Join the room again|Die Verbindung war weg. Tritt dem Raum erneut bei
Зв’язок переривався. Почни ще раз|The connection dropped. Start again|Die Verbindung war weg. Starte erneut
Очки Дерева тепер {}|Tree points are now {}|Baumpunkte zählen jetzt {}
Ти відстаєш: найм на {} швидший, золота з кола {}|You’re behind: hiring is {} faster, gold from the circle {}|Du liegst zurück: Anwerben {} schneller, Gold aus dem Kreis {}
Мегагерой|Megahero|Megaheld
Мегагерой: стільки воїнів усередині|Megahero: this many warriors inside|Megaheld: so viele Krieger stecken darin
Коли в тебе понад 50 воїнів, семеро однакових поруч стають одним великим. Б’ється він приблизно як семеро. Золоте кільце показує, скільки їх іще живі. Поранений добирає новачків сам.|Once you have over 50 warriors, seven of a kind standing together become one big one. It fights about like seven. The golden ring shows how many are still alive. A wounded one takes in recruits by itself.|Ab über 50 Kriegern werden sieben gleiche nebeneinander zu einem großen. Er kämpft etwa wie sieben. Der goldene Ring zeigt, wie viele noch leben. Ein verwundeter nimmt von selbst Rekruten auf.
Що ближче кінець, то дорожче коло: від 5-ї хвилини очки ×2, від 10-ї ×3.|The later it gets, the more the circle is worth: points ×2 from minute 5, ×3 from minute 10.|Je später, desto wertvoller der Kreis: Punkte ×2 ab Minute 5, ×3 ab Minute 10.
Відстаєш від першого на 10 000 очок — наймаєш швидше й береш із кола більше золота. Що більше відставання, то сильніша допомога.|Trailing the leader by 10,000 points? You hire faster and get more gold from the circle. The bigger the gap, the stronger the help.|10.000 Punkte hinter dem Ersten? Du wirbst schneller an und bekommst mehr Gold aus dem Kreis. Je größer der Rückstand, desto stärker die Hilfe.
`;
