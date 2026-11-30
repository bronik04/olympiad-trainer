// Interpret the original task separately from the answer key so that both modes
// show identical prompts and exam cards can never reveal the solution.
(function () {
  "use strict";
  const marker = /[（(]\s*[A-DАВС]\s*[)）]/u;
  const headings = {
    "Заполните пропуск":"Что подходит на место пропуска?",
    "Выберите ответ":"Выберите ответ на вопрос",
    "Оцените утверждение по тексту":"Совпадает ли утверждение с записью?",
    "Верно ли утверждение?":"Соответствует ли утверждение тексту?",
    "Исправьте предложение":"Перепишите предложение по-китайски, исправив ошибку",
    "Исправьте ошибку в предложении":"Перепишите предложение по-китайски, исправив ошибку",
    "Объясните значение чэнъюя":"Объясните по-русски, что означает чэнъюй",
    "Письмо другу":"Напишите письмо другу по-китайски",
    "Эссе":"Напишите сочинение по-китайски",
    "Резюме текста":"Кратко перескажите текст по-китайски",
    "Изложение":"Напишите изложение по-китайски",
    "Ситуативный диалог":"Напишите диалог по ситуации",
    "Описание картинки":"Опишите картинку по-китайски",
    "Перевод на русский":"Переведите текст на русский язык",
    "Перевод на русский язык":"Переведите текст на русский язык",
    "Дополните диалог":"Допишите реплику B по-китайски",
    "Составьте предложение с указанной конструкцией":"Составьте предложение с данным словом и конструкцией",
    "Запишите имя в транскрипции Палладия":"Запишите имя русскими буквами по системе Палладия",
    "Определите количество черт":"Сколько черт в иероглифе?",
    "Выберите подходящий синоним":"Впишите подходящее слово из пары",
    "Выберите группу иероглифов с указанным ключом":"В какой группе у всех иероглифов этот ключ?",
    "Выберите значение чэнъюя":"Что означает этот чэнъюй?",
    "Соедините части идиомы":"Выберите продолжение идиомы"
  };
  const gapPattern = /_{1,}|＿+|[（(][ \t　]*[)）]/gu;
  const targetTitle = /иероглифы с (?:указанным|заданным) ключом|иероглифы с графемой/u;

  function readingTarget(prompt) {
    const match = prompt.match(/^([\s\S]*[。！？!?])\s*([\p{Script=Han}]+)\s*(?:читается как[.:?]?)?\s*$/iu);
    if (!match || !match[1].includes(match[2])) return null;
    return {sentence:match[1], word:match[2]};
  }
  function describe(row) {
    const title = row.title, choices = !!row.options?.length, self = row.origin === "self";
    const view = {heading:headings[title] || title, stem:row.prompt === title ? "" : row.prompt,
      material:row.context || "", materialTitle:"Текст для чтения", hint:"", label:"Ваш ответ"};
    if (row.audio && row.transcript) view.audioNote="Синтез речи по официальной расшифровке СПбГУ.";
    const context = view.material;
    if (row.origin === "disputed" || row.origin === "unavailable") {
      view.heading = row.origin === "disputed" ? "В этом пункте расходятся данные бланка" : "Для этого пункта нет аудиозаписи";
      view.hint = "Пункт можно прочитать и перейти дальше. Он исключён из оценки.";
      return view;
    }
    if (row.errorFragments) {
      view.heading = "Выберите фрагмент с ошибкой";
      view.errorSegments = row.prompt.split(marker).map(s => s.trim());
      view.hint = "Нажмите на фрагмент в предложении. С клавиатуры — A–D или 1–4.";
      view.stem = "";
      return view;
    }
    if (row.insertWord) { view.heading = "Куда вставить "+row.insertWord+"?"; return view; }

    if (view.material && /^(Чтение|Аудирование)$/u.test(row.topic) && row.origin !== "disputed") {
      view.questionFirst = true;
    }
    if (choices && view.heading.startsWith("Вставьте ")) view.heading = view.heading.replace(/^Вставьте /u,"Выберите ");
    if (row.audio) {
      if (title === "Выберите ответ по тексту") view.heading = "Прослушайте запись и выберите ответ";
      else view.hint = "Прослушайте запись. Выберите, верно ли утверждение или об этом не сказано.";
    }
    if (title === "Выберите чтение слова" || title === "Выберите произношение") {
      const focus = readingTarget(row.prompt);
      if (focus) {
        view.heading = "Как читается «"+focus.word+"» в этом предложении?";
        view.stem = focus.sentence; view.focus = focus.word;
      }
    }
    if (title === "Укажите тон иероглифа") {
      view.heading = row.prompt; view.stem = context; view.material = "";
      view.focus = row.prompt.match(/читается (\p{Script=Han})/u)?.[1];
    }
    if (row.pieces?.length) {
      view.heading = "Какой иероглиф можно собрать из этих графем?";
      view.stem = ""; view.hint = /изменения|модификаци/i.test(row.prompt) ? "При соединении форма графем может измениться." : "";
      view.label = "Иероглиф";
    } else if (row.image && /древн|^Узнайте иероглиф$/iu.test(title)) {
      view.heading = "Запишите современный иероглиф по древнему начертанию"; view.stem = "";
      view.imageTitle = "Древнее начертание"; view.label = "Современный иероглиф";
    } else if (row.image && /провинцию|регион/u.test(title)) {
      view.heading = "Назовите выделенный регион Китая и его административный центр";
      view.hint = "Запишите по-русски сначала регион, затем его центр. Между ними можно поставить запятую или тире."; view.stem = "";
      view.label = "Регион, административный центр"; view.imageTitle = "Карта Китая";
    } else if (title === "Определите количество черт") {
      if (row.image && /черт/u.test(view.stem)) view.stem = "";
      view.imageTitle = "Иероглиф"; view.label = "Количество черт"; view.numeric = true;
    } else if (targetTitle.test(title)) {
      const radical = row.prompt.match(/(?:ключом|ключ|графема|графемой)\s+(\p{Script=Han})/iu)?.[1];
      const letters = !row.image && !!context;
      if (radical) {
        view.heading = "В каких иероглифах есть "+(/графем/iu.test(title)?"графема":"ключ")+" "+radical+"?";
        view.stem = "";
      }
      view.hint = letters ? "Введите буквы всех подходящих знаков слева направо, без пробелов." : "Введите номера всех подходящих знаков слева направо, без пробелов.";
      if (letters) {
        view.sequence = [...context.matchAll(/([a-z])\s+(\p{Script=Han})/gu)].map(m=>({label:m[1]+" · "+m[2],text:m[1]}));
        if (view.sequence.length) {
          view.material = "";
          view.hint = "Нажмите на подходящие иероглифы слева направо. Буквы также можно ввести с клавиатуры.";
        }
      }
      view.label = letters ? "Буквы знаков" : "Номера знаков"; view.numeric = !letters;
      view.imageTitle = view.materialTitle = "Иероглифы для выбора";
    } else if (/^Запишите.*пиньинь/u.test(title)) {
      view.heading = "Запишите слово на пиньине с тонами";
      view.hint = "Тоны можно обозначить надстрочными знаками или цифрами после слогов.";
      view.material = ""; view.label = "Пиньинь с тонами";
    } else if (title.includes("Палладия")) view.label = "Имя по-русски";
    else if (/число.*цифрами/u.test(title)) {view.label = "Число цифрами"; view.numeric = true;}
    else if (/число (по-китайски|иероглифами)/u.test(title)) view.label = "Число иероглифами";
    else if (title === "Запишите порядок частей предложения") {
      view.hint = "Нажимайте на части в порядке, в котором они образуют предложение. Буквы также можно ввести с клавиатуры.";
      view.sequence = row.prompt.split("\n").map(s=>({label:s.trim(),text:s.trim().slice(0,1)}));
      view.label = "Порядок букв A, B, C"; view.material = ""; view.lines = true;
    } else if (title === "Составьте предложение из частей") {
      view.label = "Предложение по-китайски";
      view.hint = "Нажимайте на слова по порядку или введите предложение с клавиатуры.";
      view.words = row.sentenceFragments || row.prompt.replace(/[。.]$/u,"").split(/[\s,，、]+/u).filter(Boolean); view.stem = "";
    } else if (title === "Составьте предложение с указанной конструкцией") {
      const pair = row.prompt.match(/^(.+?)\s*[（(](.+?)[）)]\s*$/u);
      if (pair) { view.word = pair[1].trim(); view.construction = pair[2]; view.stem = ""; }
    } else if (/Пропуск (\d+)|пропуска\s*[(（]?(\d+)/iu.test(row.prompt) && context) {
      view.gap = Number(row.prompt.match(/пропуск[а]?\s*[(（]?(\d+)/iu)[1]);
      view.gapNumbers = row.gapNumbers;
      const object = title.includes("идиому") ? "идиому" : title.includes("морфему") ? "морфему" : title.includes("направления") ? "дополнение направления" : "слово";
      view.heading = "Выберите "+object+" для пропуска "+view.gap;
      view.materialTitle = "Текст с пропусками"; view.stem = "";
    } else if (/^(?:A —|Варианты:|Банк слов из оригинала:)/u.test(context) || title==="Выберите подходящий синоним") {
      view.wordBank = context.replace(/^(Варианты:|Банк слов из оригинала:)\s*/u,"").split(/[.。](?:\s|$)/u)[0].split(/[,，/]/u).map(s=>s.trim()).filter(Boolean);
      view.material = "";
      if (context.startsWith("A —")) view.hint = "Запишите частицы по порядку. Можно ввести иероглифы или латинские буквы из списка.";
    } else if (/^В(?:пишите|ведите) /u.test(context) || /^Напишите \d/u.test(context)) {
      view.hint = context; view.material = "";
    }
    if (title === "Выберите слово из пары" && !choices) {
      const [sentence,instruction] = row.prompt.split("\n");
      view.heading = "Впишите слова из пары в пропуски"; view.stem = sentence;
      view.wordBank = instruction?.match(/из пары (.+?)\.?$/u)?.[1].split(/\s*\/\s*/u);
      view.hint = "Введите слова по порядку пропусков.";
    }
    if (!choices && /^(Вставьте|Заполните пропуски|Впишите|Выберите 功夫)/u.test(view.heading)) {
      view.heading = view.heading.replace(/^(?:Вставьте|Выберите) /u,"Впишите ");
      view.label = "Ответ по-китайски";
      if (!view.hint && [...view.stem.matchAll(gapPattern)].length>1) view.hint = "Введите пропущенные части по порядку.";
    }
    if (title === "Дополните чэнъюй") view.label = context.includes("целиком") ? "Чэнъюй целиком" : "Пропущенный иероглиф";
    if (title === "Узнайте русское стихотворение") {view.heading = row.prompt; view.stem = ""; view.materialTitle = "Отрывок в переводе на китайский";}
    if (!choices && title==="Ответьте на вопрос о Китае" && /_{2,}.+_{2,}/u.test(view.stem)) {
      view.hint = "Введите ответы в порядке пропусков."; view.label = "Ответы по порядку";
    }
    if (self && title === "Продолжите историю") {
      const starter = row.prompt.match(/объёмом ([\d–-]+ иероглифов), которая начинается так (.+?)[:：]?$/u);
      if (starter) {
        view.hint = "Напишите по-китайски "+starter[1].replace("-","–")+".";
        view.quoteLabel = "Начало истории"; view.quote = starter[2]; view.stem = "";
      }
    }
    if (self && title === "Эссе") {
      const essay = row.prompt.match(/на тему:\s*(.+?)\s*[(（]([\d–-]+ иероглифов)[)）]\s*$/u);
      if (essay) {
        view.hint = "Объём — "+essay[2].replace("-","–")+".";
        view.quoteLabel = "Тема сочинения"; view.quote = essay[1]; view.stem = "";
      }
    }
    if (self && title === "Ситуативный диалог") {
      const parts = row.prompt.match(/^(.+?) Составьте их диалог \(не менее (\d+) реплик\)\. Обязательно используйте следующие конструкции:\s*(.+)$/u);
      if (parts) {
        view.brief = parts[1]; view.hint = "Напишите не менее "+parts[2]+" реплик по-китайски.";
        view.requirement = "Используйте "+parts[3]; view.stem = "";
      }
    }
    if (self && !view.brief && /^\p{Script=Cyrillic}/u.test(view.stem)) {view.brief = view.stem; view.stem = "";}
    if (view.stem && /^Переведите .*текст/iu.test(view.stem) && view.material) view.stem = "";
    if (view.brief && /^Переведите (?:следующий )?текст(?: на русский язык)?[. ]*$|^Переведите текст на русский язык[. ]*$/iu.test(view.brief)) view.brief = "";
    if (view.gap) view.questionFirst = false;
    if (view.wordBank && context.startsWith("A —")) view.label = "Частицы или буквы по порядку";
    if (!choices && !view.wordBank) {
      const named = title.match(/^(?:Вставьте|Выберите) ([\p{Script=Han}]+(?:, [\p{Script=Han}]+)* или [\p{Script=Han}]+)$/u);
      if (named) view.wordBank = named[1].split(/, | или /u);
    }
    if (!choices && view.wordBank?.length) {
      view.heading = view.heading.replace(/^Впишите /u,"Выберите ");
      const multiple = [...view.stem.matchAll(gapPattern)].length>1;
      view.hint = multiple ? "Выбирайте слова по порядку. Чтобы заменить слово, нажмите на пропуск. Ответ можно ввести и с клавиатуры." : "Выберите слово или введите его с клавиатуры.";
    }
    if (view.material && !view.gap && !/текст|чтен|аудиров/i.test(title+" "+row.topic) && !view.imageTitle && !view.materialTitle.includes("Отрывок")) view.materialTitle = "Материал задания";
    return view;
  }
  window.SpbuExercises = {describe, gapPattern};
})();
