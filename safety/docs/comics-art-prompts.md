# Иллюстрации учебных комиксов


## Редакционная правка AI: косвенные идентификаторы

После проверки согласованности со сценарием верхний средний кадр ai.webp исправлен через Imagegen. В соседних с пустым первым столбцом ячейках теперь календарь, портфель и городское здание — дата/возраст, должность и город. Значки телефона, электронной почты и геометки убраны. Так иллюстрация соответствует задаче о возможности узнать человека по сочетанию косвенных сведений после удаления прямых контактов. Сетка 3 × 2, общий сюжет и композиции остальных кадров сохранены.

Точный промпт правки:

```text
Use case: precise-object-edit. Edit the attached six-panel comic atlas. CHANGE ONLY THE TOP MIDDLE PANEL, inside the spreadsheet cells on the laptop screen. This is a narrow factual correction for a lesson about INDIRECT identifiers.

The current top-middle spreadsheet has four columns: an empty dashed first column, then telephone icons, map-pin icons, and envelope icons. Preserve the blank/dashed first column. In every row, replace ALL three icon columns with:
- second column: a simple calendar pictogram (date/age-related information), no digits or letters;
- third column: a simple briefcase pictogram (occupation/job role), no text;
- fourth column: a simple city/building pictogram (city), no address text.
There must be NO telephone, email-envelope, or map-pin icons left in that top-middle spreadsheet. The idea is that direct names and contact details have been removed, but combined indirect identifiers remain.

Keep the exact same 1536×1024 canvas, strict 3×2 panel grid, all six panel boundaries, all characters, faces, hands, clothes, colors, inking, texture, lighting and compositions. Keep the spreadsheet's geometry, green header, grid lines, blank first-column cells and the AI panel to its right. ALL OTHER FIVE PANELS MUST STAY UNCHANGED. Do not add words, numbers, captions, speech bubbles, logos, or any additional elements. Only replace the specified pictograms in the top middle panel.
```


## Производство и структура

Созданы встроенным инструментом Imagegen. Шесть рисованных листов, каждый 1536 × 1024 px: три колонки и две строки по шесть квадратных кадров. Публикуемые файлы — WebP, кодирование ImageMagick quality 84 без изменения размеров, содержания и соотношения сторон. Иллюстрации созданы для этого курса, персонажи и интерфейсы вымышлены.

Порядок кадров во всех листах: завязка, соблазн, пауза, риск, безопасное действие, финал. Реплики и учебные объяснения размещаются в HTML, отдельно от рисунков. Изображения не являются точными снимками интерфейсов сервисов; условные пиктограммы показывают смысл ситуации. Сценарии и варианты действий находятся в comics-content.js.

## Файлы

| Файл | Тема |
| --- | --- |
| assets/comics/accounts.webp | Чрезмерные разрешения для одной фотографии |
| assets/comics/phishing.webp | Знакомый голос и новый получатель платежа |
| assets/comics/data.webp | Скриншот для публичного обращения |
| assets/comics/devices.webp | Разрешения расширения браузера |
| assets/comics/ai.webp | Состав данных в запросе к ИИ |
| assets/comics/incident.webp | Ошибочная передача и границы отзыва доступа |

## Визуальная проверка

Проверены все шесть листов: присутствуют шесть отдельных кадров, персонажи согласованы между эпизодами, события соответствуют теме, русский текст не запечён в изображение. Тонкие линии разделения кадров допустимы: проигрыватель обрезает кадры по сетке 3 × 2. Подписи и альтернативные описания остаются самостоятельным доступным текстом.

## Промпты

Для accounts и phishing изображения созданы с одинаковой спецификацией персонажей. Для data, devices, ai и incident лист accounts использован как стилевой референс. Промпты приведены полностью, без скрытых параметров.

### accounts

