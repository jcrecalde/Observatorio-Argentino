import sys 

import psycopg 

from configuracion import DATABASE_URL 


CONSULTAR_MESES_FALTANTES = """ 
WITH limites AS (
    SELECT
        date_trunc('month', MIN(fecha))::date AS desde,
        date_trunc('month', MAX(fecha))::date AS hasta
    FROM public.observaciones_bcra
    WHERE serie_id = 5
),
meses_esperados AS (
    SELECT
        generate_series(
            desde::timestamp,
            hasta::timestamp,
            INTERVAL '1 month'
        )::date AS mes
    FROM limites
)
SELECT
    esperado.mes
FROM meses_esperados AS esperado
LEFT JOIN public.dolar_mayorista_mensual AS dolar
    ON esperado.mes = dolar.mes
WHERE dolar.mes IS NULL
ORDER BY esperado.mes;
""" 


def main() -> int: 
    try: 
        with psycopg.connect(DATABASE_URL) as conn: 
            fila = conn.execute( 
                """  
                SELECT COUNT(*)
                FROM public.observaciones_bcra
                WHERE serie_id = 5;
                """
            ).fetchone() 

            if fila[0] == 0: 
                print("Control fallido: no hay cotizaciones del BCRA") 
                return 1 

            meses_faltantes= conn.execute( 
                CONSULTAR_MESES_FALTANTES
            ).fetchall() 

    except psycopg.Error as error: 
        print(f"No se pudo realizar el control: {error}", file=sys.stderr) 


    if meses_faltantes: 
        print("Control fallido: hay meses sin cotizaciones.") 

        for fila in meses_faltantes: 
            print(f"Mes faltante: {fila[0]}") 

        return 1 

    print("Control correcto: hay cotizaciones del BCRA.") 
    print("No hay meses enteros faltantes entre el primero y el último.") 
    return 0 


if __name__ == "__main__": 
    sys.exit(main())