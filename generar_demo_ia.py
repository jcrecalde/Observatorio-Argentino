import json
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import urlopen

from asistente_ia import generar_respuesta


def main() -> int:
    carpeta_proyecto = Path(__file__).resolve().parent
    archivo_salida = (
        carpeta_proyecto
        / "demo_ia"
        / "comparacion_octubre_noviembre_2026.json"
    )

    if archivo_salida.exists():
        print("El ejemplo ya existe. No se realizará otra consulta a Gemini.")
        print(f"Archivo: {archivo_salida}")
        return 1

    parametros = urlencode(
        {
            "desde": "2026-10-01",
            "hasta": "2026-11-01",
        }
    )

    url = (
        "http://127.0.0.1:8000/indicadores/contexto"
        f"?{parametros}"
    )

    print("Consultar contexto del observatorio", flush=True)

    with urlopen(url, timeout=10) as respuesta:
        contexto = json.load(respuesta)

    if not contexto["resumenes"]:
        print("No hay indicadores para esta comparación.")
        print("No se realizará una consulta a Gemini.")
        return 1

    pregunta = (
        "Compará la variación del dólar mayorista con la inflación "
        "en octubre y noviembre de 2026. "
        "Explicá qué comparaciones permiten los datos disponibles "
        "y mencioná las fuentes pertinentes."
    )

    print("Enviar pregunta y contexto a Gemini", flush=True)
    try:
        resultado = generar_respuesta(pregunta, contexto)
    except Exception as error:
        if getattr(error, "status_code", None) != 503:
            raise

        print(
            "Gemini no está disponible temporalmente "
            "por alta demanda (HTTP 503)."
        )
        print("Esta ejecución terminó sin guardar un ejemplo.")
        print("Podés volver a intentarlo manualmente más tarde.")
        return 1

    documento = {
        "tipo": "demostracion_guardada",
        "revision": "aprobada",
        "generado_en": datetime.now(timezone.utc).isoformat(),
        **resultado,
        "contexto": contexto,
    }

    archivo_salida.parent.mkdir(parents=True, exist_ok=True)
    archivo_salida.write_text(
        json.dumps(documento, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    print("\nRespuesta de Gemini:")
    print(resultado["respuesta"])
    print(f"\nEjemplo guardado en: {archivo_salida}")
    print("Revisión pendiente antes de publicarlo.")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())