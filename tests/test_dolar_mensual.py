from decimal import Decimal

import psycopg

from configuracion import DATABASE_URL


def test_variacion_usa_promedio_del_mes_anterior():
    with psycopg.connect(
        DATABASE_URL,
        dbname="observatorio_prueba",
    ) as conn:
        with conn.transaction(force_rollback=True):
            conn.execute(
                """
                DELETE FROM public.observaciones_bcra
                WHERE serie_id = 5
                """
            )

            conn.execute(
                """
                INSERT INTO public.observaciones_bcra
                    (serie_id, fecha, valor)
                VALUES
                    (5, DATE '2026-08-03', 100),
                    (5, DATE '2026-08-04', 120),
                    (5, DATE '2026-09-01', 121)
                """
            )

            resultado = conn.execute(
                """
                SELECT promedio_ars_por_usd, variacion_pct
                FROM public.dolar_mayorista_mensual
                WHERE mes = DATE '2026-09-01'
                """
            ).fetchone()

            assert resultado == (
                Decimal("121.00"),
                Decimal("10.00"),
            ) 


def test_variacion_es_nula_si_falta_mes_anterior():
    with psycopg.connect(
        DATABASE_URL,
        dbname="observatorio_prueba",
    ) as conn:
        with conn.transaction(force_rollback=True):
            conn.execute(
                """
                DELETE FROM public.observaciones_bcra
                WHERE serie_id = 5
                """
            )

            conn.execute(
                """
                INSERT INTO public.observaciones_bcra
                    (serie_id, fecha, valor)
                VALUES
                    (5, DATE '2026-08-03', 100),
                    (5, DATE '2026-10-01', 121)
                """
            )

            resultado = conn.execute(
                """
                SELECT variacion_pct
                FROM public.dolar_mayorista_mensual
                WHERE mes = DATE '2026-10-01'
                """
            ).fetchone()

            assert resultado == (None,)