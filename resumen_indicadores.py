from decimal import Decimal 



def formatear_numero(valor: Decimal) -> str:
    return f"{valor:.2f}".replace(".", ",") 


def construir_resumen_mensual(fila: dict) -> dict:
    mes = fila["mes"]
    dolar = fila["variacion_dolar_pct"]
    inflacion = fila["inflacion_pct"]
    mes_en_curso = fila["mes_en_curso"]

    diferencia = None
    partes = [f"Resumen de {mes:%m/%Y}."]

    if dolar is None:
        partes.append(
            "No hay variación mensual del dólar disponible en la base."
        )
    else:
        partes.append(
            "La variación del promedio del dólar mayorista fue del "
            f"{formatear_numero(dolar)} %."
        )

    if inflacion is None:
        partes.append(
            "No hay inflación mensual disponible en la base."
        )
    else:
        partes.append(
            f"La inflación mensual fue del {formatear_numero(inflacion)} %."
        ) 

    if dolar is not None and inflacion is not None: 
        diferencia = (inflacion - dolar).quantize(Decimal("0.01")) 

        partes.append(
            "La diferencia entre la inflación y la variación del dólar "
            f"fue de {formatear_numero(diferencia)} puntos porcentuales."
        ) 

    if mes_en_curso:
        partes.append(
            "El mes está en curso: el promedio del dólar y su variación "
            "pueden cambiar con nuevas cotizaciones."
        ) 

    return { 
        "mes": mes,
        "variacion_dolar_pct": dolar,
        "inflacion_pct": inflacion,
        "mes_en_curso": mes_en_curso,
        "diferencia_inflacion_menos_dolar_pp": diferencia,
        "texto": " ".join(partes),
    }
