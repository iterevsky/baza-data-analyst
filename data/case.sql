SELECT COUNT(*) AS rows, SUM(m.qty*m.price) AS revenue, SUM(m.qty*m.cost) AS cogs,
       SUM(m.qty*(m.price-m.cost)) AS profit,
       100.0*SUM(m.qty*(m.price-m.cost))/NULLIF(SUM(m.qty*m.price),0) AS margin_pct
FROM d2d4_monthly AS m
JOIN d2d4_product AS p ON m.sku=p.sku
JOIN d2d4_store AS s ON m.store=s.store
WHERE m.period=2 AND s.store='S2' AND p.category='Еда';