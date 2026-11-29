(function () {
  "use strict";
  // Counts for the exam's simplified forms. Components are shown only when
  // their independent strokes add up to the total in the school handwriting form.
  const counts = new Map(`姵 9
櫗 18
穜 17
菙 11
輴 16
龁 11
修 9
假 11 亻 2 叚 9
做 11 亻 2 故 9
停 11 亻 2 亭 9
像 13 亻 2 象 11
兔 8
典 8 曲 6 八 2
农 6
准 10 冫 2 隹 8
凳 14
别 7 另 5 刂 2
刻 8 亥 6 刂 2
博 12 十 2 尃 10
厕 8
参 8 厶 2 大 3 彡 3
唛 10
喂 12
器 16
图 8 囗 3 冬 5
埵 11
堪 12
填 13 土 3 真 10
墙 14 土 3 啬 11
墨 15 黑 12 土 3
套 10 大 3 镸 7
奥 12
好 6 女 3 子 3
威 9
娘 10
嫩 14
察 14 宀 3 祭 11
就 12 京 8 尤 4
尾 7
层 7 尸 3 云 4
属 12 尸 3 禹 9
岁 6 山 3 夕 3
差 9 羊 6 工 3
希 7 乂 2 布 5
常 11 尚 8 巾 3
康 11 广 3 隶 8
建 8 廴 2 聿 6
强 12 弓 3 虽 9
彩 11 采 8 彡 3
影 15 景 12 彡 3
得 11 彳 3 旦 5 寸 3
微 13 彳 3 山 3 兀 3 攵 4
总 9 丷 2 口 3 心 4
息 10 自 6 心 4
惹 12
意 13 音 9 心 4
愿 14 原 10 心 4
慢 14 忄 3 曼 11
懂 15 忄 3 董 12
戕 8
戴 17 十 2 異 11 戈 4
捆 10
授 11
握 12 扌 3 屋 9
搬 13 扌 3 般 10
携 13
摧 14
播 15
敢 11
整 16 敕 11 正 5
断 11
曾 12
最 12 日 4 取 8
望 11 亡 3 月 4 王 4
期 12 其 8 月 4
架 9 加 5 木 4
查 9 木 4 旦 5
桂 10 木 4 圭 6
桡 10
梁 11
棉 12
棠 12
楠 13
概 13 木 4 既 9
槛 14
橱 16
毅 15 豙 11 殳 4
氯 12
泳 8 氵 3 永 5
流 10 氵 3 㐬 7
港 12 氵 3 巷 9
游 12 氵 3 斿 9
滂 13
满 13 氵 3 艹 3 两 7
滥 13
滴 14
烈 10 列 6 灬 4
照 13 昭 9 灬 4
熙 14
熟 15 孰 11 灬 4
爬 8 爪 4 巴 4
爱 10 爫 4 冖 2 友 4
率 11
球 11 王 4 求 7
琮 12
璩 17
瓠 11
瓶 10 并 6 瓦 4
瓷 10
畚 10
番 12
疼 10 疒 5 冬 5
痛 12 疒 5 甬 7
瘥 14
登 12 癶 5 豆 7
盘 11
盛 11 成 6 皿 5
盲 8
真 10 直 8 几 2
瞒 15
碗 13 石 5 宛 8
祭 11
禁 13 林 8 示 5
禳 21
离 10
稳 14 禾 5 急 9
站 10 立 5 占 5
竟 11 音 9 儿 2
笼 11 ⺮ 6 龙 5
等 12 ⺮ 6 寺 6
签 13 ⺮ 6 佥 7
箍 14
算 14 ⺮ 6 具 8
篇 15 ⺮ 6 扁 9
粉 10 米 6 分 4
粗 11 米 6 且 5
粘 11
精 14 米 6 青 8
糖 16 米 6 唐 10
糟 17 米 6 曹 11
紧 10
续 11 纟 3 卖 8
维 11 纟 3 隹 8
绿 11 纟 3 录 8
羰 15
翘 12
翠 14
翻 18 番 12 羽 6
聚 14 取 8 乑 6
脏 10
脓 10
脚 11 ⺼ 4 却 7
脾 12 ⺼ 4 卑 8
腿 13 ⺼ 4 退 9
舅 13
舞 14
航 10 舟 6 亢 4
艇 12
艘 15
苦 8 艹 3 古 5
莫 10
董 12
葱 12 艹 3 怱 9
蒙 13 艹 3 冡 10
蓝 13 艹 3 监 10
蔓 14
蔬 15 艹 3 疏 12
蔷 14
藏 17 艹 3 臧 14
蠛 20
补 7 衤 5 卜 2
袅 10
裁 12
裙 12 衤 5 君 7
覆 18
解 13 角 7 刀 2 牛 4
该 8 讠 2 亥 6
象 11
豫 15 予 4 象 11
貌 14 豸 7 皃 7
货 8 化 4 贝 4
贸 9 卯 5 贝 4
赓 12
赚 14 贝 4 兼 10
赛 14
赞 16
越 12 走 7 戉 5
趟 15 走 7 尚 8
跳 13 足 7 兆 6
踏 15
躺 15 身 7 尚 8
进 7 辶 3 井 4
透 10
遇 12 辶 3 禺 9
遣 13
邀 16 辶 3 敫 13
重 9
量 12 旦 5 里 7
针 7 钅 5 十 2
错 13 钅 5 昔 8
锰 13
锻 14 钅 5 段 9
阅 10 门 3 兑 7
院 9 阝 2 完 7
障 13
集 12 隹 8 木 4
雕 16 周 8 隹 8
零 13 雨 8 令 5
震 15
霓 16
预 10 予 4 页 6
领 11 令 5 页 6
颜 15 彦 9 页 6
飓 12
餐 16 歺 5 又 2 食 9
馓 15
骞 13
鬼 9
鲲 16
鹫 17
鹬 17
鹿 11
麂 13
黍 12
黎 15
黏 17
鼎 12`.split("\n").map(line=>{const [han,n,...parts]=line.split(" "); return [han,{n:Number(n),parts}];}));
  const lastStroke=new Map();
  function last(type, characters, motion){
    for(const han of characters)lastStroke.set(han,{type,motion});
  }
  last("горизонтальная черта","官本写婚图挂指土香回里立社杜甜空困字谁壶","последнее движение идёт горизонтально слева направо");
  last("вертикальная черта","舞千平半布锋译肝计济杆许样苹爷南率部牛拼","последнее движение идёт отвесно сверху вниз");
  last("точка","得太代钱忠封我涂办找求球付发战龙兔芯糕突然","последним коротким движением ставят точку");
  last("откидная вправо","报衣木放款慢饭长菜快文换较教夜欢展波级更员沫茉秋边近选","кисть отводят вниз и вправо, завершая откидную черту");
  last("откидная влево","第才材财参物场汤修厂衫荡肠吻彩捞榜","последняя черта идёт сверху вниз и отклоняется влево");
  last("ломаная","色已见也虎地绝艳毛堪舰包柜烤片","последняя черта меняет направление без отрыва кисти");
  last("восходящая черта","习","после точки проводят короткую восходящую черту слева направо");
  last("вертикальная черта с крюком","利灯刘","кисть опускают вертикально и завершают движение небольшим крюком");

  const digits="零一二三四五六七八九";
  const units={十:10,百:100,千:1000,万:10000,亿:100000000};
  function cnNumber(text){
    const input=text.replace(/[\s。.]/gu,"").replace(/两/gu,"二").replace(/〇/gu,"零");
    const arabic=text.replace(/\s+/gu,"").match(/^(\d+(?:[.,，]\d+)?)\s*([万亿])[。.]*$/u);
    if(arabic){
      const multiplier=Number(arabic[1].replace(/[,，]/gu,".")), unit=units[arabic[2]];
      return {result:Math.round(multiplier*unit),steps:[format(multiplier)+" × "+format(unit)]};
    }
    if(!/^[零一二三四五六七八九十百千万亿]+$/u.test(input))return null;
    if(!/[十百千万亿]/u.test(input)){
      const result=Number([...input].map(c=>digits.indexOf(c)).join(""));
      return {result,steps:[input+" = "+format(result)]};
    }
    // Colloquial 六百五 shortens 六百五十. A written zero would signal units instead.
    if (/^[一二三四五六七八九][百千万][一二三四五六七八九]$/u.test(input) && units[input[1]]) {
      const unit=units[input[1]], first=digits.indexOf(input[0]), end=digits.indexOf(input[2]);
      return {result:first*unit+end*unit/10, steps:[first+" × "+format(unit),end+" × "+format(unit/10)], abbreviated:true};
    }
    let large=0,section=0,digit=0;
    const steps=[];
    for(const c of input){
      if(digits.includes(c)){digit=digits.indexOf(c);continue;}
      const u=units[c];
      if(u<10000){
        section+=(digit || 1)*u;
        if(!/[万亿]/u.test(input))steps.push(String(digit||1)+" × "+format(u));
      }else{
        const amount=section+digit;
        large+=amount*u;
        steps.push(amount+" × "+format(u));
        section=0;
      }
      digit=0;
    }
    if(/[万亿]/u.test(input)){if(section+digit)steps.push(format(section+digit));}
    else if(digit)steps.push(String(digit));
    return {result:large+section+digit,steps};
  }
  const format=n=>n.toLocaleString("ru-RU");
  function numberValue(text){
    const compact=text.toLowerCase().replace(/\s+/gu,"").replace(/,$/u,"").replace(/(\d),(\d)/gu,"$1.$2");
    if(/^\d+(?:\.\d+)?\.?$/u.test(compact))return Number(compact.replace(/\.$/u,""));
    const scale={"млрд":1e9,"млн":1e6,"тыс":1e3};
    const terms=[...compact.matchAll(/(\d+(?:\.\d+)?)(млрд|млн|тыс)\.?/gu)];
    return terms.length && terms.map(m=>m[0]).join("")===compact?Math.round(terms.reduce((n,m)=>n+Number(m[1])*scale[m[2]],0)):null;
  }
  function numerals(stem,correct,choice){
    const chinese=cnNumber(stem)?stem:correct, n=cnNumber(chinese);
    if(!n)return null;
    const decimal=numberValue(chinese===stem?correct:stem);
    const equation=n.steps.length===1 && n.steps[0].includes("=")?n.steps[0]:n.steps.join(" + ")+" = "+format(n.result);
    let explanation="Разложение числа "+chinese+" по разрядам даёт "+equation+".";
    if(n.abbreviated)explanation+=" В разговорной записи последняя единица разряда опущена.";
    if(decimal!==null && decimal!==n.result) explanation+=" В напечатанном ключе и вычислении есть расхождение.";
    if(choice && choice!==correct){
      const other=cnNumber(choice)?.result ?? numberValue(choice);
      if(other!==null && other!==n.result)explanation+=" Выбранный вариант обозначает "+format(other)+".";
    }
    return {sample:correct,explanation};
  }
  const words=new Map([
    ["méi 花","梅花|méihuā|цветы китайской сливы"],["灯 lóng","灯笼|dēnglong|фонарь"],["临 mó","临摹|línmó|копировать образец письма или рисунок"],["设 jì","设计|shèjì|проектировать"],["yú 快","愉快|yúkuài|радостный"],
    ["hua 冰","滑冰|huábīng|кататься на коньках"],["kuai 乐","快乐|kuàilè|радостный"],["联 huan","联欢|liánhuān|проводить совместный праздник"],["热 qing","热情|rèqíng|сердечность, энтузиазм"],["香 jiao","香蕉|xiāngjiāo|банан"],
    ["jìng 头","镜头|jìngtóu|объектив"],["典 xíng","典型|diǎnxíng|типичный"],["建 shè","建设|jiànshè|строить, развивать"],["广 bō","广播|guǎngbō|радиовещание"],["保 chí","保持|bǎochí|сохранять"],
    ["mán 头","馒头|mántou|паровая булочка"],["宿 shè","宿舍|sùshè|общежитие"],["fān 译","翻译|fānyì|переводить"],["接 dài","接待|jiēdài|принимать гостей"],
  ]);
  function describe(t,i,value){
    const instruction=t.layout?.instruction || "", part=t.layout?.parts?.[i], key=t.parts?.[i];
    if(!key || !part?.options?.length || t.mode!=="auto")return null;
    const label=v=>{
      const s=String(v||"");
      const n=s.includes("@")?Number(s.split("@")[1])-1:part.values?part.values.map(String).indexOf(s):Number(s)-1;
      return String(part.options[n] || "").trim();
    };
    const answer=label(key.answer), picked=label(value), han=answer.replace(/[.。\s]/gu,"");
    if(/числительн|это число/iu.test(instruction))return numerals(part.stem,answer,picked);
    if(/количество черт|сколько черт/iu.test(instruction)){
      const ch=part.stem.replace(/[.。\s]/gu,""), entry=counts.get(ch);
      if(!entry)return null;
      let explanation;
      if(entry.parts.length){
        const breakdown=[];
        for(let j=0;j<entry.parts.length;j+=2)breakdown.push(entry.parts[j]+" ("+entry.parts[j+1]+")");
        explanation="Сосчитайте черты по частям иероглифа "+ch+". "+breakdown.join(" + ")+" = "+entry.n+".";
      }else explanation="В учебном начертании "+ch+" получается "+entry.n+" отдельных движений пера. Поворот или крюк внутри одного движения продолжают ту же черту.";
      if(Number.parseInt(han,10)!==entry.n)explanation+=" Число в бланке отличается от подсчёта в этой форме.";
      else if(picked && Number.parseInt(picked,10)!==entry.n)explanation+=" Разница с выбранным числом — "+Math.abs(Number.parseInt(picked,10)-entry.n)+".";
      return {sample:answer,explanation};
    }
    if(part.componentExamples){
      const examples=part.componentExamples, selected=String(value || ""), official=String(key.answer);
      const chosen=examples[selected] ? selected : official, option=label(chosen);
      const reason=part.stem+" и "+option+" образуют иероглиф "+examples[chosen]+".";
      let contrast="";
      if(chosen!==official)contrast=" В исходном ключе приведён "+examples[official]+". Оба варианта засчитываются.";
      else if(picked && selected!==official)contrast=" В приведённом иероглифе используется "+option+". Выбранная графема "+picked+" имеет другое начертание.";
      return {sample:option,explanation:reason+contrast};
    }
    const word=words.get(part.stem.trim());
    if(word && t.topic==="Иероглифика"){
      const [full,reading,meaning]=word.split("|");
      const other=picked && picked!==answer?" При подстановке "+picked+" получится "+full.replace(answer,picked)+", что меняет написание этого слова.":"";
      return {sample:answer,explanation:"Получается "+full+" ("+reading+"), «"+meaning+"». В этом слове слог обозначается знаком "+answer+"."+other};
    }
    if(part.stem.includes("拜年的时候"))return {sample:answer,explanation:"拜年 означает «поздравлять с Новым годом». 恭喜发财 — новогоднее пожелание достатка. 生日快乐 говорят в день рождения, а 一路顺风 желают перед дорогой."};
    if(part.stem.includes("没做过中国首都"))return {sample:answer,explanation:"Вопрос просит город, который никогда не был столицей Китая. Тяньцзинь известен как порт рядом с Пекином. Остальные названные города в разные периоды служили столицами."};
    if(/пишется последней|последней пишется/iu.test(instruction)){
      const target=part.stem.trim().replace(/[.。]$/u,""), record=lastStroke.get(han);
      if(!record)return null;
      let explanation="В "+han+" "+record.motion+".";
      if(!target.startsWith(record.type))explanation+=" Бланк относит этот знак к группе «"+target+"». Это классификационное расхождение.";
      const selected=picked.replace(/[.。\s]/gu,""), other=lastStroke.get(selected);
      if(other && selected!==han)explanation+=" В "+selected+" "+other.motion+".";
      return {sample:answer,explanation};
    }
    return null;
  }
  window.EloNumbersStrokes={describe};
})();
