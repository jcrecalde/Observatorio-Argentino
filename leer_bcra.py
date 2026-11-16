"""Lee y valida una página del dólar mayorista del BCRA."""

import json
import sys
from datetime import date
from decimal import Decimal
from urllib.error import URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen


SERIES_ID = 5
ENDPOINT = f"https://api.bcra.gob.ar/estadisticas/v4.0/monetarias/{SERIES_ID}"
PAGE_SIZE = 100
PAGE_OFFSET = 5
START_DATE = date(2026, 10, 1)
END_DATE = date(2026, 10, 31)


def parse_page(
    payload: dict, start_date: date, end_date: date, offset: int
) -> tuple[int, list[tuple[date, Decimal]]]:
    if payload["status"] != 200:
        raise ValueError("El BCRA informó un error en el JSON.")

    page = payload["metadata"]["resultset"]
    if page["offset"] != offset or page["limit"] != PAGE_SIZE:
        raise ValueError(
            f"Se pidió offset={offset} y limit={PAGE_SIZE}. "
            f"El BCRA devolvió offset={page['offset']} y limit={page['limit']}."
        )

    (series,) = payload["results"]
    if series["idVariable"] != SERIES_ID:
        raise ValueError("El BCRA devolvió otra serie.")

    total = page["count"]
    rows = series["detalle"]
    if type(total) is not int or total < 0:
        raise ValueError("El total informado por el BCRA es inválido.")
    remaining = max(total - offset, 0)
    expected_rows = min(remaining, PAGE_SIZE)
    if not isinstance(rows, list) or len(rows) != expected_rows:
        raise ValueError("La cantidad de filas de la página es incorrecta.")

    observations = []
    seen_dates = set()
    for row in rows:
        raw_date = row["fecha"]
        observed_on = date.fromisoformat(raw_date)
        if observed_on.isoformat() != raw_date or not (
            start_date <= observed_on <= end_date
        ):
            raise ValueError(f"Fecha inválida para el rango solicitado: {raw_date}")
        if observed_on in seen_dates:
            raise ValueError(f"Fecha repetida: {raw_date}")

        raw_value = row["valor"]
        if type(raw_value) not in (int, Decimal):
            raise ValueError(f"Valor no numérico para {raw_date}.")
        value = Decimal(raw_value)
        if not value.is_finite() or value <= 0:
            raise ValueError(f"Cotización inválida para {raw_date}.")

        seen_dates.add(observed_on)
        observations.append((observed_on, value))

    return total, observations


def fetch_page(
    start_date: date, end_date: date, offset: int
) -> tuple[int, list[tuple[date, Decimal]]]:
    if start_date > end_date:
        raise ValueError("La fecha inicial debe ser igual o anterior a la final.")
    if offset < 0:
        raise ValueError("El offset debe ser cero o mayor.")

    query = urlencode({
        "desde": start_date.isoformat(),
        "hasta": end_date.isoformat(),
        "limit": PAGE_SIZE,
        "offset": offset,
    })
    request = Request(
        f"{ENDPOINT}?{query}",
        headers={
            "Accept": "application/json",
            "User-Agent": "ObservatorioEconomicoArgentino/0.1",
        },
    )
    with urlopen(request, timeout=15) as response:
        if response.status != 200:
            raise ValueError(f"Estado HTTP inesperado: {response.status}")
        payload = json.load(response, parse_float=Decimal)

    return parse_page(payload, start_date, end_date, offset)


def main() -> int:
    try:
        total, observations = fetch_page(START_DATE, END_DATE, PAGE_OFFSET)
    except (URLError, TimeoutError, KeyError, TypeError, ValueError) as error:
        print(f"Error al leer la página del BCRA: {error}", file=sys.stderr)
        return 1

    print(f"Página solicitada: limit={PAGE_SIZE}, offset={PAGE_OFFSET}")
    print(f"Total informado por el BCRA: {total}")
    print(f"Filas validadas en esta página: {len(observations)}")
    if observations:
        observed_on, value = observations[0]
        print(f"Primera cotización: {observed_on} | {value:f} ARS/USD")
    return 0


if __name__ == "__main__":
    sys.exit(main())
