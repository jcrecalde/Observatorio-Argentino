import { useEffect, useState } from 'react'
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
import DemoIA from './demo_ia'
import Glosario from './glosario'
import Icono from './iconos'
import './App.css'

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
const fechaCorta = new Intl.DateTimeFormat('es-AR', { timeZone: 'UTC' })
const fechaCarga = new Intl.DateTimeFormat('es-AR', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'America/Argentina/Buenos_Aires',
})
const numero = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 2 })
const cifra = new Intl.NumberFormat('es-AR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

function formatearMes(mes: string, formato = mesLargo) {
  return formato.format(new Date(`${mes}T00:00:00Z`))
}

function formatearPorcentaje(valor: number) {
  return `${numero.format(valor)} %`
}

function mostrarValor(valor: number | null | undefined, unidad = '%') {
  if (valor === undefined) return '—'
  if (valor === null) return 'Sin dato'
  return `${cifra.format(valor)} ${unidad}`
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
          setAviso(
            (actual) =>
              actual ?? { mensaje: 'No hay datos para este período.' },
          )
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

  const ultimo = datos && datos.length > 0 ? datos[datos.length - 1] : null
  const cargando = !error && datos === null
  const etiquetaMes = ultimo
    ? formatearMes(ultimo.mes)
    : 'Último mes del resultado'

  return (
    <>
      <a className="saltar-contenido" href="#contenido">
        Ir al contenido
      </a>
      <header className="cabecera">
        <div className="cabecera-interior">
          <a
            className="marca"
            href="#inicio"
            aria-label="Observatorio Económico Argentino, inicio"
          >
            <span className="marca-simbolo">
              <Icono nombre="grafico" width={26} height={26} />
            </span>
            <span>
              Observatorio<strong>Económico Argentino</strong>
            </span>
          </a>
          <nav className="navegacion" aria-label="Navegación principal">
            <a href="#indicadores">Indicadores</a>
            <a href="#fuentes">Fuentes</a>
            <a href="#asistente">
              Asistente <span className="nav-etiqueta">IA</span>
            </a>
            <a href="#guia">Guía</a>
          </nav>
        </div>
      </header>

      <main id="contenido" className="app-shell">
        <section
          className="portada"
          id="inicio"
          aria-labelledby="titulo-principal"
        >
          <div>
            <p className="eyebrow">
              <span className="punto" /> DATOS PÚBLICOS · ARGENTINA
            </p>
            <h1 id="titulo-principal">
              La economía,
              <br />
              <em>con contexto.</em>
            </h1>
            <p className="portada-descripcion">
              Compará el dólar mayorista y la inflación mensual.
              <br className="salto-escritorio" /> Datos oficiales, explicaciones
              claras y fuentes a mano.
            </p>
          </div>
          <div className="portada-nota">
            <span className="portada-nota-numero">
              02<span>indicadores</span>
            </span>
            <p>
              Un mismo período.
              <br />
              Dos formas de mirar
              <br />
              la economía argentina.
            </p>
            <a href="#indicadores">
              Explorar los datos{' '}
              <Icono nombre="flecha" width={16} height={16} />
            </a>
          </div>
        </section>

        <section
          id="indicadores"
          aria-labelledby="titulo-indicadores"
          className="seccion-indicadores"
        >
          <div className="encabezado-seccion">
            <div>
              <p className="eyebrow">EXPLORADOR MENSUAL</p>
              <h2 id="titulo-indicadores">Poné los datos en perspectiva.</h2>
            </div>
            <span className="etiqueta etiqueta-suave">BCRA + INDEC</span>
          </div>

          <form
            className="formulario-periodo panel"
            onSubmit={(evento) => {
              evento.preventDefault()
              const campos = new FormData(evento.currentTarget)
              const desde = String(campos.get('desde'))
              const hasta = String(campos.get('hasta'))
              if (desde > hasta) {
                setAviso({
                  mensaje: 'El mes inicial debe ser anterior o igual al final.',
                })
                return
              }
              setAviso(null)
              setDatos(null)
              setError(false)
              setRango({ desde, hasta })
            }}
          >
            <div className="periodo-introduccion">
              <span className="icono-caja">
                <Icono nombre="grafico" />
              </span>
              <div>
                <strong>Elegí un período</strong>
                <p>La comparación se realiza mes a mes.</p>
              </div>
            </div>
            <label className="campo-mes">
              Desde
              <input
                type="month"
                name="desde"
                defaultValue={rangoInicial.desde}
                required
              />
            </label>
            <label className="campo-mes">
              Hasta
              <input
                type="month"
                name="hasta"
                defaultValue={rangoInicial.hasta}
                required
              />
            </label>
            <button
              className="boton boton-principal"
              type="submit"
              aria-busy={cargando}
            >
              {cargando ? 'Consultando…' : 'Consultar'}
              <Icono nombre="flecha" width={18} height={18} />
            </button>
          </form>

          <div
            className="aviso-contenedor"
            aria-live="polite"
            aria-atomic="true"
          >
            {aviso && (
              <p className="aviso-consulta">
                <Icono nombre="informacion" />
                {aviso.mensaje}
              </p>
            )}
          </div>

          <div className="encabezado-resultados">
            <p>
              Último mes del resultado{' '}
              <strong>{ultimo ? formatearMes(ultimo.mes) : '—'}</strong>
            </p>
            <span>
              {datos
                ? `${datos.length} ${datos.length === 1 ? 'mes con datos' : 'meses con datos'}`
                : error
                  ? 'Consulta no disponible'
                  : 'Consultando período'}
            </span>
          </div>
          <div className="indicadores-clave">
            <article className="indicador-clave indicador-dolar">
              <p>
                <span className="serie-punto serie-dolar" />
                Dólar mayorista
              </p>
              <strong
                className={
                  ultimo?.variacion_dolar_pct === null ? 'valor-sin-dato' : ''
                }
              >
                {mostrarValor(ultimo?.variacion_dolar_pct)}
              </strong>
              <span>Variación del promedio mensual</span>
              <small>{etiquetaMes}</small>
            </article>
            <article className="indicador-clave indicador-ipc">
              <p>
                <span className="serie-punto serie-ipc" />
                Inflación mensual
              </p>
              <strong
                className={
                  ultimo?.inflacion_pct === null ? 'valor-sin-dato' : ''
                }
              >
                {mostrarValor(ultimo?.inflacion_pct)}
              </strong>
              <span>Variación mensual del IPC nacional</span>
              <small>{etiquetaMes}</small>
            </article>
            <article className="indicador-clave indicador-diferencia">
              <p>Diferencia entre variaciones</p>
              <strong
                className={
                  ultimo?.diferencia_inflacion_menos_dolar_pp === null
                    ? 'valor-sin-dato'
                    : ''
                }
              >
                {mostrarValor(
                  ultimo?.diferencia_inflacion_menos_dolar_pp,
                  'pp',
                )}
              </strong>
              <span>Inflación menos variación del dólar</span>
              <small>pp = puntos porcentuales</small>
            </article>
          </div>

          <div className="analisis-grid">
            <section
              className="panel panel-grafico"
              aria-labelledby="titulo-grafico"
            >
              <div className="grafico-cabecera">
                <div>
                  <p className="eyebrow">DOS SERIES, UNA COMPARACIÓN</p>
                  <h3 id="titulo-grafico">Dólar mayorista e inflación</h3>
                </div>
                <span className="grafico-unidad">Variación mensual · %</span>
              </div>

              <div className="avisos-datos">
                {datos?.some((fila) => fila.mes_en_curso) && (
                  <p className="aviso-datos">
                    <Icono nombre="reloj" width={16} height={16} />
                    <span>
                      El período incluye un mes en curso. El promedio del dólar
                      y su variación pueden cambiar con nuevas cotizaciones.
                    </span>
                  </p>
                )}
                {datos?.some((fila) => fila.inflacion_pct === null) && (
                  <p className="aviso-datos">
                    <Icono nombre="informacion" width={16} height={16} />
                    <span>
                      Hay meses sin IPC disponible en nuestra base. La ausencia
                      de una barra de inflación indica que falta ese dato.
                    </span>
                  </p>
                )}
              </div>

              {error && (
                <div className="estado-grafico" role="alert">
                  <Icono nombre="informacion" width={32} height={32} />
                  <p>No se pudieron cargar los indicadores.</p>
                  <span>Podés volver a consultar el período.</span>
                </div>
              )}
              {cargando && (
                <div className="estado-grafico" role="status">
                  <span className="cargando-circulo" />
                  <p>Cargando indicadores…</p>
                  <span>Preparando la comparación del período.</span>
                </div>
              )}
              {datos?.length === 0 && (
                <div className="estado-grafico" role="status">
                  <Icono nombre="grafico" width={32} height={32} />
                  <p>No hay datos para este período.</p>
                  <span>Probá consultar otros meses.</span>
                </div>
              )}

              {datos && datos.length > 0 && (
                <div className="grafico-area">
                  <ResponsiveContainer width="100%" height={330} minWidth={0}>
                    <BarChart
                      data={datos}
                      margin={{ top: 18, right: 8, bottom: 6, left: 0 }}
                      barGap={6}
                    >
                      <CartesianGrid
                        vertical={false}
                        strokeDasharray="3 5"
                        stroke="#dce3df"
                      />
                      <XAxis
                        dataKey="mes"
                        tickFormatter={(mes: string) =>
                          formatearMes(mes, mesCorto)
                        }
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: '#647478', fontSize: 12 }}
                        tickMargin={12}
                      />
                      <YAxis
                        tickFormatter={formatearPorcentaje}
                        axisLine={false}
                        tickLine={false}
                        width={68}
                        tick={{ fill: '#647478', fontSize: 12 }}
                      />
                      <Tooltip
                        cursor={{ fill: '#eaf0ed' }}
                        contentStyle={{
                          border: '1px solid #dce3df',
                          borderRadius: 12,
                          padding: '12px 16px',
                          color: '#172c34',
                          boxShadow: '0 12px 32px #172c3412',
                        }}
                        labelStyle={{ fontWeight: 650, marginBottom: 8 }}
                        labelFormatter={(mes) =>
                          typeof mes === 'string' ? formatearMes(mes) : mes
                        }
                        formatter={(valor) =>
                          typeof valor === 'number'
                            ? formatearPorcentaje(valor)
                            : 'Sin dato'
                        }
                      />
                      <Legend
                        iconType="circle"
                        iconSize={8}
                        wrapperStyle={{ fontSize: 12, paddingTop: 18 }}
                      />
                      <Bar
                        dataKey="variacion_dolar_pct"
                        name="Dólar mayorista"
                        fill="#2563eb"
                        radius={[4, 4, 0, 0]}
                        maxBarSize={64}
                      />
                      <Bar
                        dataKey="inflacion_pct"
                        name="Inflación"
                        fill="#c2410c"
                        radius={[4, 4, 0, 0]}
                        maxBarSize={64}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
              <p className="grafico-nota">
                Cada barra compara un mes con el anterior. El dólar utiliza
                promedios mensuales.
              </p>
              {datos && datos.length > 0 && (
                <details className="tabla-desplegable">
                  <summary>
                    Ver datos en tabla
                    <Icono nombre="chevron" width={14} height={14} />
                  </summary>
                  <div className="tabla-scroll">
                    <table>
                      <caption className="sr-only">
                        Indicadores mensuales del período consultado
                      </caption>
                      <thead>
                        <tr>
                          <th scope="col">Mes</th>
                          <th scope="col">Dólar</th>
                          <th scope="col">Inflación</th>
                          <th scope="col">Diferencia</th>
                        </tr>
                      </thead>
                      <tbody>
                        {datos.map((fila) => (
                          <tr key={fila.mes}>
                            <th scope="row">
                              {formatearMes(fila.mes, mesCorto)}
                            </th>
                            <td>{mostrarValor(fila.variacion_dolar_pct)}</td>
                            <td>{mostrarValor(fila.inflacion_pct)}</td>
                            <td>
                              {mostrarValor(
                                fila.diferencia_inflacion_menos_dolar_pp,
                                'pp',
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <p className="tabla-nota">
                    Diferencia = inflación menos variación del dólar. «Sin dato»
                    no equivale a cero.
                  </p>
                </details>
              )}
            </section>

            <aside
              id="fuentes"
              className="cobertura"
              aria-labelledby="titulo-cobertura"
            >
              <div className="cobertura-cabecera">
                <p className="eyebrow">TRAZABILIDAD</p>
                <h2 id="titulo-cobertura">Cobertura de los datos</h2>
                <p>El origen y la fecha detrás de cada serie.</p>
              </div>
              {errorEstado && (
                <p className="mensaje-estado mensaje-error" role="alert">
                  No se pudo consultar el estado de las fuentes.
                </p>
              )}
              {!errorEstado && fuentes === null && (
                <p className="mensaje-estado" role="status">
                  Consultando fuentes…
                </p>
              )}
              {fuentes?.length === 0 && (
                <p className="mensaje-estado">
                  No hay información de cobertura disponible.
                </p>
              )}
              {fuentes?.map((fuente) => {
                const esBcra = fuente.fuente === 'bcra'
                const esIndec = fuente.fuente === 'indec'
                const nombre = esBcra
                  ? 'Dólar mayorista'
                  : esIndec
                    ? 'IPC nacional'
                    : fuente.fuente
                return (
                  <article className="fuente-card" key={fuente.fuente}>
                    <div className="fuente-card-cabecera">
                      <span
                        className={`organismo ${esBcra ? 'organismo-bcra' : 'organismo-indec'}`}
                      >
                        {fuente.fuente.toUpperCase()}
                      </span>
                      <span className="fuente-frecuencia">
                        {esBcra
                          ? 'Serie diaria'
                          : esIndec
                            ? 'Serie mensual'
                            : 'Fuente'}
                      </span>
                    </div>
                    <h3>{nombre}</h3>
                    <dl>
                      <div>
                        <dt>Datos hasta</dt>
                        <dd className="cobertura-fecha">
                          {fuente.datos_hasta
                            ? esIndec
                              ? formatearMes(fuente.datos_hasta)
                              : fechaCorta.format(
                                  new Date(`${fuente.datos_hasta}T00:00:00Z`),
                                )
                            : 'Sin datos'}
                        </dd>
                      </div>
                      <div className="carga-fila">
                        <dt>
                          <Icono nombre="reloj" width={13} height={13} />
                          Última carga exitosa
                        </dt>
                        <dd>
                          {fuente.ultima_carga_exitosa
                            ? fechaCarga.format(
                                new Date(fuente.ultima_carga_exitosa),
                              )
                            : 'Sin cargas exitosas'}
                        </dd>
                      </div>
                    </dl>
                  </article>
                )
              })}
              <p className="cobertura-nota">
                <Icono nombre="informacion" width={15} height={15} />
                <span>
                  La fecha del dato y la fecha de carga describen cosas
                  distintas. Cada fuente tiene su calendario de publicación.
                </span>
              </p>
            </aside>
          </div>
        </section>

        {datos && datos.length > 0 && (
          <section className="resumen-seccion" aria-labelledby="titulo-resumen">
            <div className="encabezado-seccion">
              <div>
                <p className="eyebrow">UNA LECTURA DEL PERÍODO</p>
                <h2 id="titulo-resumen">Resumen por mes</h2>
              </div>
              <span className="texto-auxiliar">
                Calculado con los datos de la consulta
              </span>
            </div>
            <div className="resumen-grid">
              {datos.map((fila, indice) => (
                <article className="resumen-card" key={fila.mes}>
                  <div className="resumen-cabecera">
                    <span className="resumen-numero">
                      {String(indice + 1).padStart(2, '0')}
                    </span>
                    <h3>{formatearMes(fila.mes)}</h3>
                    {fila.mes_en_curso ? (
                      <span className="etiqueta etiqueta-ambar">En curso</span>
                    ) : fila.inflacion_pct === null ||
                      fila.variacion_dolar_pct === null ? (
                      <span className="etiqueta etiqueta-ambar">
                        Datos parciales
                      </span>
                    ) : null}
                  </div>
                  <p>{fila.texto}</p>
                </article>
              ))}
            </div>
          </section>
        )}

        <DemoIA />
        <Glosario />

        <footer className="pie" id="metodologia">
          <div className="pie-principal">
            <div>
              <p className="eyebrow">OBSERVATORIO ECONÓMICO ARGENTINO</p>
              <h2>Las fuentes, siempre a la vista.</h2>
            </div>
            <a href="#inicio">
              Volver arriba <Icono nombre="flecha" width={16} height={16} />
            </a>
          </div>
          <div className="pie-grid">
            <p>
              Para el dólar mayorista se compara el promedio mensual. Para la
              inflación se utiliza la variación mensual del IPC nacional. Las
              comparaciones se realizan con los datos disponibles en la base.
            </p>
            <div className="pie-fuentes">
              <a
                href="https://www.bcra.gob.ar/tipo-cambio-referencia-comunicacion-a-3500-tcnpm/"
                target="_blank"
                rel="noopener noreferrer"
              >
                BCRA · Dólar mayorista
                <Icono nombre="externo" width={14} height={14} />
              </a>
              <a
                href="https://www.indec.gob.ar/Nivel4/Tema/3/5/31"
                target="_blank"
                rel="noopener noreferrer"
              >
                INDEC · IPC nacional
                <Icono nombre="externo" width={14} height={14} />
              </a>
            </div>
          </div>
          <div className="pie-final">
            <span>Datos públicos. Elaboración propia.</span>
            <span>Una lectura informativa de los indicadores.</span>
          </div>
        </footer>
      </main>
    </>
  )
}
