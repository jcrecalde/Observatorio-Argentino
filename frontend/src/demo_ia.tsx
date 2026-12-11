import { useEffect, useState } from 'react'

type FuenteDemo = {
  clave: string
  concepto: string
  organismo: string
  documento: string
  url: string
}

type EjemploDemo = {
  id: string
  pregunta: string
  respuesta: string
  tipo_respuesta: string
  proveedor: string
  modelo: string
  generado_en: string
  periodo: {
    desde: string
    hasta: string
  }
  fuentes: FuenteDemo[]
}

const formatoMesDemo = new Intl.DateTimeFormat('es-AR', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})

const formatoFechaDemo = new Intl.DateTimeFormat('es-AR', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'America/Argentina/Buenos_Aires',
})

function mostrarMes(mes: string) {
  return formatoMesDemo.format(new Date(`${mes}T00:00:00Z`))
}

export default function DemoIA() {
  const [ejemplos, setEjemplos] = useState<EjemploDemo[] | null>(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    const controlador = new AbortController()

    fetch('/indicadores/demo-ia', {
      signal: controlador.signal,
    })
      .then((respuesta) => {
        if (!respuesta.ok) {
          throw new Error(`HTTP ${respuesta.status}`)
        }

        return respuesta.json()
      })
      .then((resultado: EjemploDemo[]) => {
        if (!controlador.signal.aborted) {
          setEjemplos(resultado)
        }
      })
      .catch(() => {
        if (!controlador.signal.aborted) {
          setError(true)
        }
      })

    return () => controlador.abort()
  }, [])

  return (
    <section
      aria-labelledby="titulo-demo-ia"
      style={{ marginTop: 32, textAlign: 'left' }}
    >
      <h2 id="titulo-demo-ia">Asistente del observatorio</h2>

      <p>
        Explorá ejemplos de respuestas generadas con IA y revisadas.
        Esta demo muestra respuestas guardadas; las consultas en vivo
        están deshabilitadas.
      </p>

      <p>
        Cada ejemplo conserva su propio período y fecha de generación,
        independientemente del filtro del gráfico.
      </p>

      {error && (
        <p role="alert">No se pudieron cargar los ejemplos del asistente.</p>
      )}

      {!error && ejemplos === null && (
        <p role="status">Cargando ejemplos…</p>
      )}

      {ejemplos?.length === 0 && (
        <p>Todavía no hay ejemplos aprobados disponibles.</p>
      )}

      {ejemplos?.map((ejemplo) => (
        <details
          key={ejemplo.id}
          style={{
            padding: '16px 0',
            borderBottom: '1px solid #64748b',
          }}
        >
          <summary style={{ cursor: 'pointer', fontWeight: 600 }}>
            {ejemplo.pregunta}
          </summary>

          <p>
            <strong>Período:</strong>{' '}
            {mostrarMes(ejemplo.periodo.desde)}
            {' a '}
            {mostrarMes(ejemplo.periodo.hasta)}
          </p>

          {ejemplo.tipo_respuesta === 'parcial' && (
            <p>
              <strong>Comparación parcial:</strong>{' '}
              faltan datos para responder toda la consulta.
            </p>
          )}

          <p style={{ whiteSpace: 'pre-line' }}>
            {ejemplo.respuesta}
          </p>

          {ejemplo.fuentes.length > 0 && (
            <>
              <p>
                <strong>Referencias de conceptos y metodología</strong>
              </p>

              <ul>
                {ejemplo.fuentes.map((fuente) => (
                  <li key={fuente.clave}>
                    <a
                      href={fuente.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {fuente.organismo} · {fuente.documento}
                    </a>
                    {' '}
                    <small>({fuente.concepto})</small>
                  </li>
                ))}
              </ul>
            </>
          )}

          <p>
            <small>
              Generado el{' '}
              {formatoFechaDemo.format(new Date(ejemplo.generado_en))}
              {' · '}
              {ejemplo.proveedor}
              {' · '}
              {ejemplo.modelo}
            </small>
          </p>
        </details>
      ))}
    </section>
  )
}