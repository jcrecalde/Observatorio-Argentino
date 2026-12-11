from datetime import date
from decimal import Decimal

import pytest

from contexto_asistente import construir_contexto


@pytest.mark.parametrize(
    "desde, hasta, meses_esperados",
    [
        (
            date(2026, 10, 1),
            date(2026, 10, 1),
            [date(2026, 10, 1)],
        ),
        (
            date(2026, 12, 1),
            date(2027, 1, 1),
            [date(2026, 12, 1), date(2027, 1, 1)],
        ),
    ],
)
def test_periodo_sin_datos_identifica_todos_los_meses(
    desde, hasta, meses_esperados
):
    resultado = construir_contexto(desde, hasta, [], [])

    assert resultado["resumenes"] == []
    assert resultado["cobertura"]["meses_con_datos_bcra"] == 0
    assert (
        resultado["cobertura"]["meses_sin_datos_bcra"]
        == meses_esperados
    )
    assert resultado["advertencias"]


def test_detecta_mes_intermedio_faltante_e_ipc_ausente():
    filas = [
        {
            "mes": date(2026, 10, 1),
            "variacion_dolar_pct": Decimal("0.74"),
            "inflacion_pct": Decimal("2.20"),
            "mes_en_curso": False,
        },
        {
            "mes": date(2026, 12, 1),
            "variacion_dolar_pct": Decimal("1.00"),
            "inflacion_pct": None,
            "mes_en_curso": True,
        },
    ]

    resultado = construir_contexto(
        date(2026, 10, 1),
        date(2026, 12, 1),
        filas,
        [],
    )

    assert resultado["cobertura"]["meses_sin_datos_bcra"] == [
        date(2026, 11, 1)
    ]
    assert len(resultado["resumenes"]) == 2
    assert resultado["resumenes"][1]["inflacion_pct"] is None
    assert (
        resultado["resumenes"][1]["diferencia_inflacion_menos_dolar_pp"]
        is None
    )
    assert any(
        "sin IPC" in aviso
        for aviso in resultado["advertencias"]
    )