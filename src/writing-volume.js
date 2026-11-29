(function () {
  "use strict";
  const C = window.EloApp;
  if (!C) return;

  // The two 2020/21 finals state the target in criterion B of the answer key.
  // Their prompts only give the zero-score and truncation thresholds.
  const rubricTargets = new Set([
    "elo-2020-final-10-11-1-writing-writing",
    "elo-2020-final-10-11-2-writing-writing"
  ]);

  function bounds(text) {
    const pair = text.match(/(?:не менее|от) (\d+) (?:и не более|до) (\d+) иероглиф/iu);
    if (pair) return {min:Number(pair[1]),max:Number(pair[2])};
    const inverted = text.match(/количество иероглифов должно быть не меньше (\d+)/iu);
    if (inverted) return {min:Number(inverted[1]),max:null};
    const match = text.match(/(?:(не менее|не меньше|не более|не больше|до|от|примерно|ровно) )?(\d+|семи)(?:\s*[–—-]\s*(\d+))? иероглиф(?:ов|а)?(?![а-яё])/iu);
    if (!match) return null;
    const [,qualifier,first,last] = match;
    const n = first === "семи" ? 7 : Number(first);
    if (last) return {min:n,max:Number(last),approximate:qualifier === "примерно",upperRange:qualifier === "не более"};
    if (["до","не более","не больше"].includes(qualifier)) return {min:null,max:n};
    if (["от","не менее","не меньше"].includes(qualifier)) return {min:n,max:null};
    return {min:n,max:n,approximate:qualifier === "примерно"};
  }

  function ruleFor(t,part) {
    if (t.mode !== "self") return null;
    const layout = t.layout || {};
    // SPbU puts some instructions in the hint. Do not scan passages, examples
    // or general grading criteria for numbers that might belong to other tasks.
    const words = t.display ? [t.prompt,t.display.hint] : [layout.lengthHint,layout.instruction || t.prompt];
    const instruction = words.filter(Boolean).join(" ").replace(/\s+/gu," ");
    const rule = rubricTargets.has(t.id) ? {min:250,max:300} : bounds(instruction);
    if (!rule) return null;
    const multiple = layout.parts?.length > 1;
    if (multiple && !/кажд[а-яё]*/iu.test(instruction)) return null;
    return {...rule,combined:!!(multiple && part === null),
      punctuation:/знаки\s+препинания\s+считаются\s+иероглифами/iu.test(layout.requirements || t.prompt)};
  }

  function measure(rule,value) {
    const characters = rule.punctuation ? /[\p{Script=Han}\p{Punctuation}]/gu : /\p{Script=Han}/gu;
    const count = (value.match(characters) || []).length;
    const forms = rule.punctuation ? ["знак","знака","знаков"] : ["иероглиф","иероглифа","иероглифов"];
    let warning = "";
    if (!rule.combined && value.trim()) {
      if (!rule.upperRange && rule.min !== null && count < rule.min) {
        const remaining = C.R.numeral(rule.min-count,forms);
        warning = (rule.approximate ? "До ориентира ещё " : "До минимума ещё ")+remaining+".";
      } else if (rule.max !== null && count > rule.max) {
        const excess = C.R.numeral(count-rule.max,forms);
        warning = (rule.approximate ? "Сверх ориентира — " : "Сверх максимума — ")+excess+".";
      }
    }
    const total = C.R.numeral(count,forms);
    return {count,warning,total};
  }

  function target(rule) {
    let limit;
    if (rule.min === null) limit = "до "+rule.max;
    else if (rule.max === null) limit = "от "+rule.min;
    else if (rule.min === rule.max) limit = (rule.approximate ? "около " : "ровно ")+rule.min;
    else limit = rule.min+"–"+rule.max;
    if (rule.combined) return "В каждом пункте — "+limit;
    if (rule.upperRange) return "По условию — не более "+limit;
    if (rule.approximate) return "Ориентир — "+limit;
    return "По условию — "+limit;
  }

  function render(id,rule,value) {
    const {total,warning} = measure(rule,value);
    return '<div class="writing-volume" id="'+C.h(id)+'" data-writing-volume>'+
      '<div class="writing-volume-line"><strong data-writing-total>'+total+(rule.combined?" всего":"")+'</strong><span>'+target(rule)+'</span></div>'+
      (rule.punctuation?'<p>Каждый знак препинания считается отдельной клеткой.</p>':'')+
      '<p class="writing-volume-warning" aria-live="polite" data-writing-warning>'+warning+'</p></div>';
  }

  function update(field,t) {
    const counter = field.closest("label")?.nextElementSibling;
    if (!counter?.hasAttribute("data-writing-volume")) return;
    const part = field.dataset.response === "text" ? null : Number(field.dataset.response);
    const rule = ruleFor(t,part);
    if (!rule) return;
    const {total,warning} = measure(rule,field.value);
    counter.querySelector("[data-writing-total]").textContent = total+(rule.combined?" всего":"");
    const status = counter.querySelector("[data-writing-warning]");
    if (status.textContent !== warning) status.textContent = warning;
  }

  C.writingVolume = {ruleFor,measure,render,update};
})();
