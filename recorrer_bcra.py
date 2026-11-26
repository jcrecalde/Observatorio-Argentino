"""Recorre todas las páginas del dólar mayorista para un rango de fechas."""

import sys 
import os 
from datetime import date
from decimal import Decimal
from urllib.error import URLError 
from registro_cargas import registrar_inicio, registrar_fin 
from configuracion import DATABASE_URL

import psycopg 
import argparse

import leer_bcra


def fetch_all_pages(start_date: date, end_date: date) -> list[tuple[date, Decimal]]:
    total, observations = leer_bcra.fetch_page(start_date, end_date, offset=0)
    page_size = leer_bcra.PAGE_SIZE
    print(f"Total informado por el BCRA: {total}")
    print(f"offset=0 | filas={len(observations)}")

    for offset in range(page_size, total, page_size):
        page_total, page_rows = leer_bcra.fetch_page(start_date, end_date, offset)
        if page_total != total:
            raise ValueError(f"El total cambió de {total} a {page_total} en offset={offset}.")

        observations.extend(page_rows)
        print(f"offset={offset} | filas={len(page_rows)}")

    if len({observed_on for observed_on, _ in observations}) != total:
        raise ValueError("La descarga tiene fechas repetidas o está incompleta.")

    return observations 




def save_observations(observations, run_id=None):

    rows = [(leer_bcra.SERIES_ID, fecha, valor) for fecha, valor in observations] 

    with psycopg.connect(DATABASE_URL) as conn:
        with conn.cursor() as cur:
            cur.executemany(
                """
                INSERT INTO observaciones_bcra (serie_id, fecha, valor)
                VALUES (%s, %s, %s)
                ON CONFLICT (serie_id, fecha) DO UPDATE
                SET valor = EXCLUDED.valor
                WHERE observaciones_bcra.valor <> EXCLUDED.valor
                """,
                rows,
            )  

        if run_id is not None:
            registrar_fin(conn, run_id, "exitosa", filas=len(observations))


parser = argparse.ArgumentParser(description="Carga cotizaciones del BCRA") 
parser.add_argument("--desde", type=date.fromisoformat, default=leer_bcra.START_DATE) 
parser.add_argument("--hasta", type=date.fromisoformat, default=leer_bcra.END_DATE) 
args = parser.parse_args()



def main() -> int:
    run_id = None

    try:
        run_id = registrar_inicio("bcra", args.desde, args.hasta)
        observations = fetch_all_pages(args.desde, args.hasta)
        save_observations(observations, run_id)
    except (URLError, TimeoutError, KeyError, TypeError, ValueError, psycopg.Error) as error:
        print(f"Error en la carga del BCRA: {error}", file=sys.stderr)

        if run_id is not None:
            try:
                with psycopg.connect(DATABASE_URL) as conn:
                    registrar_fin(conn, run_id, "fallida", error=str(error))
            except psycopg.Error as error_registro:
                print(f"Error al registrar la falla: {error_registro}", file=sys.stderr)

        return 1

    print(f"Cotizaciones procesadas: {len(observations)}")
    return 0

if __name__ == "__main__": 
    sys.exit(main())