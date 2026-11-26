import os
import sys

import psycopg

from leer_ipc import leer_ipc_nacional
from registro_cargas import registrar_fin, registrar_inicio 

from configuracion import DATABASE_URL

 
def main():
    conexion = DATABASE_URL
    run_id = registrar_inicio("indec")

    try:
        observaciones = leer_ipc_nacional()
        if not observaciones:
            raise ValueError("El CSV no devolvió observaciones del IPC nacional.")

        with psycopg.connect(conexion) as conn:
            with conn.cursor() as cur:
                cur.executemany(
                    """
                    INSERT INTO public.ipc_nacional (mes, indice, inflacion_pct)
                    VALUES (%s, %s, %s)
                    ON CONFLICT (mes) DO UPDATE
                    SET indice = EXCLUDED.indice,
                        inflacion_pct = EXCLUDED.inflacion_pct
                    """,
                    observaciones,
                )

            registrar_fin(conn, run_id, "exitosa", filas=len(observaciones))

    except Exception as error:
        try:
            with psycopg.connect(conexion) as conn:
                registrar_fin(conn, run_id, "fallida", error=str(error))
        except psycopg.Error as error_registro:
            print(f"Error al registrar la falla: {error_registro}", file=sys.stderr)
        raise

    print(f"Meses del IPC procesados: {len(observaciones)}")


if __name__ == "__main__":
    main()