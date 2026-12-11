import os
from pathlib import Path

from dotenv import load_dotenv
from google import genai
from google.genai import types


def main() -> int:
    archivo_env = Path(__file__).resolve().with_name(".env")
    load_dotenv(archivo_env)

    clave = os.getenv("GEMINI_API_KEY")
    modelo = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite")

    if not clave:
        print("Falta configurar GEMINI_API_KEY en el archivo .env.")
        return 1

    print(f"Consultar modelo: {modelo}", flush=True)

    with genai.Client(
        api_key=clave,
        http_options=types.HttpOptions(
            timeout=30_000,
            retry_options=types.HttpRetryOptions(attempts=1),
        ),
    ) as cliente:
        respuesta = cliente.interactions.create(
            model=modelo,
            input=(
                "Respondé en español, en dos oraciones: "
                "¿qué mide el Índice de Precios al Consumidor?"
            ),
            generation_config={
                "max_output_tokens": 512,
            },
            store=False,
        )

    texto = respuesta.output_text

    if not texto:
        print("El modelo no devolvió una respuesta de texto.")
        return 1

    print("\nRespuesta de Gemini:")
    print(texto)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())