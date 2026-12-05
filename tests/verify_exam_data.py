import csv, json, sqlite3, math, statistics
from pathlib import Path
root=Path('data')
rows=list(csv.DictReader((root/'d2d4.csv').open(encoding='utf-8-sig'),delimiter=';'))
for r in rows:
 for k in ['period','qty','price','cost','opening','receipt','loss','closing','plan']:r[k]=int(r[k])
db=sqlite3.connect(root/'d2d4.sqlite')
def q(sql,args=()):return db.execute(sql,args).fetchone()[0]
def build(v,store,sku,discount,demand,reserve):
 name=next(r['format'] for r in rows if r['store']==store)
 a=[r for r in rows if r['store']==store and r['period']==2];b=[r for r in rows if r['store']==store and r['period']==1]
 r=next(r for r in a if r['sku']==sku);product=r['product']
 rev=lambda z:sum(t['qty']*t['price'] for t in z)
 prof=lambda z:sum(t['qty']*(t['price']-t['cost']) for t in z)
 x,y=rev(b),rev(a);gp=prof(a);gp1=prof(b);old=r['qty']*(r['price']-r['cost']);unit=r['price']-discount-r['cost'];assert unit>0
 cat='Бакалея' if v=='A' else 'Еда'
 c=[t for t in a if t['category']==cat];plan=sum(t['plan'] for t in a)
 median=statistics.median(t['qty'] for t in a);sd=statistics.pstdev(t['qty'] for t in a)
 catRev=rev(c);catProfit=prof(c);company=rev([t for t in rows if t['period']==2])
 # independent SQLite checks, same scope, canonical normalized DB
 assert y==q('SELECT SUM(qty*price) FROM d2d4_monthly WHERE store=? AND period=2',(store,))
 assert x==q('SELECT SUM(qty*price) FROM d2d4_monthly WHERE store=? AND period=1',(store,))
 assert gp==q('SELECT SUM(qty*(price-cost)) FROM d2d4_monthly WHERE store=? AND period=2',(store,))
 assert gp1==q('SELECT SUM(qty*(price-cost)) FROM d2d4_monthly WHERE store=? AND period=1',(store,))
 assert plan==q('SELECT SUM(plan) FROM d2d4_monthly WHERE store=? AND period=2',(store,))
 assert catRev==q('SELECT SUM(m.qty*m.price) FROM d2d4_monthly m JOIN d2d4_product p ON m.sku=p.sku WHERE m.store=? AND m.period=2 AND p.category=?',(store,cat))
 assert catProfit==q('SELECT SUM(m.qty*(m.price-m.cost)) FROM d2d4_monthly m JOIN d2d4_product p ON m.sku=p.sku WHERE m.store=? AND m.period=2 AND p.category=?',(store,cat))
 assert company==q('SELECT SUM(qty*price) FROM d2d4_monthly WHERE period=2')
 assert median==q('SELECT AVG(qty) FROM (SELECT qty FROM d2d4_monthly WHERE store=? AND period=2 ORDER BY qty LIMIT 2 OFFSET 1)',(store,))
 sq=q('SELECT AVG(qty*qty)-AVG(qty)*AVG(qty) FROM d2d4_monthly WHERE store=? AND period=2',(store,))
 assert math.isclose(sd,math.sqrt(sq))
 items=[]
 def n(domain,prompt,ans,why,precision=0,critical=False):items.append(dict(domain=domain,prompt=prompt,type='number',answer=round(ans,precision),precision=precision,why=why,critical=critical))
 def mc(domain,prompt,opts,correct,why,critical=False):items.append(dict(domain=domain,prompt=prompt,type='choice',options=opts,answer=correct,why=why,critical=critical))
 n(0,f'На сколько процентов изменилась выручка {name} в М2 относительно М1?',100*(y-x)/x,f'({y} − {x}) / {x} × 100.',2)
 n(0,f'Какова общая валовая маржинальность {name}, М2, в процентах?',100*gp/y,f'Сумма валовой прибыли {gp} / выручка {y} × 100.',2)
 mc(0,'Почему нельзя просто усреднить проценты маржи четырёх товаров?',['У товаров разная выручка, поэтому общий процент взвешен по выручке.','Всегда нужно усреднять проценты без весов.','Потому что проценты нельзя складывать ни в каких задачах.','Маржа равна выручке, делённой на количество.'],0,'Доля = сумма прибыли / сумма выручки; это взвешенное среднее с весом выручки.',True)
 n(1,f'В Excel посчитай суммарный план выручки {name}, М2, в рублях. Данные в столбце O, месяц B, магазин C.',plan,f'=СУММЕСЛИМН(O2:O33;B2:B33;2;C2:C33;"{store}") → {plan}.')
 mc(1,'Как посчитать суммарную выручку по всем 32 строкам, если количество в H, цена в I?',['=СУММ(H2:H33)*СУММ(I2:I33)','=СУММПРОИЗВ(H2:H33;I2:I33)','=СУММ(H2:I33)','=СРЗНАЧ(H2:H33)*СРЗНАЧ(I2:I33)'],1,'СУММПРОИЗВ сначала перемножает значения одной строки, затем складывает.')
 mc(1,'Формулу =H2*$T$1 копируют вниз на строку 3. Что получается?',['=H2*$T$2','=H3*$T$2','=H3*$T$1','=H2*$T$1'],2,'H2 — относительная ссылка, $T$1 — абсолютная.')
 n(2,f'SQL: получи валовую прибыль категории «{cat}», {store}, М2. В рублях.',catProfit,f'SUM(m.qty*(m.price-m.cost)) после JOIN d2d4_product p ON m.sku=p.sku и фильтров store={store}, period=2, p.category={cat}.')
 mc(2,'Нужно оставить только магазины с суммарной выручкой > 40 000 ₽ за М2. Где применять два условия?',['Оба в WHERE.','period=2 в HAVING, сумма в WHERE.','Оба в SELECT.','period=2 в WHERE, SUM(qty*price)>40000 в HAVING после GROUP BY store.'],3,'WHERE фильтрует строки, HAVING — уже сгруппированные результаты.')
 mc(2,'JOIN по sku слабо уникального справочника дал по две копии каждой строки. Что делать?',['Проверить уникальность ключа, кратность и устранить причину до агрегации.','Разделить любую сумму пополам и считать это универсальным решением.','Использовать DISTINCT независимо от смысла данных.','Суммировать как есть: SQL сам исправит.'],0,'Нужно проверить зерно и кратность. DISTINCT и деление не являются общим исправлением.',True)
 n(3,f'Найди медиану qty четырёх товаров {store}, М2, шт.',median,'Отсортируй четыре количества; медиана — среднее двух центральных.',1)
 n(3,f'Найди стандартное отклонение qty этих четырёх товаров как всей рассматриваемой совокупности, делитель n=4.',sd,'√(Σ(x−среднее)² / 4). В NumPy это np.std(x, ddof=0).',2)
 mc(3,'В Python filtered — список словарей с числовыми qty, price. Как получить общую выручку?',['sum(r["qty"] for r in filtered) * sum(r["price"] for r in filtered)','sum(r["qty"] * r["price"] for r in filtered)','len(filtered) * sum(r["price"] for r in filtered)','sum(r["qty"] + r["price"] for r in filtered)'],1,'Сначала произведение на строке, затем сумма.')
 mc(4,'DAX: какая мера корректно вычисляет валовую прибыль по строкам факта d2d4?',['SUM(d2d4[qty])*(SUM(d2d4[price])-SUM(d2d4[cost]))','AVERAGE(d2d4[price])-AVERAGE(d2d4[cost])','SUMX(d2d4, d2d4[qty]*(d2d4[price]-d2d4[cost]))','COUNTROWS(d2d4)'],2,'SUMX вычисляет выражение для каждой видимой строки и суммирует результат.')
 n(4,f'В плоской модели d2d4 с фильтрами {store}, М2, категория «{cat}» чему равна мера Выручка = SUMX(d2d4,d2d4[qty]*d2d4[price])?',catRev,f'Сумма выручки двух отобранных SKU = {catRev} ₽.')
 mc(4,'В плоской таблице d2d4 активны только фильтры period=2 и store='+store+'. Что вернёт CALCULATE([Выручка], REMOVEFILTERS(d2d4[store]))?',[f'{y} ₽ — выбранный магазин.',f'{company} ₽ — все магазины в М2.','Выручку обоих месяцев всех магазинов.','Всегда 0.'],1,'Снимается фильтр store, но сохраняется period=2.',True)
 n(5,f'{product}, {store}, М2. Следующий период: сценарный спрос {demand} шт., целевой конечный запас {reserve} шт., одна поставка до начала продаж, прочих движений нет. Минимальный заказ, шт.?',max(0,demand+reserve-r['closing']),f'МАКС(0; {demand}+{reserve}−{r["closing"]}).')
 n(5,f'{product}, {store}, М2. Скидка {discount} ₽/шт., себестоимость постоянна. Минимум целых продаж для сохранения исходной валовой прибыли, шт.?',math.ceil(old/unit),f'Округление вверх {old}/{unit}. Объём — порог, не прогноз.')
 mc(5,'В сценарии акции введён ожидаемый прирост продаж 25 шт. Можно ли утверждать, что акция вызвала этот прирост?',['Да, если арифметика совпала.','Да, если выросла выручка.','Да, если прошлый месяц был хуже.','Нет: нужен обоснованный контрфактический сценарий/эксперимент, а здесь прирост задан.'],3,'Сценарное предположение не является наблюдаемым причинным эффектом.',True)
 assert len(items)==18
 # Variants differ even conceptual answer order, no clue from option lengths if possible.
 if v=='B':
  for t in items:
   if t['type']=='choice':t['options']=t['options'][1:]+t['options'][:1];t['answer']=(t['answer']-1)%len(t['options'])
 return dict(id=v,store=store,name=name,category=cat,sku=sku,items=items,controls={'rev1':x,'rev2':y,'profit1':gp1,'margin1':round(100*gp1/x,2),'profit2':gp,'margin':round(100*gp/y,2),'categoryRevenue':catRev,'categoryProfit':catProfit,'plan':plan},practical=f'Подготовь краткую записку по {name}: сравни М1 и М2, вычисли выручку, валовую прибыль, маржинальность; отдельно проверь категорию «{cat}» за М2. Разбери один возможный управленческий ход и его ограничения.')
out={'rows':rows,'variants':[build('A','S2','P3',15,90,12),build('B','S3','P4',25,105,18)],'csv':(root/'d2d4.csv').read_text(encoding='utf-8-sig')}
assert json.loads(__import__('re').search(r'<script id="data" type="application/json">(.*?)</script>',Path('modules/BAZA_D2D4_Attestation.html').read_text(),__import__('re').S).group(1))==out
print('2 variants, 36 questions, independent database checks for numerical aggregates.')
for v in out['variants']:print(v['id'],v['controls'])
