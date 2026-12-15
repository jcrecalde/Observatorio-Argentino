import { useEffect, useState } from 'react'
import Icono from './iconos'

type Concepto = {
  clave: string
  nombre: string
  definicion: string
  unidad: string
  formula: string | null
  ejemplo: string
  fuente: {
    organismo: string
    documento: string
    version: string
    seccion: string
    url: string
  }
}

export default function Glosario() {
  const [conceptos, setConceptos] = useState<Concepto[] | null>(null)
  const [error, setError] = useState(false)
  const [consulta, setConsulta] = useState({ q: '' })

  useEffect(() => {
    const controlador = new AbortController()
    const parametros = new URLSearchParams({ q: consulta.q })
    fetch(`/indicadores/glosario?${parametros}`, { signal: controlador.signal })
      .then((respuesta) => {
        if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`)
        return respuesta.json()
      })
      .then((resultado: Concepto[]) => {
        if (!controlador.signal.aborted) setConceptos(resultado)
      })
      .catch(() => {
        if (!controlador.signal.aborted) setError(true)
      })
    return () => controlador.abort()
  }, [consulta])

  return (
    <section id="guia" aria-labelledby="titulo-glosario" className="guia">
      <div className="encabezado-seccion">
        <div className="guia-titulo">
          <span className="icono-caja">
            <Icono nombre="libro" width={23} height={23} />
          </span>
          <div>
            <p className="eyebrow">EL CONTEXTO DE CADA INDICADOR</p>
            <h2 id="titulo-glosario">Guía de indicadores</h2>
          </div>
        </div>
        {conceptos && (
          <span className="etiqueta etiqueta-suave" aria-live="polite">
            {conceptos.length}{' '}
            {conceptos.length === 1 ? 'concepto' : 'conceptos'}
          </span>
        )}
      </div>
      <p className="guia-descripcion">
        Definiciones, fórmulas, ejemplos y fuentes para entender lo que estás
        viendo.
      </p>

      <form
        className="buscador-glosario"
        onSubmit={(evento) => {
          evento.preventDefault()
          const campos = new FormData(evento.currentTarget)
          const texto = String(campos.get('q') ?? '').trim()
          setConceptos(null)
          setError(false)
          setConsulta({ q: texto })
        }}
        onReset={() => {
          setConceptos(null)
          setError(false)
          setConsulta({ q: '' })
        }}
      >
        <label className="sr-only" htmlFor="busqueda-glosario">
          Buscar concepto
        </label>
        <div className="campo-busqueda">
          <Icono nombre="buscar" width={18} height={18} />
          <input
            id="busqueda-glosario"
            name="q"
            type="search"
            maxLength={100}
            placeholder="Buscá IPC, inflación, dólar…"
            aria-controls="lista-conceptos"
          />
        </div>
        <button className="boton boton-principal" type="submit">
          Buscar
        </button>
        <button className="boton boton-secundario" type="reset">
          Ver todos
        </button>
      </form>

      {error && (
        <p className="mensaje-estado mensaje-error" role="alert">
          No se pudo cargar la guía de indicadores.
        </p>
      )}
      {!error && conceptos === null && (
        <p className="mensaje-estado" role="status">
          Cargando conceptos…
        </p>
      )}
      {conceptos?.length === 0 && (
        <p className="mensaje-estado" role="status">
          {consulta.q
            ? 'No se encontraron conceptos para esa búsqueda.'
            : 'Todavía no hay conceptos disponibles.'}
        </p>
      )}

      <div id="lista-conceptos" className="conceptos-lista">
        {conceptos?.map((concepto) => (
          <details key={concepto.clave} className="concepto">
            <summary>
              <span className="concepto-nombre">
                <strong>{concepto.nombre}</strong>
                <small>{concepto.unidad}</small>
              </span>
              <Icono nombre="chevron" width={16} height={16} />
            </summary>
            <div className="concepto-cuerpo">
              <div>
                <p className="concepto-definicion">{concepto.definicion}</p>
                <p className="concepto-unidad">
                  <strong>Unidad:</strong> {concepto.unidad}
                </p>
                {concepto.formula && (
                  <div className="concepto-formula">
                    <span>FÓRMULA</span>
                    <code>{concepto.formula}</code>
                  </div>
                )}
                <div className="concepto-ejemplo">
                  <span>EJEMPLO</span>
                  <p>{concepto.ejemplo}</p>
                </div>
              </div>
              <div className="concepto-fuente">
                <span>FUENTE Y METODOLOGÍA</span>
                <a
                  href={concepto.fuente.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span>
                    {concepto.fuente.organismo} · {concepto.fuente.documento}
                  </span>
                  <Icono nombre="externo" width={15} height={15} />
                </a>
                <p>
                  {concepto.fuente.version}
                  <br />
                  {concepto.fuente.seccion}
                </p>
              </div>
            </div>
          </details>
        ))}
      </div>
    </section>
  )
}
