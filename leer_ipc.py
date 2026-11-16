import csv
import io
from datetime import date
from decimal import Decimal
from urllib.request import urlopen

URL = "https://www.indec.gob.ar/ftp/cuadros/economia/serie_ipc_divisiones.csv"


def leer_ipc_nacional():
    with urlopen(URL, timeout=20) as respuesta:
        contenido = respuesta.read().decode("cp1252")

    filas = csv.DictReader(io.StringIO(contenido), delimiter=";")
    observaciones = []

    for fila in filas:
        if fila["Codigo"] != "0" or fila["Region"] != "Nacional":
            continue

        periodo = fila["Periodo"]
        mes = date(int(periodo[:4]), int(periodo[4:]), 1)
        indice = Decimal(fila["Indice_IPC"].replace(",", "."))

        variacion = fila["v_m_IPC"]
        inflacion_pct = None if variacion == "NA" else Decimal(variacion.replace(",", "."))

        observaciones.append((mes, indice, inflacion_pct))

    return sorted(observaciones, key=lambda fila: fila[0])


if __name__ == "__main__":
    for mes, indice, inflacion_pct in leer_ipc_nacional():
        if date(2026, 8, 1) <= mes <= date(2026, 10, 1):
            print(mes, indice, inflacion_pct)