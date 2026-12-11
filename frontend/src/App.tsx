import { useEffect, useState } from 'react'
import type { CSSProperties } from 'react' 
import DemoIA from './demo_ia' 

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts' 

import Glosario from './glosario'

type IndicadorMensual = {
  mes: string
  variacion_dolar_pct: number | null
  inflacion_pct: number | null
  mes_en_curso: boolean
  diferencia_inflacion_menos_dolar_pp: number | null
  texto: string
}


type EstadoFuente = {
  fuente: string
  datos_hasta: string | null
  ultima_carga_exitosa: string | null
}

const rangoInicial = { desde: '2026-09', hasta: '2026-10' }

const estiloAviso: CSSProperties = {
  position: 'fixed',
  top: '50%',
  left: '50%',
  transform: 'translate(-50%, -50%)',
  zIndex: 10,
  width: 'max-content',
  maxWidth: 'min(420px, calc(100vw - 32px))',
  boxSizing: 'border-box',
  margin: 0,
  padding: '14px 20px',
  borderRadius: 10,
  background: '#202833',
  color: '#f8fafc',
  boxShadow: '0 8px 28px #0005',
  textAlign: 'center',
  pointerEvents: 'none',
}

const mesCorto = new Intl.DateTimeFormat('es-AR', {
  month: 'short',
  year: '2-digit',
  timeZone: 'UTC',
})

const mesLargo = new Intl.DateTimeFormat('es-AR', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})

const numero = new Intl.NumberFormat('es-AR', {
  maximumFractionDigits: 2,
})

function formatearMes(mes: string, formato: Intl.DateTimeFormat) {
  return formato.format(new Date(`${mes}T00:00:00Z`))
}

function formatearPorcentaje(valor: number) {
  return `${numero.format(valor)} %`
}

