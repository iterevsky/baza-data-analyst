function methods(rows,id,scope,p){
 const {store,sku,period}=scope,r=rows.find(x=>(store==='all'||x.store===store)&&x.sku===sku&&x.period===period),idx=x=>rows.findIndex(t=>t.id===x.id)+2,n=idx(r),p1=rows.find(x=>x.store===store&&x.sku===sku&&x.period===1),p2=rows.find(x=>x.store===store&&x.sku===sku&&x.period===2),a=rows.filter(x=>x.store===store&&x.period===period),pair=rows.filter(x=>(store==='all'||x.store===store)&&x.period===2).map(t=>[rows.find(x=>x.store===t.store&&x.sku===t.sku&&x.period===1),t]),filt="WHERE store='"+store+"' AND sku='"+sku+"' AND period="+period,base='SELECT * FROM d2d4_monthly '+filt;
 let sql,py,excel,dax,excelNote='Импортируй d2d4.csv в A1 (UTF-8, разделитель «;»). Ссылки ниже уже соответствуют номерам строк исходного файла. Формулы вводи в свободные ячейки.',daxNote='Импортируй d2d4.csv как таблицу d2d4; period, qty, price, cost, opening, closing — целые числа. Установи фильтр store='+(store==='all'?'все магазины':store)+(id==='assort'||id==='margin'?'':', sku='+sku)+(id==='margin'||id==='turn'?' (оба месяца)':', period='+period)+'.';
 const pyStart='import csv\nwith open("d2d4.csv", encoding="utf-8-sig", newline="") as f:\n    rows = list(csv.DictReader(f, delimiter=";"))\nfor r in rows:\n    for k in ("period","qty","price","cost","opening","receipt","loss","closing"):\n        r[k] = int(r[k])\nstore, sku, period = '+JSON.stringify(store)+', '+JSON.stringify(sku)+', '+period+'\n';
 const dbase='Прибыль = SUMX(d2d4, d2d4[qty]*(d2d4[price]-d2d4[cost]))';
 if(id==='assort'){
  sql="SELECT sku, SUM(qty*price) AS revenue, SUM(qty*(price-cost)) AS profit, 100.0*SUM(qty*(price-cost))/NULLIF(SUM(qty*price),0) AS margin_pct\nFROM d2d4_monthly WHERE store='"+store+"' AND period="+period+"\nGROUP BY sku ORDER BY profit DESC, sku;";
  py=pyStart+'a = [r for r in rows if r["store"]==store and r["period"]==period]\nrank = sorted(((r["sku"], r["qty"]*r["price"], r["qty"]*(r["price"]-r["cost"])) for r in a), key=lambda x: (-x[2], x[0]))\nprint(rank[0][0])';
  excel=a.map(t=>'Строка '+idx(t)+': =H'+idx(t)+'*(I'+idx(t)+'-J'+idx(t)+')').join('\n')+'\nСравни четыре прибыли; наибольшая определяет лидера.';
  dax=dbase+'\nВыручка = SUMX(d2d4, d2d4[qty]*d2d4[price])\nМаржа = DIVIDE([Прибыль], [Выручка])\n-- Матрица: sku в строках; три меры в значениях.';
 }else if(id==='margin'){
  sql="WITH x AS (SELECT a.sku, (b.qty-a.qty)*(a.price-a.cost) AS v, b.qty*(b.price-a.price) AS p, -b.qty*(b.cost-a.cost) AS c, a.qty*(a.price-a.cost) AS old, b.qty*(b.price-b.cost) AS new\n FROM d2d4_monthly a JOIN d2d4_monthly b ON a.store=b.store AND a.sku=b.sku\n WHERE a.period=1 AND b.period=2"+(store==='all'?'':" AND a.store='"+store+"'")+")\nSELECT SUM(new-old) AS delta, SUM(v) AS volume, SUM(p) AS price, SUM(c) AS cost FROM x;";
  py=pyStart+'a = {(r["store"],r["sku"]):r for r in rows if (store=="all" or r["store"]==store) and r["period"]==1}\nb = {(r["store"],r["sku"]):r for r in rows if (store=="all" or r["store"]==store) and r["period"]==2}\nold = sum(r["qty"]*(r["price"]-r["cost"]) for r in a.values())\nnew = sum(r["qty"]*(r["price"]-r["cost"]) for r in b.values())\nprint(new-old)';
  const terms=(fn)=>pair.map(([u,t])=>fn(idx(u),idx(t))).join('+');
  excel='Δ прибыли: ='+terms((a,b)=>'(H'+b+'*(I'+b+'-J'+b+')-H'+a+'*(I'+a+'-J'+a+'))')+'\nЭффект объёма: ='+terms((a,b)=>'(H'+b+'-H'+a+')*(I'+a+'-J'+a+')')+'\nЭффект цены: ='+terms((a,b)=>'H'+b+'*(I'+b+'-I'+a+')')+'\nЭффект себестоимости: ='+terms((a,b)=>'(-H'+b+'*(J'+b+'-J'+a+'))');
  dax=dbase+'\nΔ прибыли = CALCULATE([Прибыль], d2d4[period]=2) - CALCULATE([Прибыль], d2d4[period]=1)';daxNote+=' Для проверки разложения используй отдельно три эффекта из SQL или Excel.';
 }else if(id==='stock'){
  sql='SELECT MAX(0, '+p.demand+'+'+p.reserve+'-closing) AS order_qty, opening+receipt-qty-loss AS checked_closing\nFROM d2d4_monthly '+filt+';';
  py=pyStart+'r = next(r for r in rows if (r["store"],r["sku"],r["period"])==(store,sku,period))\nprint(max(0, '+p.demand+' + '+p.reserve+' - r["closing"]))';
  excel='Контроль остатка: =K'+n+'+L'+n+'-H'+n+'-M'+n+'\nЗаказ: =МАКС(0;'+p.demand+'+'+p.reserve+'-N'+n+')';
  dax='Заказ = MAX(0, '+p.demand+' + '+p.reserve+' - SELECTEDVALUE(d2d4[closing]))';daxNote+=' Мера рассчитана для ровно одной строки (не общего итога).';
 }else if(id==='turn'){
  const u=idx(p1),v=idx(p2);
  sql="SELECT 30.0*(opening+closing)/2/NULLIF(qty,0) AS days FROM d2d4_monthly WHERE store='"+store+"' AND sku='"+sku+"' AND period=2;";
  py=pyStart+'r = next(r for r in rows if (r["store"],r["sku"],r["period"])==(store,sku,2))\nprint(30*(r["opening"]+r["closing"])/2/r["qty"])';
  excel='М1: =30*(K'+u+'+N'+u+')/2/H'+u+'\nМ2: =30*(K'+v+'+N'+v+')/2/H'+v;
  dax='Дни оборота М2 =\nVAR Qty = CALCULATE(SUM(d2d4[qty]),d2d4[period]=2)\nVAR AvgStock = CALCULATE((SUM(d2d4[opening])+SUM(d2d4[closing]))/2,d2d4[period]=2)\nRETURN DIVIDE(30*AvgStock,Qty)';daxNote+=' Не агрегируй разные SKU.';
 }else {
  const promo=id==='promo',delta=promo?-p.discount:p.delta,qty=promo?'qty+'+p.extra:String(p.volume),campaign=promo?p.campaign:0;
  sql='WITH x AS (SELECT qty*(price-cost) AS old, MAX(0, price+('+delta+'))-cost AS unit, '+qty+' AS q FROM d2d4_monthly '+filt+')\nSELECT '+(promo?'q*unit-'+campaign+'-old AS change':'CASE WHEN unit>0 THEN (old+unit-1)/unit END AS threshold')+', q*unit-'+campaign+' AS scenario_contribution FROM x;';
  py=pyStart+'r = next(r for r in rows if (r["store"],r["sku"],r["period"])==(store,sku,period))\nold = r["qty"]*(r["price"]-r["cost"])\nunit = max(0, r["price"]+('+delta+'))-r["cost"]\n'+(promo?'print((r["qty"]+'+p.extra+')*unit-'+campaign+'-old)':'print((old+unit-1)//unit if unit>0 else None)');
  const unit='(МАКС(0;I'+n+'+('+delta+'))-J'+n+')',old='H'+n+'*(I'+n+'-J'+n+')';
  excel=promo?'Изменение вклада: =(H'+n+'+'+p.extra+')*'+unit+'-'+campaign+'-'+old:'Порог: =ЕСЛИ('+unit+'>0;ОКРУГЛВВЕРХ('+old+'/'+unit+';0);"нет")\nСценарий прибыли: ='+p.volume+'*'+unit;
  dax='Результат =\nVAR Price = SELECTEDVALUE(d2d4[price])\nVAR Cost = SELECTEDVALUE(d2d4[cost])\nVAR Q = SELECTEDVALUE(d2d4[qty])\nVAR Old = Q*(Price-Cost)\nVAR Unit = MAX(0,Price+('+delta+'))-Cost\nRETURN '+(promo?'(Q+'+p.extra+')*Unit-'+campaign+'-Old':'IF(Unit>0,ROUNDUP(DIVIDE(Old,Unit),0),BLANK())');
  daxNote+=' Эта мера рассчитана для ровно одного SKU, магазина и месяца; не используй общий итог.';
 }
 return {sql,python:py,excel,dax,excelNote,daxNote};
}
if(typeof module!=='undefined')module.exports={methods};
