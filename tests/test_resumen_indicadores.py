from datetime import date
from decimal import Decimal

import pytest

from resumen_indicadores import construir_resumen_mensual


@pytest.mark.parametrize(
    "dolar, inflacion, esperado",
    [
        (Decimal("0.74"), Decimal("2.20"), Decimal("1.46")),
        (Decimal("3.00"), Decimal("2.20"), Decimal("-0.80")),
        (Decimal("0.00"), Decimal("2.20"), Decimal("2.20")),
        (Decimal("0.74"), None, None),
        (None, Decimal("2.20"), None),
    ],
)
def test_diferencia_respeta_signo_cero_y_datos_faltantes(
    dolar, inflacion, esperado
):
    fila = {
        "mes": date(2026, 10, 1),
        "variacion_dolar_pct": dolar,
        "inflacion_pct": inflacion,
        "mes_en_curso": False,
    }

    resultado = construir_resumen_mensual(fila)

    assert resultado["diferencia_inflacion_menos_dolar_pp"] == esperado


def test_resumen_advierte_si_el_mes_esta_en_curso():
    fila = {
        "mes": date(2026, 10, 1),
        "variacion_dolar_pct": Decimal("0.74"),
        "inflacion_pct": None,
        "mes_en_curso": True,
    }

    resultado = construir_resumen_mensual(fila)

    assert resultado["mes_en_curso"] is True
    assert "mes está en curso" in resultado["texto"]