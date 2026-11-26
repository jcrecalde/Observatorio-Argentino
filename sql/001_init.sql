-- Observatorio Económico Argentino
-- Ejecutar en Query Tool, conectado a la base observatorio.

BEGIN;

CREATE TABLE IF NOT EXISTS public.observaciones_bcra (
    serie_id INTEGER NOT NULL,
    fecha DATE NOT NULL,
    valor NUMERIC NOT NULL,
    PRIMARY KEY (serie_id, fecha)
);

CREATE TABLE IF NOT EXISTS public.ipc_nacional (
    mes DATE PRIMARY KEY,
    indice NUMERIC NOT NULL,
    inflacion_pct NUMERIC
);

CREATE OR REPLACE VIEW public.dolar_mayorista_mensual AS
WITH mensual AS (
    SELECT
        date_trunc('month', fecha::timestamp with time zone)::date AS mes,
        count(*) AS cotizaciones,
        avg(valor) AS promedio
    FROM public.observaciones_bcra
    WHERE serie_id = 5
    GROUP BY 1
), comparacion AS (
    SELECT
        mes,
        cotizaciones,
        promedio,
        lag(mes) OVER (ORDER BY mes) AS mes_anterior,
        lag(promedio) OVER (ORDER BY mes) AS promedio_anterior
    FROM mensual
)
SELECT
    mes,
    cotizaciones,
    round(promedio, 2) AS promedio_ars_por_usd,
    CASE
        WHEN mes_anterior = (mes - INTERVAL '1 month')::date
        THEN round((promedio / promedio_anterior - 1) * 100, 2)
    END AS variacion_pct
FROM comparacion;

COMMIT;
