(function () {
  "use strict";
  const C=window.OlympiadApp;
  if(!C)return;
  C.solutionNote=(t,i,value)=>{
    if (t.origin==="unavailable" || t.layout?.parts?.[i]?.conflictNote) return "";
    const note=t.layout?.parts?.[i]?.solution || t.solution || C.describeSolution?.(t,i,value);
    if(!note?.explanation && !note?.sample)return "";
    const sample=note.sample?'<p class="solution-sample preserve"><b>'+(t.origin==="disputed"?"Возможное прочтение":t.mode==="self"?"Пример ответа для самопроверки":"Ответ")+'</b> '+C.h(note.sample)+'</p>':"";
    return '<div class="solution-note">'+sample+(note.explanation?'<p class="preserve">'+C.h(note.explanation)+'</p>':"")+'</div>';
  };
})();
