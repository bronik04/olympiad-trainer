(function(){
  "use strict";
  const C=window.OlympiadApp;
  if(!C)return;
  const {button,byTask,byPaper,handlers,pages,runs,runHref}=C;

  // Only stable bank identifiers and optional part numbers travel in a shared URL.
  function encode(round) {
    if(round.mode==="exam" && byPaper.has(round.paperId))return "paper:"+round.paperId;
    return round.ids.map(id=>{
      const scope=round.partScope?.[id];
      return scope?.length?id+"!"+scope.join("."):id;
    }).join("~");
  }
  function decode(token) {
    if(!token)return null;
    if(token.startsWith("paper:")){
      const paper=byPaper.get(token.slice(6));
      return paper?{mode:"exam",title:C.title(paper),ids:paper.tasks.map(t=>t.id),paperId:paper.id}:null;
    }
    const ids=[], seen=new Set(), partScope={};
    for(const key of token.split("~")) {
      const [id,parts,...extra]=key.split("!");
      const task=byTask.get(id)?.t;
      if(!task || seen.has(id) || extra.length)return null;
      ids.push(id);seen.add(id);
      if(parts!==undefined){
        if(!/^\d+(?:\.\d+)*$/.test(parts))return null;
        const list=parts.split(".").map(Number), valid=C.R.partIndices(task,{});
        if(list.some(i=>!valid.includes(i)) || new Set(list).size!==list.length)return null;
        partScope[id]=list;
      }
    }
    const topics=[...new Set(ids.map(id=>C.cat(byTask.get(id).t)))];
    return {mode:"practice",title:topics.length<=3?topics.join(" · "):"Тренировка от преподавателя",ids,partScope};
  }
  C.shareControls=()=>'<div class="assignment-share">'+button("share-assignment","Скопировать ссылку для ученика","plain")+
    '<div hidden data-share-panel><label>Ссылка для ученика<input type="url" readonly data-assignment-url></label><small role="status"></small></div></div>';
  handlers["share-assignment"]=async(_,el)=>{
    const [route,id]=C.path(), round=route==="run"?runs.get(id):C.preparedRound();
    if(!round)return;
    const token=encode(round);
    const link=new URL(location.href);
    // A lesson opened from the offline archive can still be shared with a pupil.
    if(link.protocol==="file:"){
      const entry=C.school===C.homeSchool?"":C.olympiad.entry;
      link.href=new URL(entry,"https://bronik04.github.io/olympiad-trainer/").href;
    }
    link.hash="/assignment/"+encodeURIComponent(token);
    const panel=el.parentElement.querySelector("[data-share-panel]"), input=panel.querySelector("input");
    input.value=link.href;panel.hidden=false;
    const status=panel.querySelector("[role=status]");
    try{
      await navigator.clipboard.writeText(link.href);
      status.textContent="Ссылка скопирована.";
    }catch{
      input.focus();input.select();
      status.textContent="Скопируйте выделенную ссылку.";
    }
  };
  pages.assignment=token=>{
    const round=decode(token);
    if(!round)return '<section class="empty"><h1>Задание по ссылке недоступно</h1><p>Попросите преподавателя прислать ссылку ещё раз.</p><a href="#/practice">Выбрать тренировку</a></section>';
    // Older attempts carry the same assignment token for sender and recipient.
    // Their direct run links still work, but they cannot identify the pupil.
    const previous=[...runs.values()].filter(r=>r.fromStudentLink && r.assignment===token).sort((a,b)=>b.started-a.started || b.id.localeCompare(a.id))[0];
    if(previous)location.replace(runHref(previous.id));
    else C.start(round.mode,round.title,round.ids,round.paperId,round.partScope,token,true);
    return '<p role="status">Открываем задание…</p>';
  };
})();