export default function App() {
  const [datos, setDatos] = useState<IndicadorMensual[] | null>(null)
  const [error, setError] = useState(false)
  const [rango, setRango] = useState(rangoInicial)
  const [aviso, setAviso] = useState<{ mensaje: string } | null>(null) 
  const [fuentes, setFuentes] = useState<EstadoFuente[] | null>(null)
  const [errorEstado, setErrorEstado] = useState(false)

  useEffect(() => {
    if (!aviso) return

    const temporizador = window.setTimeout(() => setAviso(null), 5000)
    return () => window.clearTimeout(temporizador)
  }, [aviso])

  useEffect(() => {
    const controlador = new AbortController()
    const parametros = new URLSearchParams({
      desde: `${rango.desde}-01`,
      hasta: `${rango.hasta}-01`,
    }) 

    fetch(`/indicadores/resumen?${parametros}`, { signal: controlador.signal })
      .then((respuesta) => {
        if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`)
        return respuesta.json()
      })
      .then((indicadores: IndicadorMensual[]) => {
        if (controlador.signal.aborted) return

        setDatos(indicadores)

        if (indicadores.length === 0) {
          setAviso((actual) => actual ?? { mensaje: 'No hay datos para este período.' })
        }
      })
      .catch(() => {
        if (!controlador.signal.aborted) setError(true)
      })

    return () => controlador.abort()
  }, [rango]) 



   useEffect(() => {
      const controlador = new AbortController()

      fetch('/indicadores/estado', { signal: controlador.signal })
        .then((respuesta) => {
          if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`)
          return respuesta.json()
        })
        .then((resultado: EstadoFuente[]) => {
          if (!controlador.signal.aborted) setFuentes(resultado)
        })
        .catch(() => {
          if (!controlador.signal.aborted) setErrorEstado(true)
        })

      return () => controlador.abort()
    }, [])

  return (
    <main style={{ width: 'min(800px, calc(100vw - 32px))', margin: '40px auto' }}>
      <h1 style={{ fontSize: 'clamp(2rem, 5vw, 3rem)', lineHeight: 1.15 }}>
        Observatorio Económico Argentino
      </h1>
      <h2>Dólar mayorista e inflación mensual</h2>

      <form
        onSubmit={(evento) => {
          evento.preventDefault()

          const campos = new FormData(evento.currentTarget)
          const desde = String(campos.get('desde'))
          const hasta = String(campos.get('hasta'))

          if (desde > hasta) {
            setAviso({ mensaje: 'El mes inicial debe ser anterior o igual al final.' })
            return
          }

          setAviso(null)
          setDatos(null)
          setError(false)
          setRango({ desde, hasta })
        }}
      >
        <label>
          Desde{' '}
          <input type="month" name="desde" defaultValue={rangoInicial.desde} required />
        </label>{' '}
        <label>
          Hasta{' '}
          <input type="month" name="hasta" defaultValue={rangoInicial.hasta} required />
        </label>{' '}
        <button type="submit">Consultar</button>
      </form>

      <div aria-live="polite" aria-atomic="true">
        {aviso && <p style={estiloAviso}>{aviso.mensaje}</p>}
      </div>

      {error && <p role="alert">No se pudieron cargar los indicadores.</p>}
      {!error && datos === null && <p>Cargando indicadores…</p>} 


      {datos?.some((fila) => fila.mes_en_curso) && (
        <p>
          El período incluye un mes en curso. El promedio del dólar mayorista
          y su variación pueden cambiar con nuevas cotizaciones.
        </p>
      )}

      {datos?.some((fila) => fila.inflacion_pct === null) && (
        <p>
          Hay meses sin IPC disponible en nuestra base.
          La ausencia de una barra de inflación indica que falta ese dato.
        </p>
      )}

      {datos && datos.length > 0 && (
        <ResponsiveContainer width="100%" height={320}>
          <BarChart data={datos}>
            <CartesianGrid vertical={false} strokeDasharray="3 3" />
            <XAxis
              dataKey="mes"
              tickFormatter={(mes: string) => formatearMes(mes, mesCorto)}
            />
            <YAxis tickFormatter={formatearPorcentaje} />
            <Tooltip
              labelFormatter={(mes) =>
                typeof mes === 'string' ? formatearMes(mes, mesLargo) : mes
              }
              formatter={(valor) =>
                typeof valor === 'number' ? formatearPorcentaje(valor) : 'Sin dato'
              }
            />
            <Legend />
            <Bar dataKey="variacion_dolar_pct" name="Dólar mayorista" fill="#2563eb" />
            <Bar dataKey="inflacion_pct" name="Inflación" fill="#c2410c" />
          </BarChart>
        </ResponsiveContainer>
      )}   
      
      {datos && datos.length > 0 && (
        <section
          aria-labelledby="titulo-resumen"
          style={{ marginTop: 24, textAlign: 'left' }}
        >
          <h2 id="titulo-resumen">Resumen por mes</h2>

          {datos.map((fila) => (
            <p key={fila.mes}>{fila.texto}</p>
          ))}
        </section>
      )}

      <section aria-label="Cobertura de los datos">
        <h2>Cobertura de los datos</h2>

        {errorEstado && (
          <p role="alert">No se pudo consultar el estado de las fuentes.</p>
        )}

        {!errorEstado && fuentes === null && <p>Consultando fuentes…</p>}

        {fuentes?.map((fuente) => (
          <div key={fuente.fuente}>
            <h3>
              {fuente.fuente === 'bcra' ? 'Dólar mayorista · BCRA' : 'IPC nacional · INDEC'}
            </h3>

            <p>
              Datos hasta{' '}
              {fuente.datos_hasta
                ? fuente.fuente === 'indec'
                  ? formatearMes(fuente.datos_hasta, mesLargo)
                  : new Intl.DateTimeFormat('es-AR', {
                      timeZone: 'UTC',
                    }).format(new Date(`${fuente.datos_hasta}T00:00:00Z`))
                : 'Sin datos'}
            </p>

            <p>
              Última carga exitosa{' '}
              {fuente.ultima_carga_exitosa
                ? new Intl.DateTimeFormat('es-AR', {
                    dateStyle: 'short',
                    timeStyle: 'short',
                    timeZone: 'America/Argentina/Buenos_Aires',
                  }).format(new Date(fuente.ultima_carga_exitosa))
                : 'Sin cargas exitosas'}
            </p>
          </div>
        ))}
      </section> 

      <DemoIA />

      <Glosario />


      <footer>

        <p>
          Cada barra muestra la variación respecto del mes anterior.
          Para el dólar mayorista se compara el promedio mensual.
          Para la inflación se usa la variación mensual del IPC nacional.
        </p>
        <p>
          Fuentes:{' '}
          <a href="https://www.bcra.gob.ar/tipo-cambio-referencia-comunicacion-a-3500-tcnpm/">
            BCRA · Dólar mayorista
          </a>
          {' · '}
          <a href="https://www.indec.gob.ar/Nivel4/Tema/3/5/31">INDEC · IPC nacional</a>
        </p>
      </footer>
    </main>
  )
}