import json
from pathlib import Path


CARPETA_DEMOS = Path(__file__).resolve().parent / "demo_ia"


def leer_demos_aprobadas(carpeta: Path = CARPETA_DEMOS) -> list[dict]:
    ejemplos = []

    for archivo in sorted(carpeta.glob("*.json")):
        documento = json.loads(
            archivo.read_text(encoding="utf-8")
        )

        if documento.get("revision") != "aprobada":
            continue

        ejemplos.append(
            {
                "id": archivo.stem,
                "pregunta": documento["pregunta"],
                "respuesta": documento["respuesta"],
                "tipo_respuesta": documento["tipo_respuesta"],
                "proveedor": documento["proveedor"],
                "modelo": documento["modelo"],
                "generado_en": documento["generado_en"],
                "periodo": documento["contexto"]["periodo"],
                "fuentes": documento["fuentes"],
            }
        )

    return ejemplos