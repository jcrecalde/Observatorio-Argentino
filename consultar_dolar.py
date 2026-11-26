import os
import psycopg 
from configuracion import DATABASE_URL

with psycopg.connect(DATABASE_URL) as conn:
    filas = conn.execute("""
        SELECT mes, promedio_ars_por_usd, variacion_pct
        FROM dolar_mayorista_mensual
        WHERE mes BETWEEN DATE '2026-09-01' AND DATE '2026-10-01'
        ORDER BY mes
    """).fetchall()

for mes, promedio, variacion in filas:
    print(mes, promedio, variacion)