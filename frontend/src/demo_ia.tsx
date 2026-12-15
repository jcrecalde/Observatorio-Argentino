import { useEffect, useState } from 'react'
import Icono from './iconos'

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
  periodo: { desde: string; hasta: string }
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
const etiquetasTipo: Record<string, string> = {
  completa: 'Respuesta con datos disponibles',
  parcial: 'Respuesta parcial',
  requiere_aclaracion: 'Requiere aclaración',
  sin_datos: 'Información no disponible',
  fuera_de_alcance: 'Límite del asistente',
}

function mostrarMes(mes: string) {
  return formatoMesDemo.format(new Date(`${mes}T00:00:00Z`))
}

export default function DemoIA() {
  const [ejemplos, setEjemplos] = useState<EjemploDemo[] | null>(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    const controlador = new AbortController()
    fetch('/indicadores/demo-ia', { signal: controlador.signal })
      .then((respuesta) => {
        if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`)
        return respuesta.json()
      })
      .then((resultado: EjemploDemo[]) => {
        if (!controlador.signal.aborted) setEjemplos(resultado)
      })
      .catch(() => {
        if (!controlador.signal.aborted) setError(true)
      })
    return () => controlador.abort()
  }, [])

  return (
    <section
      id="asistente"
      aria-labelledby="titulo-demo-ia"
      className="asistente"
    >
      <div className="asistente-cabecera">
        <div className="asistente-titulo">
          <span className="asistente-icono">
            <Icono nombre="contexto" width={24} height={24} />
          </span>
          <div>
            <p className="eyebrow">LOS DATOS, EXPLICADOS</p>
            <h2 id="titulo-demo-ia">Asistente del observatorio</h2>
          </div>
        </div>
        <span className="etiqueta etiqueta-demo">
          Demo de IA · Respuestas guardadas
        </span>
      </div>
      <p className="asistente-introduccion">
        Explorá ejemplos de respuestas generadas con IA y revisadas. Las
        consultas en vivo están deshabilitadas en esta demo.
      </p>
      <p className="asistente-aclaracion">
        Cada ejemplo conserva su propio período y fecha de generación,
        independientemente del filtro del gráfico. Desplegá una pregunta para
        leer su explicación y referencias.
      </p>

      {error && (
        <p className="mensaje-estado mensaje-error" role="alert">
          No se pudieron cargar los ejemplos del asistente.
        </p>
      )}
      {!error && ejemplos === null && (
        <p className="mensaje-estado" role="status">
          Cargando ejemplos guardados…
        </p>
      )}
      {ejemplos?.length === 0 && (
        <p className="mensaje-estado">
          Todavía no hay ejemplos aprobados disponibles.
        </p>
      )}

      <div className="demo-lista">
        {ejemplos?.map((ejemplo) => (
          <details key={ejemplo.id} className="demo-ejemplo">
            <summary>
              <span className="demo-pregunta">
                <small>EJEMPLO REVISADO</small>
                <strong>{ejemplo.pregunta}</strong>
              </span>
              <Icono nombre="chevron" width={18} height={18} />
            </summary>
            <div className="demo-cuerpo">
              <div className="demo-periodo">
                <p>
                  <strong>Período:</strong> {mostrarMes(ejemplo.periodo.desde)}{' '}
                  a {mostrarMes(ejemplo.periodo.hasta)}
                </p>
                <span className="etiqueta etiqueta-demo">
                  {etiquetasTipo[ejemplo.tipo_respuesta] ?? 'Ejemplo revisado'}
                </span>
              </div>
              {ejemplo.tipo_respuesta === 'parcial' && (
                <p className="demo-parcial">
                  <Icono nombre="informacion" width={15} height={15} />
                  <span>
                    La información disponible permite responder una parte de la
                    consulta. La explicación indica qué datos faltan.
                  </span>
                </p>
              )}
              <p className="demo-respuesta">{ejemplo.respuesta}</p>

              {ejemplo.fuentes.length > 0 && (
                <details className="referencias-demo">
                  <summary>
                    {ejemplo.fuentes.length} referencias de conceptos y
                    metodología
                    <Icono nombre="chevron" width={14} height={14} />
                  </summary>
                  <ul>
                    {ejemplo.fuentes.map((fuente) => (
                      <li key={fuente.clave}>
                        <a
                          href={fuente.url}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {fuente.organismo} · {fuente.documento}
                        </a>{' '}
                        <small>({fuente.concepto})</small>
                      </li>
                    ))}
                  </ul>
                </details>
              )}

              <p className="demo-fecha">
                Generado el{' '}
                <time dateTime={ejemplo.generado_en}>
                  {formatoFechaDemo.format(new Date(ejemplo.generado_en))}
                </time>
                {' · '}
                {ejemplo.proveedor}
                {' · '}
                {ejemplo.modelo}
              </p>
            </div>
          </details>
        ))}
      </div>
    </section>
  )
}
