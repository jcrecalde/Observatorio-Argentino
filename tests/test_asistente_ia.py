import json

import pytest

from asistente_ia import validar_pregunta, validar_respuesta
from glosario import leer_glosario


@pytest.fixture
def contexto():
    return {"conceptos": leer_glosario()}


def crear_salida(texto, claves):
    return json.dumps(
        {
            "tipo_respuesta": "completa",
            "respuesta": texto,
            "fuentes_claves": claves,
        }
    )


def test_enlaces_se_obtienen_del_contexto(contexto):
    texto = crear_salida(
        "La inflación mensual compara el IPC con el mes anterior.",
        ["inflacion_mensual"],
    )

    resultado = validar_respuesta(texto, contexto)

    concepto = next(
        concepto
        for concepto in contexto["conceptos"]
        if concepto["clave"] == "inflacion_mensual"
    )

    assert resultado["fuentes"][0]["url"] == concepto["fuente"]["url"]


def test_rechaza_fuentes_desconocidas(contexto):
    texto = crear_salida(
        "Una explicación.",
        ["fuente_inventada"],
    )

    with pytest.raises(ValueError, match="fuente desconocida"):
        validar_respuesta(texto, contexto)


def test_rechaza_enlaces_dentro_de_la_respuesta(contexto):
    texto = crear_salida(
        "Consultá https://ejemplo.com/fuente-inventada",
        [],
    )

    with pytest.raises(ValueError, match="enlaces"):
        validar_respuesta(texto, contexto)


@pytest.mark.parametrize("pregunta", ["", "   ", "x" * 1001])
def test_rechaza_preguntas_invalidas(pregunta):
    with pytest.raises(ValueError):
        validar_pregunta(pregunta)