```text
Use case: illustration-story. Asset type: six-panel sprite atlas for an adult digital-safety educational comic on a Russian university website. Create one landscape 1536×1024 image containing EXACTLY SIX equally sized square panels in a strict 3 columns by 2 rows grid. Each panel occupies exactly one third width and one half height. Absolutely no gutters, no borders, no margin, no spanning artwork: clean hard cuts at x=512 and 1024, y=512. Draw each panel separately and fill its square fully. The web app will crop the six cells separately.

Style: sophisticated editorial graphic novel for adult students and colleagues, hand-inked dark navy contours, bright cool daylight, subtle paper texture, thoughtful cinematic composition and expressive believable human anatomy. Navy/cobalt blue and emerald accents, cool ivory/ice-blue background, restrained tiny coral accents for risk. No childish cartoon, no exaggerated superhero or hooded hacker. NO TEXT AT ALL: no letters, numbers, captions, logos, speech bubbles or watermarks, also on screens. Interfaces only schematic colored bars and pictograms.

Recurring protagonist Anya, an adult woman around 28, chin-length dark-brown bob haircut, cream overshirt open over a cobalt-blue top. Her friend Ilya, adult man around 30, short dark hair, thin round glasses and navy blue shirt. Keep same faces, clothing and proportions throughout. Contemporary home/work desk, natural objects, tasteful restrained interiors. Change camera angles and shot sizes. Favor storytelling interactions, not six identical portraits. Do not create a diagram or infographic; these are narrative scenes.
Story: Anya wants to crop one photo, but the online tool requests broad account access.
Six panels in exact reading order:
TOP LEFT: medium establishing scene of Anya at a bright desk, comparing a photo of a leafy plant on her laptop with a simple crop-frame preview, relaxed.
TOP MIDDLE: close over-shoulder view of laptop displaying a sign-in permission dialog, with many schematic pictograms of mail, cloud folders and profile beside a single photo. Anya's hand pauses above touchpad. The excessive scope is visually clear without words.
TOP RIGHT: close-up of Anya's thoughtful face, eyebrow raised; Ilya beside her gestures toward the mismatch between one photo and multiple data icons on the screen.
BOTTOM LEFT: hypothetical unsafe outcome, over-shoulder shot of Anya startled as many little mail-envelope and file pictograms appear streaming from her laptop toward a separate service window; restrained coral warning accent, no thief character and no text.
BOTTOM MIDDLE: safe alternative, Anya choosing a small local photo crop window containing only the single plant picture while the broad permission dialog is being dismissed; Ilya observes.
BOTTOM RIGHT: resolved scene, Anya holding up the successfully cropped plant photo on her phone, laptop shows only that image, calm confident smile at her desk. Keep all six scenes visually distinct.
```

### phishing

```text
Use case: illustration-story. Asset type: six-panel sprite atlas for an adult digital-safety educational comic on a Russian university website. Create one landscape 1536×1024 image containing EXACTLY SIX equally sized square panels in a strict 3 columns by 2 rows grid. Each panel occupies exactly one third width and one half height. Absolutely no gutters, no borders, no margin, no spanning artwork: clean hard cuts at x=512 and 1024, y=512. Draw each panel separately and fill its square fully. The web app will crop the six cells separately.

Style: sophisticated editorial graphic novel for adult students and colleagues, hand-inked dark navy contours, bright cool daylight, subtle paper texture, thoughtful cinematic composition and expressive believable human anatomy. Navy/cobalt blue and emerald accents, cool ivory/ice-blue background, restrained tiny coral accents for risk. No childish cartoon, no exaggerated superhero or hooded hacker. NO TEXT AT ALL: no letters, numbers, captions, logos, speech bubbles or watermarks, also on screens. Interfaces only schematic colored bars and pictograms.

Recurring protagonist Anya, an adult woman around 28, chin-length dark-brown bob haircut, cream overshirt open over a cobalt-blue top. Her friend Ilya, adult man around 30, short dark hair, thin round glasses and navy blue shirt. Keep same faces, clothing and proportions throughout. Contemporary home/work desk, natural objects, tasteful restrained interiors. Change camera angles and shot sizes. Favor storytelling interactions, not six identical portraits. Do not create a diagram or infographic; these are narrative scenes.
Story: a familiar friend sends a voice message asking for a quick payment to new recipient details; verification must use a known independent contact.
Six panels exact reading order:
TOP LEFT: Anya at a cafe table listening to a voice message through a phone she holds; generic chat portrait resembling Ilya and an audio waveform, no letters or numbers.
TOP MIDDLE: close-up of a phone payment screen with an unfamiliar generic recipient avatar and a prominent send button, Anya's hand ready to tap; a small chat waveform remains visible.
TOP RIGHT: Anya pausing, thoughtful concerned face, phone lowered slightly, cafe window light; she looks from the phone to a familiar contact card in her physical address notebook without any text.
BOTTOM LEFT: hypothetical unsafe outcome: Anya worried beside the phone; a payment token/coin has moved toward an unknown recipient icon on screen, restrained coral accent and disappointed expression; no written amounts.
BOTTOM MIDDLE: safe action: Anya deliberately calls her friend by a known saved contact, holding the phone to her ear, screen shows familiar portrait. Ilya in a separate small environment within same single panel is shown answering a phone, both integrated in a split composition inside that cell.
BOTTOM RIGHT: Ilya and Anya sitting together calmly, Ilya shows a reassuring stop gesture and his normal conversation screen; Anya has closed the payment screen, relaxed that she checked. No money transfer shown.
```

