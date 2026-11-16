Observatorio Económico Argentino

Aplicación web para comparar, mes a mes, la inflación nacional y la variación del promedio mensual del dólar mayorista argentino. Permite elegir un período y consultar ambos indicadores en un gráfico.

Cómo llegan los datos al gráfico

recorrer_bcra.py recorre las páginas del BCRA, verifica que recuperó todas las filas informadas y guarda las cotizaciones en PostgreSQL. La API del BCRA identifica el dólar mayorista con la serie 5. Dólar mayorista (BCRA)

cargar_ipc.py usa leer_ipc.py para leer el nivel general nacional del CSV del INDEC y guardar el índice y la inflación mensual publicada. IPC nacional (INDEC)

La vista dolar_mayorista_mensual agrupa las cotizaciones diarias, calcula el promedio de cada mes y lo compara con el del mes anterior. Cuando falta ese mes de referencia, la variación queda en NULL.

FastAPI combina las dos series en GET /indicadores/mensual. El frontend de React y TypeScript pide el rango elegido y muestra los porcentajes con Recharts.

Instalación local en Windows

Necesitás Python (se usó 3.13 en el desarrollo), PostgreSQL y Node.js con npm compatible con Vite. Este paso a paso usa pgAdmin 4 para preparar la base. Requisitos de Node.js para Vite

1. Preparar PostgreSQL

En pgAdmin, conectate al servidor local y creá la base observatorio. Abrí el Query Tool de esa base y ejecutá el archivo sql/001_init.sql completo. El archivo crea las tablas observaciones_bcra e ipc_nacional y la vista dolar_mayorista_mensual.

2. Preparar Python y configurar la conexión

En PowerShell, desde la raíz del proyecto, ejecutá los comandos de a uno.

py -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt

Configurá DATABASE_URL en esa misma ventana. La primera línea abre un pedido de credenciales. Ingresá la contraseña del usuario postgres y, cuando vuelva el prompt, ejecutá la segunda línea. La variable queda disponible en esa sesión de PowerShell.

$credencial = Get-Credential -UserName postgres -Message "Contraseña de PostgreSQL"
$env:DATABASE_URL = "postgresql://postgres:$([uri]::EscapeDataString($credencial.GetNetworkCredential().Password))@localhost:5432/observatorio"

3. Cargar los datos y arrancar la API

Ejecutá cada comando en la ventana donde configuraste la conexión.

.\.venv\Scripts\python.exe recorrer_bcra.py --desde 2025-12-01 --hasta 2026-10-31
.\.venv\Scripts\python.exe cargar_ipc.py
.\.venv\Scripts\python.exe -m uvicorn api:app --reload

El rango de carga incluye diciembre de 2025 para poder calcular la variación del dólar de enero de 2026. El script del IPC carga el histórico nacional disponible en el CSV. Las claves primarias permiten repetir ambas cargas manteniendo una sola fila por serie y fecha en el BCRA y una por mes en el IPC.

Con Uvicorn corriendo, podés probar la consulta de septiembre y octubre.

4. Arrancar el frontend

Dejá Uvicorn corriendo y abrí otra PowerShell desde la raíz del proyecto.

cd frontend
npm.cmd install
npm.cmd run dev

Abrí la dirección que indica Vite, normalmente http://localhost:5173. El servidor de desarrollo reenvía las consultas de /indicadores a FastAPI en el puerto 8000.

Pruebas manuales de la demo

Caso

Resultado esperado

Elegir enero a octubre de 2026

Aparecen diez meses en el gráfico.

Elegir octubre de 2026 en ambos campos

Aparece un mes con 0,74 % de variación del dólar mayorista y 2,2 % de inflación.

Elegir octubre como inicio y enero como fin

Aparece un aviso de rango invertido que desaparece automáticamente.

Elegir enero de 2000 en ambos campos

Aparece un aviso de que la consulta está vacía. Al volver a un rango cargado reaparece el gráfico.

El gráfico consulta el histórico guardado en PostgreSQL. Para incorporar nuevos períodos, ejecutá los scripts de carga con los datos del rango que necesites.