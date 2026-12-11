import os
from datetime import date

import psycopg
from fastapi import FastAPI, HTTPException, Query
from psycopg.rows import dict_row 
from configuracion import DATABASE_URL 
from glosario import buscar_glosario, leer_glosario
from resumen_indicadores import construir_resumen_mensual 
from contexto_asistente import construir_contexto 
from demos_ia import leer_demos_aprobadas

app = FastAPI(title="Observatorio Económico Argentino")


@app.get("/dolar-mayorista/mensual")
def consultar_dolar(desde: date, hasta: date):
    if desde > hasta:
        raise HTTPException(
            status_code=422,
            detail="La fecha desde debe ser anterior o igual a hasta.",
        )

    with psycopg.connect(DATABASE_URL, row_factory=dict_row) as conn:
        return conn.execute(
            """
            SELECT mes, cotizaciones, promedio_ars_por_usd, variacion_pct
            FROM dolar_mayorista_mensual
            WHERE mes BETWEEN %s AND %s
            ORDER BY mes
            """,
            (desde.replace(day=1), hasta.replace(day=1)),
        ).fetchall() 



def obtener_indicadores(desde: date, hasta: date):
    if desde > hasta:
        raise HTTPException(
            status_code=422,
            detail="La fecha desde debe ser anterior o igual a hasta.",
        )

    with psycopg.connect(DATABASE_URL, row_factory=dict_row) as conn:
        return conn.execute(
            """
            SELECT
                dolar.mes,
                dolar.variacion_pct AS variacion_dolar_pct,
                ipc.inflacion_pct,
                dolar.mes = date_trunc(
                    'month',
                    CURRENT_TIMESTAMP AT TIME ZONE 'America/Argentina/Buenos_Aires'
                )::date AS mes_en_curso
            FROM dolar_mayorista_mensual AS dolar
            LEFT JOIN ipc_nacional AS ipc
                ON dolar.mes = ipc.mes
            WHERE dolar.mes BETWEEN %s AND %s
            ORDER BY dolar.mes
            """,
            (desde.replace(day=1), hasta.replace(day=1)),
        ).fetchall() 



@app.get("/indicadores/estado")
def consultar_estado():
    with psycopg.connect(
        DATABASE_URL,
        row_factory=dict_row,
    ) as conn:
        filas = conn.execute(
            """
            WITH cobertura AS (
                SELECT
                    'bcra' AS fuente,
                    MAX(fecha) AS datos_hasta
                FROM public.observaciones_bcra
                WHERE serie_id = 5

                UNION ALL

                SELECT
                    'indec' AS fuente,
                    MAX(mes) AS datos_hasta
                FROM public.ipc_nacional
            ),
            ultimas_cargas AS (
                SELECT
                    fuente,
                    MAX(finalizada_en) AS ultima_carga_exitosa
                FROM public.ingestion_runs
                WHERE estado = 'exitosa'
                GROUP BY fuente
            )
            SELECT
                cobertura.fuente,
                cobertura.datos_hasta,
                ultimas_cargas.ultima_carga_exitosa
            FROM cobertura
            LEFT JOIN ultimas_cargas
                ON cobertura.fuente = ultimas_cargas.fuente
            ORDER BY cobertura.fuente
            """
        ).fetchall()

    return filas 


@app.get("/indicadores/glosario")
def consultar_glosario(q: str = Query(default="", max_length=100)):
    return buscar_glosario(q)


@app.get("/indicadores/mensual")
def consultar_indicadores(desde: date, hasta: date):
    return obtener_indicadores(desde, hasta)


@app.get("/indicadores/resumen")
def consultar_resumen(desde: date, hasta: date):
    filas = obtener_indicadores(desde, hasta)

    return [
        construir_resumen_mensual(fila)
        for fila in filas
    ] 



@app.get("/indicadores/contexto")
def consultar_contexto(desde: date, hasta: date):
    cantidad_meses = (
        (hasta.year - desde.year) * 12
        + hasta.month
        - desde.month
        + 1
    )

    if cantidad_meses > 12:
        raise HTTPException(
            status_code=422,
            detail="El contexto admite hasta 12 meses por consulta.",
        )

    filas = obtener_indicadores(desde, hasta)
    conceptos = leer_glosario()

    return construir_contexto(
        desde=desde,
        hasta=hasta,
        filas=filas,
        conceptos=conceptos,
    ) 


@app.get("/indicadores/demo-ia")
def consultar_demo_ia():
    return leer_demos_aprobadas()