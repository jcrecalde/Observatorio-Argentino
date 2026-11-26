CREATE TABLE IF NOT EXISTS public.ingestion_runs
(
    id bigint NOT NULL GENERATED ALWAYS AS IDENTITY ( INCREMENT 1 START 1 MINVALUE 1 MAXVALUE 9223372036854775807 CACHE 1 ),
    fuente text COLLATE pg_catalog."default" NOT NULL,
    desde date,
    hasta date,
    iniciada_en timestamp with time zone NOT NULL DEFAULT now(),
    finalizada_en timestamp with time zone,
    estado text COLLATE pg_catalog."default" NOT NULL,
    filas_procesadas integer,
    error text COLLATE pg_catalog."default",
    CONSTRAINT ingestion_runs_pkey PRIMARY KEY (id)
)

TABLESPACE pg_default;

ALTER TABLE IF EXISTS public.ingestion_runs
    OWNER to postgres;