### data

```text
Use case: illustration-story. Asset type: six-panel sprite atlas for an adult digital-safety educational comic on a Russian university website. Create one landscape 1536×1024 image containing EXACTLY SIX equally sized square panels in a strict 3 columns by 2 rows grid. Each panel occupies exactly one third width and one half height. Absolutely no gutters, no borders, no margin, no spanning artwork: clean hard cuts at x=512 and 1024, y=512. Draw each panel separately and fill its square fully. The web app will crop the six cells separately.

Style: sophisticated editorial graphic novel for adult students and colleagues, hand-inked dark navy contours, bright cool daylight, subtle paper texture, thoughtful cinematic composition and expressive believable human anatomy. Navy/cobalt blue and emerald accents, cool ivory/ice-blue background, restrained tiny coral accents for risk. No childish cartoon, no exaggerated superhero or hooded hacker. NO TEXT AT ALL: no letters, numbers, captions, logos, speech bubbles or watermarks, also on screens. Interfaces only schematic colored bars and pictograms.

Recurring protagonist Anya, an adult woman around 28, chin-length dark-brown bob haircut, cream overshirt open over a cobalt-blue top. Her friend Ilya, adult man around 30, short dark hair, thin round glasses and navy blue shirt. Keep same faces, clothing and proportions throughout. Contemporary home/work desk, natural objects, tasteful restrained interiors. Change camera angles and shot sizes. Favor storytelling interactions, not six identical portraits. Do not create a diagram or infographic; these are narrative scenes.
The attached image is a STYLE AND CHARACTER REFERENCE ONLY. Keep the same drawing technique, characters, face shapes and clothing. Create the NEW story below rather than reproducing the reference events. All six cells must remain exactly aligned on the 3×2 grid.
Story: Anya is preparing a screenshot of an export error to ask for help in a public forum; unrelated details should be removed while useful diagnostic context remains.
Panels exact reading order:
TOP LEFT: wide desk scene, Anya looks at a laptop with a generic spreadsheet and export error badge; she's preparing a screenshot with a screenshot selection rectangle. No readable text or numbers.
TOP MIDDLE: close-up of laptop screen, overlapping subtle details: multiple browser tabs, a personal profile avatar, a file title area represented by bars, and a phone-style code notification represented only by circles. A large error pictogram and export controls remain central.
TOP RIGHT: Anya with thoughtful raised eyebrow, Ilya gently pointing toward the incidental profile/notification details at the edge of the screen; not toward the error itself.
BOTTOM LEFT: hypothetical unsafe outcome, Anya worried as the same unredacted screenshot is displayed on three other people's device screens around a generic public forum window; all are ordinary adults, no villain.
BOTTOM MIDDLE: close-up of Anya's hand editing a COPY of the screenshot: crop handles exclude the upper tabs and notification, opaque removal over the profile, while the error symbol and small technical settings remain visible. The image-editing mechanism is schematic and pictorial.
BOTTOM RIGHT: Anya and Ilya calmly review a clean screenshot containing only the needed error and settings; laptop simple, phone put aside, relieved competent faces. Keep illustration readable without any words.
```

### devices

