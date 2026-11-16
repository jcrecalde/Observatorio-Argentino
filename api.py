import os
from datetime import date

import psycopg
from fastapi import FastAPI, HTTPException
from psycopg.rows import dict_row

app = FastAPI(title="Observatorio Económico Argentino")


@app.get("/dolar-mayorista/mensual")
def consultar_dolar(desde: date, hasta: date):
    if desde > hasta:
        raise HTTPException(
            status_code=422,
            detail="La fecha desde debe ser anterior o igual a hasta.",
        )

    with psycopg.connect(os.environ["DATABASE_URL"], row_factory=dict_row) as conn:
        return conn.execute(
            """
            SELECT mes, cotizaciones, promedio_ars_por_usd, variacion_pct
            FROM dolar_mayorista_mensual
            WHERE mes BETWEEN %s AND %s
            ORDER BY mes
            """,
            (desde.replace(day=1), hasta.replace(day=1)),
        ).fetchall() 



@app.get("/indicadores/mensual")
def consultar_indicadores(desde: date, hasta: date):
    if desde > hasta:
        raise HTTPException(
            status_code=422,
            detail="La fecha desde debe ser anterior o igual a hasta.",
        )

    with psycopg.connect(os.environ["DATABASE_URL"], row_factory=dict_row) as conn:
        return conn.execute(
            """
            SELECT
                dolar.mes,
                dolar.variacion_pct AS variacion_dolar_pct,
                ipc.inflacion_pct
            FROM dolar_mayorista_mensual AS dolar
            LEFT JOIN ipc_nacional AS ipc
                ON dolar.mes = ipc.mes
            WHERE dolar.mes BETWEEN %s AND %s
            ORDER BY dolar.mes
            """,
            (desde.replace(day=1), hasta.replace(day=1)),
        ).fetchall()