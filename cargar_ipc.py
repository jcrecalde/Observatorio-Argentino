import os 

import psycopg 

from leer_ipc import leer_ipc_nacional 

def main(): 
    observaciones = leer_ipc_nacional() 
    if not observaciones: 
        raise ValueError("El CSV no devolvió observaciones del IPC nacional.") 


    with psycopg.connect(os.environ["DATABASE_URL"]) as conn: 
        with conn.cursor() as cur: 
             cur.executemany(
                """
                INSERT INTO ipc_nacional (mes, indice, inflacion_pct)
                VALUES (%s, %s, %s)
                ON CONFLICT (mes) DO UPDATE
                SET indice = EXCLUDED.indice,
                    inflacion_pct = EXCLUDED.inflacion_pct
                """,
                observaciones,
            ) 

        print(f"Meses del IPC procesados: {len(observaciones)}") 



if __name__ == "__main__": 
    main()