```text
Use case: illustration-story. Asset type: six-panel sprite atlas for an adult digital-safety educational comic on a Russian university website. Create one landscape 1536×1024 image containing EXACTLY SIX equally sized square panels in a strict 3 columns by 2 rows grid. Each panel occupies exactly one third width and one half height. Absolutely no gutters, no borders, no margin, no spanning artwork: clean hard cuts at x=512 and 1024, y=512. Draw each panel separately and fill its square fully. The web app will crop the six cells separately.

Style: sophisticated editorial graphic novel for adult students and colleagues, hand-inked dark navy contours, bright cool daylight, subtle paper texture, thoughtful cinematic composition and expressive believable human anatomy. Navy/cobalt blue and emerald accents, cool ivory/ice-blue background, restrained tiny coral accents for risk. No childish cartoon, no exaggerated superhero or hooded hacker. NO TEXT AT ALL: no letters, numbers, captions, logos, speech bubbles or watermarks, also on screens. Interfaces only schematic colored bars and pictograms.

Recurring protagonist Anya, an adult woman around 28, chin-length dark-brown bob haircut, cream overshirt open over a cobalt-blue top. Her friend Ilya, adult man around 30, short dark hair, thin round glasses and navy blue shirt. Keep same faces, clothing and proportions throughout. Contemporary home/work desk, natural objects, tasteful restrained interiors. Change camera angles and shot sizes. Favor storytelling interactions, not six identical portraits. Do not create a diagram or infographic; these are narrative scenes.
The attached image is a STYLE AND CHARACTER REFERENCE ONLY. Keep the same drawing technique, characters, face shapes and clothing. Create the NEW story below rather than reproducing the reference events. All six cells must remain exactly aligned on the 3×2 grid.
Story: a convenient PDF browser extension requests access across all websites; Anya chooses a tool with permissions appropriate to one task.
Panels exact reading order:
TOP LEFT: Anya at a tidy desk working with a document page on a laptop, several browser tabs visible as simple bars. Ilya nearby holding an ordinary notebook.
TOP MIDDLE: over-shoulder close-up of a polished extension install dialog: puzzle-piece symbol connected to MANY browser-window pictograms, while the task is a SINGLE document page. No letters or numerical labels.
TOP RIGHT: close-up of Anya noticing the broad scope, palm paused above keyboard, brows gently furrowed; Ilya gestures to the one-document task.
BOTTOM LEFT: hypothetical unsafe outcome: a puzzle-piece icon is shown overseeing many separate personal browser tabs (mail envelope, cloud folder, shopping bag, chat bubble symbols), Anya looks concerned; these are symbolic overlaid representations, not a hacker.
BOTTOM MIDDLE: safe choice: Anya closes the extension request and uses the browser's own simple document viewer with one page and a download/print pictogram; isolated task, no all-site connection.
BOTTOM RIGHT: calm resolution, Anya holds a printed single document while Ilya nods, laptop contains the same one-page preview, warm natural interaction in a cool-blue room.
```

### ai

```text
Use case: illustration-story. Asset type: six-panel sprite atlas for an adult digital-safety educational comic on a Russian university website. Create one landscape 1536×1024 image containing EXACTLY SIX equally sized square panels in a strict 3 columns by 2 rows grid. Each panel occupies exactly one third width and one half height. Absolutely no gutters, no borders, no margin, no spanning artwork: clean hard cuts at x=512 and 1024, y=512. Draw each panel separately and fill its square fully. The web app will crop the six cells separately.

Style: sophisticated editorial graphic novel for adult students and colleagues, hand-inked dark navy contours, bright cool daylight, subtle paper texture, thoughtful cinematic composition and expressive believable human anatomy. Navy/cobalt blue and emerald accents, cool ivory/ice-blue background, restrained tiny coral accents for risk. No childish cartoon, no exaggerated superhero or hooded hacker. NO TEXT AT ALL: no letters, numbers, captions, logos, speech bubbles or watermarks, also on screens. Interfaces only schematic colored bars and pictograms.

Recurring protagonist Anya, an adult woman around 28, chin-length dark-brown bob haircut, cream overshirt open over a cobalt-blue top. Her friend Ilya, adult man around 30, short dark hair, thin round glasses and navy blue shirt. Keep same faces, clothing and proportions throughout. Contemporary home/work desk, natural objects, tasteful restrained interiors. Change camera angles and shot sizes. Favor storytelling interactions, not six identical portraits. Do not create a diagram or infographic; these are narrative scenes.
The attached image is a STYLE AND CHARACTER REFERENCE ONLY. Keep the same drawing technique, characters, face shapes and clothing. Create the NEW story below rather than reproducing the reference events. All six cells must remain exactly aligned on the 3×2 grid.
Story: Anya wants AI to help format a participant spreadsheet. Replacing names alone still leaves phone and contact details. She instead builds a synthetic minimal example and checks the answer.
Panels exact reading order:
TOP LEFT: Anya at a desk with a spreadsheet of contact records on the left of the laptop screen and a generic AI chat pane on the right, abstract cell marks only, no actual letters/numbers.
TOP MIDDLE: detailed close-up of a spreadsheet where the profile-avatar/name column is blanked but contact pictograms such as telephone, address-pin and envelope remain in other columns; a paste/upload control in the AI chat is nearby.
TOP RIGHT: Anya pauses, looking from the remaining contact columns to Ilya, who points to the extra columns; thoughtful expressions.
BOTTOM LEFT: hypothetical unsafe outcome: multiple original spreadsheet record cards travel from laptop toward a cloud/chat service window, Anya sees the scope and looks worried; restrained coral highlight.
BOTTOM MIDDLE: safe method: Anya creates a NEW tiny example table with three clearly stylized dummy avatar icons, neutral abstract squares, and no contact symbols; original contact table is closed/off to the side. AI chat receives only the tiny synthetic example.
BOTTOM RIGHT: Anya and Ilya review the resulting layout side by side, one checks the format on a plain paper template while the other points at the laptop; calm, careful checking rather than magical AI perfection.
```

