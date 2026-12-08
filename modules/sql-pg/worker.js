import { PGlite } from './vendor/index.js';
let db;
const parsers={1082:s=>s,1083:s=>s,1114:s=>s,1184:s=>s,1186:s=>s,1700:s=>Number(s),20:s=>Number(s)};
self.onmessage=async({data:m})=>{
 try{
  if(m.kind==='init'){
   const response=await fetch(new URL('./seed.sql',import.meta.url));
   if(!response.ok)throw Error('Не удалось загрузить учебные данные');
   db=new PGlite(); await db.exec(await response.text());
   await db.exec('CREATE ROLE baza_reader; GRANT USAGE ON SCHEMA public TO baza_reader; GRANT SELECT ON ALL TABLES IN SCHEMA public TO baza_reader; SET ROLE baza_reader;');
   self.postMessage({id:m.id,ready:true}); return;
  }
  if(!db)throw Error('База ещё не готова.');
  const q=String(m.sql||'').trim();
  if(!q||q.length>8000)throw Error('Введи один запрос длиной до 8000 символов.');
  if(!/^(?:\s|--[^\n]*\n|\/\*[\s\S]*?\*\/)*(SELECT|WITH|SHOW|EXPLAIN)\b/i.test(q))throw Error('В учебной базе разрешены SELECT, WITH, SHOW и EXPLAIN. Изменение данных запрещено.');
  await db.exec('BEGIN READ ONLY; SET LOCAL statement_timeout = 5000;');
  let x;
  try{x=await db.query(q,[],{rowMode:'array',parsers});}finally{await db.exec('ROLLBACK');}
  if(x.rows.length>10000)throw Error('Более 10 000 строк. Сузь запрос или добавь LIMIT.');
  self.postMessage({id:m.id,result:{columns:x.fields.map(f=>f.name),rows:x.rows,total:x.rows.length}});
 }catch(e){self.postMessage({id:m.id,error:e.message||String(e)});}
};
