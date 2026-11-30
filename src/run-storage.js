(function () {
  "use strict";
  const C = window.OlympiadShell;
  const prefix = C.school+"-trainer:";
  const runKey = prefix+"run:v1:";
  const editKey = prefix+"edit:v1:";
  const cursorKey = prefix+"cursor:v1:";
  const baseline = new Map();
  const editsByRun = new Map();
  const cursors = new Map();

  // A single setItem commits one answer part, mark or practice step. Two tabs
  // editing different parts never replace each other's copy of the whole attempt.
  function fields(run) {
    const result = new Map();
    const put = (path, value) => result.set(JSON.stringify(path), JSON.stringify(value));
    put(["ids"],run.ids);
    for (const [id,answer] of Object.entries(run.answers)) {
      if (Array.isArray(answer)) answer.forEach((value,i) => {if(value!=null)put(["answers",id,i],value);});
      else put(["answers",id],answer);
    }
    for (const [id,mark] of Object.entries(run.marks)) put(["marks",id],mark);
    for (const [id,step] of Object.entries(run.steps || {})) {
      for (const [group,values] of Object.entries(step)) {
        if (group==="at") continue;
        for (const [i,value] of Object.entries(values)) put(["steps",id,group,i],value);
      }
    }
    return result;
  }

  function position(run) {
    const parts={};
    for (const [id,step] of Object.entries(run.steps || {})) parts[id]=step.at;
    return {task:run.ids[run.at],parts};
  }
  function applyPosition(run,cursor) {
    const at=run.ids.indexOf(cursor?.task);
    if (at<0) return;
    run.at=at;
    for (const [id,i] of Object.entries(cursor.parts || {})) {
      if (!run.ids.includes(id) || !Number.isInteger(i) || i<0) continue;
      const step=((run.steps ||= {})[id] ||= {checked:{}});
      step.at=i;
    }
  }
  function localPosition(id) {
    try {return JSON.parse(sessionStorage.getItem(cursorKey+id));} catch {return null;}
  }
  function remember(run) {
    try {sessionStorage.setItem(cursorKey+run.id,JSON.stringify(position(run)));} catch {}
  }
  const editPrefix = (id,finished) => editKey+encodeURIComponent(id)+(finished?"/review/":"/draft/");
  function applyField(run,path,raw) {
    const [section,id,group,i]=path;
    // Only paths produced by fields() belong to the persisted format.
    if (section==="ids" && path.length===1) {if(raw!==null)run.ids=JSON.parse(raw);return;}
    if (!run.ids.includes(id)) return;
    let target, prop;
    if (section==="steps" && ["drafts","checked","lastCheck"].includes(group) && /^\d+$/.test(i)) {
      const step=((run.steps ||= {})[id] ||= {at:0,checked:{}});
      target=step[group] ||= {}; prop=i;
    } else if (section==="answers" && path.length===3 && Number.isInteger(group) && group>=0) {
      if (!Array.isArray(run.answers[id])) run.answers[id]=[];
      target=run.answers[id]; prop=group;
    } else if ((section==="answers" || section==="marks") && path.length===2) {
      target=run[section]; prop=id;
    } else return;
    if (raw===null) delete target[prop]; else target[prop]=JSON.parse(raw);
  }
  function cacheEdit(key) {
    let id;
    try {id=decodeURIComponent(key.slice(editKey.length).split("/")[0]);} catch {return;}
    if(!editsByRun.has(id))editsByRun.set(id,new Map());
    const edits=editsByRun.get(id), raw=localStorage.getItem(key);
    if(raw===null)edits.delete(key); else edits.set(key,raw);
    return id;
  }
  function loadIds() {
    const ids=[];
    for(const key of Object.keys(localStorage)){
      if(key.startsWith(runKey))ids.push(key.slice(runKey.length));
      else if(key.startsWith(editKey))cacheEdit(key);
    }
    return ids;
  }
  function read(id, cursor, catchUp=false) {
    const run=JSON.parse(localStorage.getItem(runKey+id));
    if(!run || !Array.isArray(run.ids) || !run.answers || !run.marks)return run;
    const edits=editPrefix(id,run.finished);
    const savedCursor=localStorage.getItem(cursorKey+id);
    if(catchUp){
      // Another renderer may have written new parts before its storage events arrive.
      for(const key of Object.keys(localStorage))if(key.startsWith(edits))cacheEdit(key);
    }
    const records=editsByRun.get(id) || new Map();
    // Apply a legacy package's expanded list of tasks before loading their answers.
    const idsKey=edits+'["ids"]';
    const ids=records.get(idsKey);
    if(ids)applyField(run,["ids"],ids);
    for(const [key,raw] of records){
      if(!key.startsWith(edits) || key===idsKey)continue;
      applyField(run,JSON.parse(key.slice(edits.length)),raw==="null"?null:raw);
    }
    cursors.set(id,savedCursor);
    const resume=JSON.parse(savedCursor);
    run.updated=Math.max(run.updated || 0,resume?.updated || 0);
    applyPosition(run,cursor || localPosition(id) || resume);
    return run;
  }
  function track(run) {baseline.set(run.id,{fields:fields(run),finished:!!run.finished});}
  function write(run) {
    const prev=baseline.get(run.id);
    const stored=localStorage.getItem(runKey+run.id);
    const wasFinished=stored && JSON.parse(stored).finished;
    if(wasFinished && !prev?.finished)return false;
    if(!stored || (run.finished && !wasFinished)){
      // Submission replaces the draft with a complete, immutable answer sheet.
      localStorage.setItem(runKey+run.id,JSON.stringify(run));
      if(run.finished){
        const draft=editPrefix(run.id,false);
        for(const key of editsByRun.get(run.id)?.keys() || []){
          if(!key.startsWith(draft))continue;
          localStorage.removeItem(key);
          editsByRun.get(run.id).delete(key);
        }
      }
    }else{
      const edits=editPrefix(run.id,run.finished);
      const next=fields(run);
      for(const path of new Set([...prev.fields.keys(),...next.keys()])){
        if(next.get(path)===prev.fields.get(path))continue;
        if(run.finished && !path.startsWith('["marks",'))continue;
        const key=edits+path;
        localStorage.setItem(key,next.get(path) ?? "null");
        cacheEdit(key);
      }
    }
    const cursor=JSON.stringify({...position(run),updated:run.updated,revision:Math.random()});
    localStorage.setItem(cursorKey+run.id,cursor);
    cursors.set(run.id,cursor);
    remember(run);
    track(run);
    return true;
  }
  function changedId(key,value) {
    if(key?.startsWith(runKey))return key.slice(runKey.length);
    // Cursor is written last. Refresh once after all the fields of this save arrive.
    if(key?.startsWith(cursorKey) && localStorage.getItem(key)===value)return key.slice(cursorKey.length);
    if(key?.startsWith(editKey))cacheEdit(key);
  }
  function hasPending(id) {return localStorage.getItem(cursorKey+id)!==cursors.get(id);}
  C.runStorage={loadIds,read,track,write,position,remember,changedId,hasPending};
})();
