/* Prepare a draft in the student's mail app. The site keeps the response local. */
(function () {
  "use strict";
  const C=window.EloApp;
  if(!C)return;
  const recipient="bronik004@yandex.ru";

  function draft(task,value){
    const {p}=C.byTask.get(task.id);
    const school=C.school==="spbu"?"СПбГУ":"ЕЛО";
    const subject=school+" · "+C.R.year(p.year)+" · письменная работа № "+task.number;
    const response=Array.isArray(value)
      ? value.flatMap((part,i)=>C.R.hasAnswer(part)?[C.labelFor(task,i)+". "+part]:[]).join("\n\n")
      : String(value || "");
    const body=[C.stamp(p)+" · "+p.variant,"Задание № "+task.number+" · "+task.topic,"",response].join("\n");
    const query=new URLSearchParams({subject,body:body.replace(/\r\n?|\n/g,"\r\n")});
    return {body,href:"mailto:"+recipient+"?"+query.toString().replace(/\+/g,"%20")};
  }
  function render(task,value){
    if(task.mode!=="self" || task.topic==="Говорение" || ["unavailable","disputed"].includes(task.origin))return "";
    const ready=C.R.hasAnswer(value);
    const link=ready?' href="'+C.h(draft(task,value).href)+'"':' aria-disabled="true"';
    return '<div class="writing-mail" data-mail-task="'+C.h(task.id)+'"><a class="outline" data-mail-draft'+link+'>Открыть письмо учителю</a>'+
      '<details><summary>Если почта не открывается</summary><p>Скопируйте ответ и отправьте его на '+recipient+'.</p>'+
      C.button("copy-writing","Скопировать работу","outline","",ready?"":"disabled")+
      '<p data-copy-status role="status"></p></details></div>';
  }
  function update(section,task,value){
    const box=section.querySelector(".writing-mail");
    if(!box)return;
    const link=box.querySelector("[data-mail-draft]"),ready=C.R.hasAnswer(value);
    if(ready){link.href=draft(task,value).href;link.removeAttribute("aria-disabled");}
    else {link.removeAttribute("href");link.setAttribute("aria-disabled","true");}
    box.querySelector('[data-do="copy-writing"]').disabled=!ready;
    box.querySelector("[data-copy-status]").textContent="";
  }
  C.handlers["copy-writing"]=async(_,button)=>{
    const box=button.closest("[data-mail-task]"), id=box.dataset.mailTask;
    const run=C.runs.get(C.path()[1]),value=run?.answers[id];
    if(!C.R.hasAnswer(value))return;
    const text=draft(C.byTask.get(id).t,value).body,status=box.querySelector("[data-copy-status]");
    try{
      await navigator.clipboard.writeText(text);
      status.textContent="Работа скопирована.";
    }catch{
      status.textContent="Скопируйте выделенный текст.";
      const content=document.createElement("span");
      content.className="mail-copy-text";content.textContent=text;status.append(content);
      const selection=window.getSelection(),range=document.createRange();
      range.selectNodeContents(content);selection.removeAllRanges();selection.addRange(range);
    }
  };
  C.writingMail={render,update};
})();
