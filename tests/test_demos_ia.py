import json

from demos_ia import leer_demos_aprobadas


def test_no_publica_ejemplos_pendientes(tmp_path):
    archivo = tmp_path / "pendiente.json"
    archivo.write_text(
        json.dumps({"revision": "pendiente"}),
        encoding="utf-8",
    )

    assert leer_demos_aprobadas(tmp_path) == []


def test_publica_aprobados_sin_exponer_contexto_completo(tmp_path):
    documento = {
        "revision": "aprobada",
        "pregunta": "¿Qué datos están disponibles?",
        "respuesta": "Respuesta de prueba.",
        "tipo_respuesta": "parcial",
        "proveedor": "Google Gemini",
        "modelo": "modelo_de_prueba",
        "generado_en": "2026-12-11T00:00:00+00:00",
        "contexto": {
            "periodo": {
                "desde": "2026-10-01",
                "hasta": "2026-11-01",
            },
            "informacion_adicional": "Contenido interno de prueba.",
        },
        "fuentes": [],
    }

    archivo = tmp_path / "ejemplo.json"
    archivo.write_text(
        json.dumps(documento),
        encoding="utf-8",
    )

    resultados = leer_demos_aprobadas(tmp_path)

    assert len(resultados) == 1
    assert resultados[0]["id"] == "ejemplo"
    assert resultados[0]["respuesta"] == "Respuesta de prueba."
    assert resultados[0]["periodo"] == documento["contexto"]["periodo"]
    assert "contexto" not in resultados[0]