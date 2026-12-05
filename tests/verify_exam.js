'use strict';const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const s=fs.readFileSync('modules/BAZA_D2D4_Attestation.html','utf8'),data=s.match(/<script id="data" type="application\/json">([\s\S]*?)<\/script>/)[1],js=s.match(/<script>\s*('use strict';[\s\S]*?)<\/script>/)[1];
const n={},node=id=>n[id]??={value:'',textContent:'',innerHTML:'',hidden:false,style:{},events:{},addEventListener(k,v){this.events[k]=v},setAttribute(){},click(){this.onclick?.()}};
node('data').textContent=data;let approve=true;const document={getElementById:node,documentElement:{dataset:{theme:'light'}}};
const ctx=vm.createContext({document,matchMedia:()=>({matches:false}),confirm:()=>approve});vm.runInContext(js,ctx);const run=x=>vm.runInContext(x,ctx);
for(const id of ['A','B']){
 run("reset('"+id+"')");assert.equal(run('v.items.length'),18);assert.equal(run('v.items.filter(x=>x.critical).length'),4);
 assert.equal(run('grade(v,{}).total'),0);assert(!run('grade(v,{}).pass'));node('submit').click();assert.match(node('status').textContent,/18/);
 run("answers=Object.fromEntries(v.items.map((q,i)=>[i,q.answer]))");assert.equal(run('grade(v,answers).total'),90);assert(run('grade(v,answers).pass'));
 assert(!run("correct({type:'number',answer:4,precision:0},'4,4')"));assert(run("correct({type:'number',answer:4.25,precision:2},'4,25')"));
 // One critical error must block otherwise high score.
 run('answers[v.items.findIndex(q=>q.critical)]=999');assert.equal(run('grade(v,answers).total'),85);assert(!run('grade(v,answers).pass'));
 run('answers=Object.fromEntries(v.items.map((q,i)=>[i,q.answer]));answers[0]=999;answers[1]=999');assert.equal(run('grade(v,answers).total'),80);assert(!run('grade(v,answers).pass'));
 run('answers=Object.fromEntries(v.items.map((q,i)=>[i,q.answer]));');node('submit').click();assert(!node('results').hidden);assert.match(node('verdict').textContent,/пройден/);assert.equal(node('score').textContent,'90 / 90');assert(!node('controls').hidden);
 for(let i=0;i<5;i++)node('rubric').events.change({target:{dataset:{rubric:String(i)},checked:true}});assert.match(node('projectScore').textContent,/10 \/ 10/);
 approve=false;run("reset('"+(id==='A'?'B':'A')+"')");assert.equal(run('v.id'),id);approve=true;
}
node('theme').click();assert.equal(document.documentElement.dataset.theme,'dark');node('theme').click();assert.equal(document.documentElement.dataset.theme,'light');
console.log('PASS: variants A/B, 36 items, unfinished guard, exact integer/decimal input, score, critical gate, per-domain gate, review, rubric, cancel reset, theme (DOM model).');
