# Contrato de ingesta del dólar mayorista

Observatorio Económico Argentino · Primer hito de ingeniería de datos

## Entrada y fuente

La ingesta recibe una fecha inicial y una final en formato `AAAA-MM-DD`. La fecha inicial debe ser igual o anterior a la final. El primer rango de prueba va del 1 al 31 de octubre de 2026. Consultamos la API de Estadísticas Monetarias v4.0 del Banco Central de la República Argentina (BCRA) para la variable `5`, tipo de cambio mayorista de referencia de la Comunicación A 3500, en pesos argentinos por dólar estadounidense.

[Manual de la API v4.0 del BCRA](https://www.bcra.gob.ar/archivos/Catalogo/Content/files/pdf/principales-variables-v4.pdf) · [Descripción de la serie del BCRA](https://www.bcra.gob.ar/tipo-cambio-referencia-comunicacion-a-3500-tcnpm/)

## Prueba realizada el 12 de noviembre de 2026

La API respondió con `count = 21` para el mes. Pedimos hasta diez observaciones por solicitud (`limit=10`) y saltamos las ya leídas con `offset`.

| Solicitud | Observaciones recibidas |
|---|---:|
| [Primera página](https://api.bcra.gob.ar/estadisticas/v4.0/monetarias/5?desde=2026-10-01&hasta=2026-10-31&limit=10&offset=0) | 10 |
| [Segunda página](https://api.bcra.gob.ar/estadisticas/v4.0/monetarias/5?desde=2026-10-01&hasta=2026-10-31&limit=10&offset=10) | 10 |
| [Tercera página](https://api.bcra.gob.ar/estadisticas/v4.0/monetarias/5?desde=2026-10-01&hasta=2026-10-31&limit=10&offset=20) | 1 |
| [Fin de semana del 24 al 25 de octubre](https://api.bcra.gob.ar/estadisticas/v4.0/monetarias/5?desde=2026-10-24&hasta=2026-10-25&limit=10&offset=0) | 0, con HTTP 200 |

Los 21 registros describen la consulta observada. El proceso usa el total que informa la API para cada rango.

## Reglas propuestas de validación y escritura

1. Cada respuesta debe tener HTTP 200, estado interno 200, el identificador `5` y los campos esperados de paginación y detalle. El total informado debe ser coherente entre páginas y coincidir con el número final de observaciones recuperadas.
2. Cada registro debe traer una fecha válida dentro del rango y un valor decimal finito y positivo. Una fecha repetida en la misma descarga invalida el lote. Las fechas ausentes se conservan como ausencias. Una respuesta válida con total cero y detalle vacío registra una ejecución exitosa con cero filas.
3. Después de validar el lote completo, PostgreSQL lo guarda en una transacción. Cada serie tiene como máximo un valor por fecha. Se inserta una fecha nueva, se conserva la fila si el valor coincide y se actualiza si el BCRA publica una corrección. La observación apunta a la ejecución que aplicó el último cambio.
4. Si falla una página o la escritura, se registra el intento fallido y su causa. Los datos válidos previos siguen disponibles. La recuperación consiste en volver a ejecutar el mismo rango.

## Criterios de aceptación del primer hito

| Prueba pendiente de implementación | Resultado esperado |
|---|---|
| Carga inicial de octubre en una base vacía | Las fechas y valores almacenados coinciden con los de las páginas recuperadas. |
| Repetición con la misma respuesta | El registro de ejecuciones suma un intento y las observaciones conservan sus valores y su procedencia. |
| Falla simulada en la segunda página y reejecución | El intento fallido queda registrado, la base conserva sus datos previos y la reejecución completa el rango. |
| Respuesta de fin de semana | La ejecución termina correctamente con cero observaciones. |

La primera implementación leerá una página del BCRA y verificará su serie, cantidad, fechas y valores. La paginación y PostgreSQL se incorporarán cuando esa lectura esté probada.
