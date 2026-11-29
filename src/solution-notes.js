(function () {
  "use strict";
  const C=window.EloApp;
  if(!C)return;
  C.solutionNote=(t,i,value)=>{
    if (t.origin==="unavailable" || t.layout?.parts?.[i]?.conflictNote) return "";
    let note;
    if(t.correctionExplanation) {
      note={explanation:t.correctionExplanation};
    } else if(C.school==="spbu") {
      note=t.mode==="self"?window.SpbuAuthored?.[t.id]:window.SpbuCulture?.describe(t,i,value) || window.SpbuExplanations?.describe(t,i,value);
    } else {
      note=window.EloNumbersStrokes?.describe(t,i,value) || window.EloVocabulary?.describe(t,i,value) || window.EloPhonetics?.describe(t,i,value) || window.EloListening?.describe(t,i,value) || window.EloReading?.describe(t,i,value) || window.EloExplanations?.describe(t,i,value);
    }
    if(!note?.explanation && !note?.sample)return "";
    const sample=note.sample?'<p class="solution-sample preserve"><b>'+(t.origin==="disputed"?"Возможное прочтение":t.mode==="self"?"Пример ответа для самопроверки":"Ответ")+'</b> '+C.h(note.sample)+'</p>':"";
    return '<div class="solution-note">'+sample+(note.explanation?'<p class="preserve">'+C.h(note.explanation)+'</p>':"")+'</div>';
  };
})();
