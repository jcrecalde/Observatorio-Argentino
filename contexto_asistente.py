from datetime import date

from resumen_indicadores import construir_resumen_mensual


def construir_contexto(
    desde: date,
    hasta: date,
    filas: list[dict],
    conceptos: list[dict],
) -> dict:
    inicio = desde.replace(day=1)
    fin = hasta.replace(day=1)

    resumenes = [
        construir_resumen_mensual(fila)
        for fila in filas
    ]

    meses_disponibles = {fila["mes"] for fila in filas}
    meses_faltantes = []
    mes = inicio

    while mes <= fin:
        if mes not in meses_disponibles:
            meses_faltantes.append(mes)

        if mes == fin:
            break

        if mes.month == 12:
            mes = date(mes.year + 1, 1, 1)
        else:
            mes = mes.replace(month=mes.month + 1)

    advertencias = []

    if not filas:
        advertencias.append(
            "No hay indicadores del dólar mayorista disponibles "
            "en la base para este período."
        )
    elif meses_faltantes:
        advertencias.append(
            "Hay meses del período sin datos del dólar mayorista "
            "en la base. La cobertura del período está incompleta."
        )

    if any(fila["inflacion_pct"] is None for fila in filas):
        advertencias.append(
            "Hay meses consultados sin IPC disponible en la base. "
            "Un dato faltante no debe interpretarse como cero."
        )

    if any(fila["variacion_dolar_pct"] is None for fila in filas):
        advertencias.append(
            "Hay meses sin variación mensual del dólar disponible. "
            "No se puede calcular su diferencia respecto de la inflación."
        )

    if any(fila["mes_en_curso"] for fila in filas):
        advertencias.append(
            "El período incluye un mes en curso. El promedio del dólar "
            "y su variación pueden cambiar con nuevas cotizaciones."
        )

    return {
        "periodo": {
            "desde": inicio,
            "hasta": fin,
        },
        "resumenes": resumenes,
        "conceptos": conceptos,
        "cobertura": {
            "meses_con_datos_bcra": len(filas),
            "meses_sin_datos_bcra": meses_faltantes,
        },
        "advertencias": advertencias,
    }