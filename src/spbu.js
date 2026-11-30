(function () {
  "use strict";
  const C = window.OlympiadApp;
  if (!C || C.school !== "spbu") return;
  const {h, R, linkFile, gradeName} = C;
  const archiveURL = "https://sch-olymp.spbu.ru/";
  C.pages.sources = () => {
    const files = Object.keys(C.files).filter(name => !name.startsWith("assets/"));
    return `<section class="page-title"><h1>Источники и материалы</h1><p>Бланки, решения и критерии Олимпиады школьников СПбГУ по китайскому языку.</p></section>
      <div class="sources-intro"><div><h2>Материалы организатора</h2><p><a href="${archiveURL}" target="_blank" rel="noopener">Олимпиада школьников СПбГУ ↗</a> · <a href="https://docs.spbu.ru/s/egmbKzWYPcAdGcc" target="_blank" rel="noopener">Архив 2025/26 ↗</a></p></div></div>
      <p class="source-credit">Учебные записи финала 2025/26 синтезированы по опубликованным СПбГУ расшифровкам. Голос — <a href="https://huggingface.co/myshell-ai/MeloTTS-Chinese" target="_blank" rel="noopener">MeloTTS Chinese</a>.</p>
      ${files.length ? C.years.map(year => '<details class="season"><summary><strong>'+h(R.year(year))+'</strong></summary><ul class="source-list">'+
        files.filter(rel => rel.startsWith(year+"/")).sort().map(rel => "<li>"+linkFile(rel, rel.split("/").slice(1).join(" · "))+"</li>").join("")+"</ul></details>").join("") : ""}`;
  };
  // Substitute only the blank glyphs. The surrounding punctuation and the
  // complete Chinese sentence stay intact across desktop and mobile layouts.
  function gaps(text, view) {
    const numbered = view.gap && /[（(]\s*\d+\s*[）)]/u.test(text);
    const pattern = numbered ? /[（(]\s*(\d+)\s*[）)](?:[ \t]*[_＿]+)?/gu : window.SpbuExercises.gapPattern;
    let from = 0, result = "", index = 0;
    for (const match of text.matchAll(pattern)) {
      const n = numbered ? Number(match[1]) : view.gapNumbers?.[index] ?? index+1;
      const current = n === view.gap;
      result += h(text.slice(from,match.index))+'<span class="spbu-gap'+(current?' current':'')+'"><span class="visually-hidden">'+(current?'Текущий пропуск ':'Пропуск ')+n+'</span><span aria-hidden="true">'+(view.gap?n:'')+'</span></span>';
      from = match.index + match[0].length; index++;
    }
    return result+h(text.slice(from));
  }
  function stem(t, fallback) {
    const v = t.display;
    if (!v) return;
    if (v.words) return '<ul class="spbu-words" aria-label="Части предложения">'+v.words.map(s=>'<li lang="zh-Hans">'+h(s)+'</li>').join("")+'</ul>';
    if (v.word) return '<dl class="spbu-ingredients"><div><dt>Слово</dt><dd lang="zh-Hans">'+h(v.word)+'</dd></div><div><dt>Конструкция</dt><dd lang="zh-Hans">'+h(v.construction)+'</dd></div></dl>';
    if (v.lines) return '<ol class="spbu-lines" aria-label="Части предложения">'+v.stem.split("\n").map(line=>'<li><b>'+h(line.slice(0,1))+'</b><span lang="zh-Hans">'+h(line.slice(1).trim())+'</span></li>').join("")+'</ol>';
    if (!v.stem || v.questionFirst) return "";
    if (v.focus) return '<p class="spbu-sentence" lang="zh-Hans">'+v.stem.split(v.focus).map(h).join('<mark>'+h(v.focus)+'</mark>')+'</p>';
    if (v.stem.search(window.SpbuExercises.gapPattern) >= 0) return '<div class="spbu-sentence preserve">'+gaps(v.stem,v)+'</div>';
    return fallback(v.stem);
  }
  function fragments(t, i, value, locked, solutions, active) {
    if (!t.display?.errorSegments) return;
    const part = t.layout.parts[i], segments = t.display.errorSegments;
    const sentence = part.fragments.map((word,j)=>{
      const key = String(j+1), letter = String.fromCharCode(65+j);
      const chosen = value === key;
      const style = solutions.includes(key) ? " right" : chosen ? solutions.length ? " mistaken" : " chosen" : "";
      const shortcut = locked ? " disabled" : ' data-shortcut="'+key+'" data-letter-shortcut="'+letter+'"'+(active?' aria-keyshortcuts="'+key+' '+letter+'"':"");
      return h(segments[j].slice(0,-word.length))+'<button type="button" class="answer-option spbu-fragment'+style+'" data-do="choose" data-part="'+i+'" data-value="'+key+'" aria-label="Фрагмент '+letter+' · '+h(word)+'" aria-pressed="'+chosen+'"'+shortcut+'><span class="spbu-letter" lang="en">'+letter+'</span><span lang="zh-Hans">'+h(word)+'</span></button>';
    }).join("")+h(segments.at(-1));
    return '<div class="choices spbu-sentence spbu-fragments" lang="zh-Hans" role="group" aria-label="Фрагменты предложения">'+sentence+'</div>';
  }
  function sourceLink(t, run, ids = [t.id]) {
    const hasKeys = t.sourceIncludesAnswers || t.source === t.keySource || /ответ|ключ|решени/iu.test(t.source);
    const checked = run.mode === "practice" && ids.length > 0 && ids.every(id => run.marks[id]);
    if (hasKeys && !run.finished && !checked) return "";
    return linkFile(t.source, hasKeys ? "Бланк с ответами ↗" : "Открыть бланк ↗", t.page) ||
      '<a href="#/sources">Источники СПбГУ</a>';
  }
  function question({t, p, run, review, route, mode, source, navigation, interactive, finish}) {
    if (!t.display) return;
    const insertion = t.layout.parts[0]?.insertion;
    const heading = insertion ? 'Куда вставить <span lang="zh-Hans">'+h(insertion.word)+'</span>?' : h(t.layout.instruction);
    const stage = p.stage === "Заключительный" ? "Финал" : "Отбор";
    const item = t.origin === "trainer" ? '<p class="answer-origin">Ответ составлен для тренажёра</p>' : "";
    const pieces = t.pieces?.length ? '<div class="spbu-pieces" lang="zh-Hans" aria-label="Графемы из бланка">'+t.pieces.map(c=>"<span>"+h(c)+"</span>").join("")+"</div>" : "";
    const selfHint = t.origin === "self" && !review && !run.marks[t.id]
      ? '<p class="spbu-self-hint">'+(run.mode === "exam" ? "После сдачи варианта вы сможете сверить свой ответ с критериями." : "После ответа сверьте свою работу с критериями и поставьте себе оценку.")+'</p>' : "";
    const reveal = run.finished || (run.mode === "practice" && run.marks[t.id]);
    const answerSource = reveal && t.keySource && t.keySource !== t.source && linkFile(t.keySource, "Официальное решение ↗", t.keyPage);
    const rubric = p.gradingSource && linkFile(p.gradingSource, "Критерии организатора ↗");
    const info = `<aside class="spbu-info"><small>${h(p.stage)} этап</small><h2>${stage} ${h(R.year(p.year))}</h2>
      <dl><div><dt>Участники</dt><dd>${h(gradeName(p.grade))}</dd></div><div><dt>Комплект</dt><dd>${h(p.variant)}</dd></div><div><dt>Тема</dt><dd>${h(t.topic)}</dd></div></dl>
      ${sourceLink(t, run)}${answerSource || ""}${rubric || ""}</aside>`;
    return `<section class="spbu-work"><a class="back" href="${route}">← ${review?"К результатам":run.mode==="exam"?"К вариантам":"К темам"}</a>
      <header class="spbu-head"><h1>Олимпиада школьников СПбГУ</h1><span>Китайский язык</span></header>
      <div class="spbu-grid">${info}<div><div class="spbu-session lesson-top"><span>${h(mode)} · ${h(R.year(p.year))}</span>${navigation}</div>
      <article class="exercise spbu-card" aria-labelledby="exercise-title" ${review?"":'tabindex="-1"'}>
      <header><p class="spbu-number">Задание ${h(t.number)}</p><h2 id="exercise-title">${heading}</h2>${t.display.hint ? '<p class="spbu-instruction">'+h(t.display.hint)+'</p>' : ""}</header>
      ${t.display.brief ? '<div class="spbu-brief preserve">'+h(t.display.brief)+'</div>' : ""}
      ${t.display.questionFirst && t.display.stem ? '<p class="spbu-question" lang="zh-Hans">'+h(t.display.stem)+'</p>' : ""}
      ${t.display.quote ? '<div class="spbu-quotation"><span>'+h(t.display.quoteLabel)+'</span><p lang="zh-Hans">'+h(t.display.quote)+'</p></div>' : ""}
      ${t.display.requirement ? '<p class="spbu-required">'+h(t.display.requirement)+'</p>' : ""}
      ${source ? '<div class="lesson-material">'+source+'</div>' : ""}${pieces}${item}
      ${selfHint}<div class="interactive">${interactive}</div></article>${finish ? '<div class="lesson-foot">'+finish+'</div>' : ""}</div></div></section>`;
  }
  C.exerciseView={gaps,stem,fragments,question,sourceLink};
})();
