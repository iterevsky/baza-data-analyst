const fs=require('fs'),assert=require('assert/strict'),{evaluate,cases}=require('./retail_cases_model'),{methods}=require('./retail_cases_methods');
const rows=JSON.parse(fs.readFileSync('data/lab_data.json')).rows;
const tests=[];for(const id of Object.keys(cases)){
 for(const store of (id==='margin'?['S1','S2','S3','S4','all']:['S1','S2','S3','S4']))for(const sku of (['assort','margin'].includes(id)?['P3']:['P1','P2','P3','P4']))for(const period of (['margin','turn'].includes(id)?[2]:[1,2])){
  const scope={store,sku,period},defaults=Object.fromEntries(cases[id].params.map(p=>[p.id,p.def]));
  const scenarios=[defaults];
  if(id==='stock')scenarios.push({demand:0,reserve:0},{demand:150,reserve:50});
  if(id==='price')scenarios.push({delta:-80,volume:0},{delta:80,volume:180},{delta:0,volume:59});
  if(id==='promo')scenarios.push({discount:80,extra:0,campaign:2000},{discount:0,extra:150,campaign:0},{discount:0,extra:0,campaign:0});
  for(const p of scenarios){const m=evaluate(rows,id,scope,p);assert(m.check);assert(m.rows.length);tests.push({id,scope,p,answer:m.answer,values:m.values,...methods(rows,id,scope,p)})}
 }
}
fs.writeFileSync('tests/retail_cases_test_vectors.json',JSON.stringify(tests,null,2));for(const id of Object.keys(cases))console.log(id,tests.filter(x=>x.id===id).length);
console.log('All model checks',tests.length);
