import json 
from pathlib import Path 

ARCHIVO_GLOSARIO = Path(__file__).resolve().parent / "conocimiento" / "glosario.json" 

def leer_glosario() -> dict: 
    contenido = ARCHIVO_GLOSARIO.read_text(encoding="utf-8") 
    conceptos = json.loads(contenido) 
    return conceptos 


def normalizar_texto(texto: str) -> str:
    equivalencias = str.maketrans("áéíóúü", "aeiouu")
    texto = texto.lower().translate(equivalencias)
    return " ".join(texto.split())


def buscar_glosario(busqueda: str) -> list[dict]:
    conceptos = leer_glosario()
    termino = normalizar_texto(busqueda)

    if not termino:
        return conceptos

    resultados = []

    for concepto in conceptos:
        texto = (
            f"{concepto['nombre']} "
            f"{concepto['definicion']} "
            f"{concepto['unidad']}"
        )

        if termino in normalizar_texto(texto):
            resultados.append(concepto)

    return resultados