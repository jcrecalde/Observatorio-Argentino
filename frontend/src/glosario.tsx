import { useEffect, useState } from 'react' 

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

      fetch(`/indicadores/glosario?${parametros}`, {
        signal: controlador.signal,
      })

      .then((respuesta) => {
        if (!respuesta.ok) {
          throw new Error(`HTTP ${respuesta.status}`)
        }

        return respuesta.json()
      })
      .then((resultado: Concepto[]) => {
        if (!controlador.signal.aborted) {
          setConceptos(resultado)
        }
      })
      .catch(() => {
        if (!controlador.signal.aborted) {
          setError(true)
        }
      })

    return () => controlador.abort()
  }, [consulta])

  return (
    <section
      aria-labelledby="titulo-glosario"
      style={{ marginTop: 32, textAlign: 'left' }}
    > 
    <h2 id="titulo-glosario">Guía de indicadores</h2>
    <p>Definiciones, ejemplos y fuentes para entender los datos.</p>

      <form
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
        <label htmlFor="busqueda-glosario">
          Buscar concepto{' '}
        </label>

        <input
          id="busqueda-glosario"
          name="q"
          type="search"
          maxLength={100}
          placeholder="Por ejemplo: inflación"
        />{' '}

        <button type="submit">Buscar</button>{' '}
        <button type="reset">Ver todos</button>
      </form>
  
      {error && (
        <p role="alert">No se pudo cargar la guía de indicadores.</p>
      )}

      {!error && conceptos === null && (
        <p role="status">Cargando conceptos…</p>
      )}

      {conceptos?.length === 0 && (
        <p role="status">
          {consulta.q
            ? 'No se encontraron conceptos para esa búsqueda.'
            : 'Todavía no hay conceptos disponibles.'}
        </p>
      )} 

      {conceptos?.map((concepto) => (
        <details
          key={concepto.clave}
          style={{
            padding: '12px 0',
            borderBottom: '1px solid #64748b',
          }}
        >
          <summary style={{ cursor: 'pointer', fontWeight: 600 }}>
            {concepto.nombre}
          </summary>

          <p>{concepto.definicion}</p>

          <p>
            <strong>Unidad:</strong> {concepto.unidad}
          </p>

          {concepto.formula && (
            <p>
              <strong>Fórmula:</strong> {concepto.formula}
            </p>
          )}

          <p>
            <strong>Ejemplo:</strong> {concepto.ejemplo}
          </p>

          <p>
            <a
              href={concepto.fuente.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              {concepto.fuente.organismo} · {concepto.fuente.documento}
            </a>
          </p>

          <p>
            <small>
              {concepto.fuente.version}
              {' · '}
              {concepto.fuente.seccion}
            </small>
          </p>
        </details>
      ))}
    </section>
  )
}