### incident

```text
Use case: illustration-story. Asset type: six-panel sprite atlas for an adult digital-safety educational comic on a Russian university website. Create one landscape 1536×1024 image containing EXACTLY SIX equally sized square panels in a strict 3 columns by 2 rows grid. Each panel occupies exactly one third width and one half height. Absolutely no gutters, no borders, no margin, no spanning artwork: clean hard cuts at x=512 and 1024, y=512. Draw each panel separately and fill its square fully. The web app will crop the six cells separately.

Style: sophisticated editorial graphic novel for adult students and colleagues, hand-inked dark navy contours, bright cool daylight, subtle paper texture, thoughtful cinematic composition and expressive believable human anatomy. Navy/cobalt blue and emerald accents, cool ivory/ice-blue background, restrained tiny coral accents for risk. No childish cartoon, no exaggerated superhero or hooded hacker. NO TEXT AT ALL: no letters, numbers, captions, logos, speech bubbles or watermarks, also on screens. Interfaces only schematic colored bars and pictograms.

Recurring protagonist Anya, an adult woman around 28, chin-length dark-brown bob haircut, cream overshirt open over a cobalt-blue top. Her friend Ilya, adult man around 30, short dark hair, thin round glasses and navy blue shirt. Keep same faces, clothing and proportions throughout. Contemporary home/work desk, natural objects, tasteful restrained interiors. Change camera angles and shot sizes. Favor storytelling interactions, not six identical portraits. Do not create a diagram or infographic; these are narrative scenes.
The attached image is a STYLE AND CHARACTER REFERENCE ONLY. Keep the same drawing technique, characters, face shapes and clothing. Create the NEW story below rather than reproducing the reference events. All six cells must remain exactly aligned on the 3×2 grid.
Story: Anya accidentally shared a contact spreadsheet link in the wrong chat. A recipient already downloaded it. Removing the message cannot recover the copy. Anya restricts further access and reports facts responsibly.
Panels exact reading order:
TOP LEFT: medium scene, Anya at bright desk sends a generic link-card from laptop chat; several chat recipient avatars are visible, one wrong group highlighted. Her action looks ordinary, not villainous.
TOP MIDDLE: close-up of Anya's phone showing another recipient avatar with a downloaded-file pictogram and a spreadsheet thumbnail; no words or numbers, just a clear saved copy symbol.
TOP RIGHT: Anya realizes the mistake, hand resting by her mouth, eyebrows raised, looking between laptop and phone. Ilya approaches calmly, concerned but supportive.
BOTTOM LEFT: hypothetical incomplete action: Anya's own chat has a blank gap where a message was removed, but an unrelated recipient's laptop in the same panel still shows the saved spreadsheet. The recipient is an ordinary person, not criminal. Do NOT show a file being deleted; show that the copy continues to exist.
BOTTOM MIDDLE: correct action: Anya turns off the general share-link control on laptop (generic chain-link icon with a slash, broad group avatar switches to only one owner avatar), while using her phone to contact Ilya. No impossible remote erasure of the recipient's copy.
BOTTOM RIGHT: Anya and Ilya calmly review a paper checklist at the desk and compare it with the sharing settings on laptop; some items remain simple outlined circles to show follow-up still needed, not a giant success shield or guarantee. They are alert and methodical, not celebrating. Respectful and realistic tone.
```

