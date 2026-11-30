/* Portable ZIP/SCORM exporter; uses only same-origin course files. */
(function(root){
  'use strict';
  const FILES=['index.html','styles.css','content.js','assessment.js','lms.js','app.js','package.js','privacy-lab.js','privacy-lab.css','comics-content.js','comics-player.js','comics.css','assets/comics/accounts.webp','assets/comics/phishing.webp','assets/comics/data.webp','assets/comics/devices.webp','assets/comics/ai.webp','assets/comics/incident.webp','assets/hero-lab.svg','assets/hazard-room.svg','assets/favicon.svg','assets/lesson-start.svg','assets/lesson-space.svg','assets/lesson-electric.svg','assets/lesson-fire.svg','assets/lesson-help.svg','assets/lesson-finish.svg','assets/hero-cyber.svg','assets/cyber-desk.svg','assets/lesson-accounts.svg','assets/lesson-phishing.svg','assets/lesson-data.svg','assets/lesson-devices.svg','assets/lesson-ai.svg','assets/lesson-incident.svg'];
  const encoder=new TextEncoder();
  const table=Array.from({length:256},(_,n)=>{let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0;});
  function crc32(bytes){let crc=0xffffffff;for(const b of bytes)crc=table[(crc^b)&255]^(crc>>>8);return (crc^0xffffffff)>>>0;}
  function word(a,offset,value,length){const view=new DataView(a.buffer);if(length===2)view.setUint16(offset,value,true);else view.setUint32(offset,value,true);}
  function zip(files){
    const local=[],central=[];let offset=0,centralLength=0;
    const d=new Date(),year=Math.max(1980,d.getFullYear()),date=((year-1980)<<9)|((d.getMonth()+1)<<5)|d.getDate(),time=(d.getHours()<<11)|(d.getMinutes()<<5)|(d.getSeconds()>>1);
    for(const file of files){
      const name=encoder.encode(file.name),data=typeof file.data==='string'?encoder.encode(file.data):new Uint8Array(file.data),crc=crc32(data);
      const h=new Uint8Array(30+name.length);word(h,0,0x04034b50,4);word(h,4,20,2);word(h,6,0x800,2);word(h,10,time,2);word(h,12,date,2);word(h,14,crc,4);word(h,18,data.length,4);word(h,22,data.length,4);word(h,26,name.length,2);h.set(name,30);local.push(h,data);
      const c=new Uint8Array(46+name.length);word(c,0,0x02014b50,4);word(c,4,20,2);word(c,6,20,2);word(c,8,0x800,2);word(c,12,time,2);word(c,14,date,2);word(c,16,crc,4);word(c,20,data.length,4);word(c,24,data.length,4);word(c,28,name.length,2);word(c,42,offset,4);c.set(name,46);central.push(c);centralLength+=c.length;offset+=h.length+data.length;
    }
    const end=new Uint8Array(22);word(end,0,0x06054b50,4);word(end,8,files.length,2);word(end,10,files.length,2);word(end,12,centralLength,4);word(end,16,offset,4);
    return new Blob([...local,...central,end],{type:'application/zip'});
  }
  function manifest(){return '<?xml version="1.0" encoding="UTF-8"?>\n<manifest identifier="RGSU-CYBER-SAFETY-3-1-0" version="1.0" xmlns="http://www.imsproject.org/xsd/imscp_rootv1p1p2" xmlns:adlcp="http://www.adlnet.org/xsd/adlcp_rootv1p2" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><metadata><schema>ADL SCORM</schema><schemaversion>1.2</schemaversion></metadata><organizations default="ORG"><organization identifier="ORG"><title>Кибербезопасность — Технопарк РГСУ</title><item identifier="MODULE" identifierref="RESOURCE"><title>Модуль 0. Кибербезопасность и безопасный старт</title></item></organization></organizations><resources><resource identifier="RESOURCE" type="webcontent" adlcp:scormtype="sco" href="index.html">'+FILES.map(f=>'<file href="'+f+'"/>').join('')+'</resource></resources></manifest>';}
  async function readFile(name){
    if(root.SAFETY_PACKAGED_FILES&&Object.prototype.hasOwnProperty.call(root.SAFETY_PACKAGED_FILES,name)){const binary=atob(root.SAFETY_PACKAGED_FILES[name]);return Uint8Array.from(binary,c=>c.charCodeAt(0));}
    const url=new URL(name,document.baseURI);const r=await fetch(url.href,{cache:'no-cache',credentials:'same-origin'});if(!r.ok)throw new Error('Course file unavailable: '+name);return new Uint8Array(await r.arrayBuffer());
  }
  async function createScorm(){const files=await Promise.all(FILES.map(async name=>({name,data:await readFile(name)})));files.push({name:'imsmanifest.xml',data:manifest()});files.push({name:'INSTRUCTOR.txt',data:'Разработчик — Технопарк РГСУ.\nЦифровая безопасность: данные под контролем, версия 3.1.0.\nЗагрузите ZIP в СДО как SCORM 1.2. Проверьте сохранение прогресса, оценки и статуса до назначения группе.\nМаршрут: 8 тем (6 цифровых с комиксами), 9 ситуаций, 3 обязательных практикума; ориентир 45–60 минут. Форматы зачёта: один ответ, несколько действий и порядок.\nКритерий: минимум 80% и все ключевые ответы верны. Для общего профиля ключевых вопросов 5, для специальных — 6.\nУчебный результат не является официальным допуском к оборудованию. Организатор сообщает канал ИТ-поддержки, разрешённые сервисы и локальные правила. Выходы, место сбора и ответственный должны быть представлены на площадке.\nНа GitHub Pages состояние хранится в браузере; центральной ведомости нет. В SCORM-режиме используется API СДО.\n'});return zip(files);}
  const api={FILES,zip,manifest,createScorm};root.SafetyPackage=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
