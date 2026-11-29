/* A word bank edits the same text answer that the learner can type and review. */
(function () {
  "use strict";
  const C = window.OlympiadApp;
  if (!C || C.school !== "spbu") return;
  const {h} = C;
  const blank = window.SpbuExercises.gapPattern;
  const words = view => view?.wordBank || view?.words || view?.sequence;
  function tokens(view) {
    if(view.sequence) return view.sequence;
    return words(view).map(label => {
      const pair = label.match(/^([A-Z])\s*—\s*(.+)$/u);
      return {label, text:pair ? pair[2] : label, alias:pair?.[1]};
    });
  }
  function readSlots(raw, options, n) {
    if (n === 1) return [raw];
    const separated = raw.split(/[，,、;；\s]+/u);
    if (/、/u.test(raw)) return raw.split("、").map(s=>s.trim());
    if (separated.length > 1) return separated;
    const vocabulary = options.flatMap(o=>[o.text,o.alias].filter(Boolean)).sort((a,b)=>b.length-a.length);
    const result = [];
    let remaining = raw;
    while (remaining) {
      const token = vocabulary.find(w=>remaining.toUpperCase().startsWith(w.toUpperCase()));
      if (!token) { result.push(remaining); break; }
      result.push(token);
      remaining = remaining.slice(token.length);
    }
    return result;
  }
  function shown(raw, options) {
    return options.find(o=>o.alias && o.alias===raw?.toUpperCase())?.text || raw || "";
  }
  function render(t, value, locked) {
    if (!words(t.display)?.length) return;
    const v=t.display, options=tokens(v), stem=v.sequence?"":v.stem, matches=[...stem.matchAll(blank)];
    const slots=readSlots(value,options,matches.length);
    let pos=0;
    const firstEmpty=matches.findIndex((_,i)=>!slots[i]);
    const active=firstEmpty===-1?0:firstEmpty;
    const sentence=matches.map((match,i)=>{
      const before=h(stem.slice(pos,match.index));
      pos=match.index+match[0].length;
      const word=shown(slots[i],options);
      return before+'<button type="button" class="bank-gap" data-do="word-gap" data-bank-gap="'+i+'" aria-pressed="'+(i===active)+'" aria-label="Пропуск '+(i+1)+(word?', '+h(word):'')+'" '+(locked?'disabled':'')+'>'+h(word||String(i+1))+'</button>';
    }).join("")+h(stem.slice(pos));
    const bank=options.map(o=>'<button type="button" class="word-token" data-do="word-pick" data-value="'+h(o.text)+'" '+(locked?'disabled':'')+'>'+h(o.label)+'</button>').join("");
    const title=v.words || v.lines?"Части предложения":v.sequence?"Иероглифы для выбора":"Слова для выбора";
    return '<div class="word-editor" data-active-gap="'+active+'"><div class="spbu-bank" role="group" aria-label="'+title+'"><span>'+title+'</span><div class="word-tokens" lang="zh-Hans">'+bank+'</div></div>'+
      (sentence?'<p class="spbu-sentence preserve" lang="zh-Hans">'+sentence+'</p>':'')+'</div>';
  }
  function sync(input, requested) {
    const block=input.closest("[data-item]"), editor=block?.querySelector(".word-editor");
    if (!editor) return;
    const run=C.runs.get(C.path()[1]), t=run && C.byTask.get(run.ids[run.at])?.t;
    if (!t || !words(t.display)) return;
    const gaps=[...editor.querySelectorAll("[data-bank-gap]")], options=tokens(t.display);
    const slots=readSlots(input.value,options,gaps.length);
    const firstEmpty=gaps.findIndex((_,i)=>!slots[i]);
    const active=requested ?? (firstEmpty<0 ? 0 : firstEmpty);
    editor.dataset.activeGap=String(active);
    gaps.forEach((gap,i)=>{
      const word=shown(slots[i],options);
      gap.textContent=word || String(i+1);
      gap.setAttribute("aria-label","Пропуск "+(i+1)+(word?", "+word:""));
      gap.setAttribute("aria-pressed",String(i===active));
    });
  }
  C.handlers["word-gap"]=(_,el)=>{
    const input=el.closest("[data-item]").querySelector("[data-text-answer]");
    if(input && !input.readOnly)sync(input,Number(el.dataset.bankGap));
  };
  C.handlers["word-pick"]=(word,el)=>{
    const block=el.closest("[data-item]"), input=block.querySelector("[data-text-answer]");
    if (!input || input.readOnly) return;
    const editor=el.closest(".word-editor");
    const run=C.runs.get(C.path()[1]), t=run && C.byTask.get(run.ids[run.at])?.t;
    if (!t || run.finished || run.marks[t.id]) return;
    const gaps=editor.querySelectorAll("[data-bank-gap]"), active=Number(editor.dataset.activeGap);
    let next;
    if (!gaps.length) {
      const at=input.selectionStart ?? input.value.length;
      input.setRangeText(word,at,input.selectionEnd ?? at,"end");
    } else {
      const options=tokens(t.display);
      const parsed=readSlots(input.value,options,gaps.length);
      const slots=Array.from(gaps,(_,i)=>shown(parsed[i],options));
      slots[active]=word;
      input.value=slots.every(Boolean)?slots.join(""):slots.join("、");
      const unfilled=slots.findIndex((s,i)=>i>active && !s);
      const fallback=slots.findIndex(s=>!s);
      next=unfilled>=0?unfilled:fallback>=0?fallback:(active+1)%slots.length;
    }
    input.dispatchEvent(new Event("input",{bubbles:true}));
    if(next!==undefined)sync(input,next);
  };
  Object.assign(C.exerciseView,{wordBank:render,syncInput:sync});
})();
