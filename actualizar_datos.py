from datetime import date, timedelta

import psycopg

from configuracion import DATABASE_URL 


import subprocess
import sys
from pathlib import Path


def calcular_rango_bcra():
    with psycopg.connect(DATABASE_URL) as conn:
        fila = conn.execute(
            """
            SELECT MAX(fecha)
            FROM public.observaciones_bcra
            WHERE serie_id = 5
            """
        ).fetchone()

    ultima_fecha = fila[0]
    inicio_historico = date(2025, 12, 1)
    hasta = date.today() - timedelta(days=1)

    if ultima_fecha is None:
        desde = inicio_historico
    else:
        desde = max(inicio_historico, ultima_fecha - timedelta(days=7))

    if desde > hasta:
        raise ValueError("El rango calculado comienza después de ayer.")

    return desde, hasta


if __name__ == "__main__":
    carpeta_proyecto = Path(__file__).resolve().parent

    desde, hasta = calcular_rango_bcra()

    print(
        f"Actualizar BCRA desde {desde} hasta {hasta}",
        flush=True,
    )

    resultado_bcra = subprocess.run(
        [
            sys.executable,
            "recorrer_bcra.py",
            "--desde",
            desde.isoformat(),
            "--hasta",
            hasta.isoformat(),
        ],
        cwd=carpeta_proyecto,
    )

    if resultado_bcra.returncode != 0:
        print("La actualización del BCRA falló. Se detiene el proceso.")
        sys.exit(resultado_bcra.returncode) 

    print("Actualizar IPC nacional", flush=True)

    resultado_ipc = subprocess.run(
        [sys.executable, "cargar_ipc.py"],
        cwd=carpeta_proyecto,
    )

    if resultado_ipc.returncode != 0:
        print("La actualización del IPC falló.")
        sys.exit(resultado_ipc.returncode)

    print("Ejecutar control de meses del BCRA", flush=True)

    resultado_control = subprocess.run(
        [sys.executable, "verificar_datos.py"],
        cwd=carpeta_proyecto,
    )

    if resultado_control.returncode != 0:
        print("Las cargas finalizaron, pero el control de datos falló.")
        sys.exit(resultado_control.returncode)

    print("Actualización y control de meses del BCRA completados.")
    sys.exit(0)