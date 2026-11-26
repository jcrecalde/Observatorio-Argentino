import os

import psycopg 

from configuracion import DATABASE_URL


def registrar_inicio(fuente, desde=None, hasta=None):
    with psycopg.connect(DATABASE_URL) as conn:
        fila = conn.execute(
            """
            INSERT INTO public.ingestion_runs (fuente, desde, hasta, estado)
            VALUES (%s, %s, %s, 'en_curso')
            RETURNING id
            """,
            (fuente, desde, hasta),
        ).fetchone()
        return fila[0]


def registrar_fin(conn, run_id, estado, filas=None, error=None):
    conn.execute(
        """
        UPDATE public.ingestion_runs
        SET estado = %s,
            finalizada_en = now(),
            filas_procesadas = %s,
            error = %s
        WHERE id = %s AND estado = 'en_curso'
        """,
        (estado, filas, error, run_id),
    )