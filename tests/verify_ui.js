const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const s=fs.readFileSync('modules/BAZA_D2D4_Professional_Cases.html','utf8'),data=s.match(/<script id="data" type="application\/json">([\s\S]*?)<\/script>/)[1],script=s.match(/<script>\s*('use strict';[\s\S]*?)<\/script>/)[1];
const nodes={};function node(id){return nodes[id]??={value:'',textContent:'',innerHTML:'',hidden:false,append(){},querySelectorAll(){return []},addEventListener(n,f){this.events[n]=f},events:{},dataset:{},firstChild:{textContent:''},click(){this.onclick?.()}}}
node('data').textContent=data;node('period').value='2';node('store').value='S2';node('sku').value='P3';
const document={getElementById:node,documentElement:{dataset:{theme:'light'}},createElement:()=>node('new-'+Math.random())},ctx=vm.createContext({document,matchMedia:()=>({matches:false}),console});
vm.runInContext(script,ctx);const run=x=>vm.runInContext(x,ctx);
for(const id of ['assort','margin','stock','turn','price','promo']){
 run("setCase('"+id+"')");assert(node('answers').hidden);assert(node('trace').innerHTML.includes('M'));
 node('guess').value='ошибка';run('reveal()');assert.match(node('feedback').textContent,/Не совпало/);const ans=run('state().answer');node('guess').value=ans===null?'нет':typeof ans==='number'?String(Math.round(ans*100)/100):ans;run('reveal()');assert.match(node('feedback').textContent,/Верно/);assert(!node('answers').hidden);assert.match(node('check').innerHTML,/сходится/);assert(node('visual').innerHTML.length>50);
 for(const m of ['excel','sql','python','dax']){run("method='"+m+"';renderMethod()");assert(node('method').innerHTML.includes('<pre>'))}
 const p=run('cases[active].params[0]');if(p){node('param-'+p.id).events.input({target:{value:p.min}});assert(!node('answers').hidden);assert.match(node('feedback').textContent,/Условия изменились/)}
 node('reset').click();assert(node('answers').hidden);
}
run("setCase('margin')");node('store').value='all';run('render()');assert.equal(run('state().answer'),92);node('guess').value='92';run('reveal()');assert.match(node('feedback').textContent,/Верно/);run("setCase('price')");assert.equal(node('store').value,'S2');node('theme').click();assert.equal(document.documentElement.dataset.theme,'dark');node('theme').click();assert.equal(document.documentElement.dataset.theme,'light');
console.log('PASS all six cases: initial render, forecast, answer, 4 method tabs, slider update, reset, light/dark (DOM model).');
