Observatorio Económico Argentino
Aplicación web para comparar, mes a mes, la inflación nacional y la variación del promedio mensual del dólar mayorista argentino. Permite elegir un período y consultar ambos indicadores en un gráfico.
Cómo llegan los datos al gráfico
1. recorrer_bcra.py recorre las páginas del BCRA, verifica que recuperó todas las filas informadas y guarda las cotizaciones en PostgreSQL. La API del BCRA identifica el dólar mayorista con la serie 5. Dólar mayorista (BCRA)
2. cargar_ipc.py usa leer_ipc.py para leer el nivel general nacional del CSV del INDEC y guardar el índice y la inflación mensual publicada. IPC nacional (INDEC)
3. La vista dolar_mayorista_mensual agrupa las cotizaciones diarias, calcula el promedio de cada mes y lo compara con el del mes anterior. Cuando falta ese mes de referencia, la variación queda en NULL.
4. FastAPI combina las dos series en GET /indicadores/mensual. El frontend de React y TypeScript pide el rango elegido y muestra los porcentajes con Recharts.
5. Los cargadores registran sus ejecuciones en ingestion_runs: fuente, estado, filas procesadas, error y fechas de ejecución.
6. actualizar_datos.py calcula el rango reciente del BCRA, ejecuta ambas cargas y, si terminaron correctamente, llama a verificar_datos.py para revisar meses enteros faltantes en el historial del BCRA.
La web también consulta GET /indicadores/estado para mostrar la cobertura de cada fuente y su última carga exitosa. Avisa cuando el rango incluye el mes en curso o hay meses sin IPC en la base.
Tecnologías
- Python 3.13, FastAPI, Uvicorn y psycopg 3.
- PostgreSQL para persistencia y transformaciones SQL.
- React, TypeScript, Vite y Recharts para la interfaz.
- python-dotenv para leer la configuración local desde .env.
- Programador de tareas de Windows para iniciar la actualización diaria local.
Instalación local en Windows
Necesitás Python (se usó 3.13 en el desarrollo), PostgreSQL y Node.js con npm compatible con la versión de Vite declarada en frontend/package.json. Este paso a paso usa pgAdmin 4 para preparar la base.

Los comandos de Python se ejecutan desde la raíz del proyecto. No hace falta activar el entorno virtual si se usa la ruta completa a su ejecutable.
1. Preparar PostgreSQL
En pgAdmin, conectate al servidor local y creá la base observatorio. Abrí el Query Tool de esa base y ejecutá los archivos completos, en este orden:
1. sql/001_init.sql: crea observaciones_bcra, ipc_nacional y la vista dolar_mayorista_mensual.
2. sql/002_ingestion_runs.sql: crea el registro de ejecuciones de carga.
Estos archivos preparan los objetos dentro de la base; la base observatorio se crea por separado.
2. Preparar Python y configurar la conexión
En PowerShell, desde la raíz del proyecto, ejecutá los comandos de a uno.
py -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Creá un archivo .env en la raíz, junto a configuracion.py, con tu conexión:
DATABASE_URL="postgresql://postgres:TU_CLAVE_CODIFICADA@localhost:5432/observatorio"
Reemplazá el marcador de contraseña por tu valor real. Si la contraseña contiene caracteres reservados de una URL, debe estar codificada como componente de URL.

configuracion.py busca .env junto a su propio archivo y expone DATABASE_URL a los scripts. Con esta configuración no hace falta volver a escribir las credenciales en cada PowerShell. Si esa sesión ya tiene una variable DATABASE_URL, load_dotenv() conserva por defecto el valor del entorno; para volver a usar .env, abrí una consola nueva sin esa variable o eliminá la variable de esa sesión.

Las dependencias van en requirements.txt; .env contiene configuración. .env y .venv/ deben permanecer excluidos de Git. La contraseña que pide pgAdmin corresponde a su propia conexión.
3. Cargar y comprobar los datos
Desde la raíz del proyecto:
.\.venv\Scripts\python.exe actualizar_datos.py
El proceso ejecuta BCRA, IPC y el control de meses del BCRA, en ese orden. Si una etapa devuelve un código distinto de cero, se detiene antes de ejecutar la siguiente.

Para BCRA, el inicio histórico configurado es el 1 de diciembre de 2025. Si la base está vacía, comienza allí; si tiene datos, vuelve a consultar desde siete días antes de la última cotización guardada, sin retroceder más allá del inicio histórico. El final es ayer según la fecha local de la máquina que ejecuta el script.

El IPC vuelve a leer el histórico nacional disponible en el CSV. Las claves primarias y los ON CONFLICT permiten repetir las cargas manteniendo una fila por serie y fecha en el BCRA y una por mes en el IPC. Las filas procesadas pueden incluir registros que ya existían.

Para cargar un rango específico del BCRA, por ejemplo para revisar un período histórico:
.\.venv\Scripts\python.exe recorrer_bcra.py --desde 2025-12-01 --hasta 2026-10-31
El rango de ejemplo incluye diciembre de 2025 para calcular la variación del dólar de enero de 2026. Las revisiones de fechas anteriores a la ventana reciente requieren volver a cargar el período correspondiente.

Para ejecutar solamente el IPC o el control:
.\.venv\Scripts\python.exe cargar_ipc.py
.\.venv\Scripts\python.exe verificar_datos.py
El control comprueba que existan cotizaciones de la serie 5 y busca meses enteros ausentes entre el primero y el último almacenados. Una lista vacía de meses faltantes significa que no encontró huecos de ese tipo.
4. Arrancar la API
En PowerShell, desde la raíz:
.\.venv\Scripts\python.exe -m uvicorn api:app --reload
Dejá esa consola abierta. Con Uvicorn corriendo, podés probar la consulta de septiembre y octubre y el estado de las fuentes.
5. Arrancar el frontend
Dejá Uvicorn corriendo y abrí otra PowerShell desde la raíz del proyecto.
cd frontend
npm.cmd install
npm.cmd run dev
Abrí la dirección que indica Vite, normalmente http://localhost:5173. El servidor de desarrollo reenvía las consultas de /indicadores a FastAPI en el puerto 8000.
Actualización diaria en Windows
La actualización local se configuró para las 18:00. El horario puede cambiarse según el uso de la PC.
1. Abrí el Programador de tareas (Windows + R, taskschd.msc) y elegí Crear tarea.
2. Usá el nombre Observatorio - Actualizar datos y Ejecutar solo cuando el usuario haya iniciado sesión. No requiere elevar privilegios.
3. En Desencadenadores, agregá una programación diaria cada un día, a la hora elegida.
4. En Acciones, agregá Iniciar un programa, con los tres campos de la tabla siguiente.
5. En Configuración, permití la ejecución a petición, habilitá la recuperación de un inicio programado omitido y elegí No iniciar una instancia nueva si la tarea ya está ejecutándose.
6. Guardá y usá Ejecutar para probarla manualmente. Después verificá las nuevas ejecuciones en ingestion_runs.
Reemplazá C:\ruta\Proyecto-Observatorio-Economico por la ruta real de tu proyecto:
Campo	Valor
Programa o script	C:\ruta\Proyecto-Observatorio-Economico\.venv\Scripts\python.exe
Agregar argumentos	"C:\ruta\Proyecto-Observatorio-Economico\actualizar_datos.py"
Iniciar en, sin comillas	C:\ruta\Proyecto-Observatorio-Economico


Esta configuración depende de que la PC esté encendida, la sesión esté iniciada, haya internet y PostgreSQL esté disponible. FastAPI, Vite y pgAdmin pueden estar cerrados durante la carga. La prueba manual desde el Programador se comprobó; la programación diaria se valida observando sus siguientes ejecuciones.

Los scripts hijos usan sys.executable, por lo que emplean el mismo Python que actualizar_datos.py. cwd=carpeta_proyecto establece la carpeta que contiene al actualizador; carpeta_proyecto es una variable con esa ruta, no el nombre literal de la carpeta.
Seguimiento y códigos de salida
En pgAdmin, desde observatorio:
SELECT id, fuente, estado, filas_procesadas, error, finalizada_en
FROM public.ingestion_runs
ORDER BY id DESC
LIMIT 10;
Cada fila representa una ejecución de carga. estado puede ser en_curso, exitosa o fallida; en una carga exitosa error queda en NULL. filas_procesadas expresa registros procesados, no necesariamente nuevos. Las fechas desde y hasta, también guardadas en la tabla, describen el rango solicitado cuando corresponde.

Una carga registra su inicio y confirma los datos junto con su finalización exitosa. Cada fuente tiene su propia transacción: si el IPC falla después de una carga exitosa del BCRA, los datos del BCRA permanecen guardados.

verificar_datos.py es una comprobación separada y no crea una fila de carga en ingestion_runs. Si detecta un problema después de las cargas, estas conservan sus registros exitosos y el proceso general devuelve un error.

Los scripts usan 0 para indicar éxito y 1 para los fallos controlados. El actualizador propaga el código no cero de la etapa que falló. Para consultar el código en PowerShell, ejecutá inmediatamente después del comando:
$LASTEXITCODE
En el Programador, 0x0 como resultado de la última ejecución indica finalización correcta. El estado Listo solo indica que la tarea no está corriendo en ese momento.
Interpretación de los indicadores
- La barra del dólar representa la variación porcentual de su promedio mensual respecto del promedio del mes calendario anterior.
- La inflación usa la variación mensual publicada para el IPC nacional.
- Una variación NULL del dólar indica que falta el mes anterior para esa comparación; una inflación NULL indica ausencia de ese dato en nuestra base. Ninguna representa automáticamente un cero.
- El mes en curso puede cambiar al incorporar más cotizaciones. Esa marca identifica el mes calendario actual; no certifica que los meses anteriores estén completos.
- Datos hasta indica la última fecha o mes almacenado. Última carga exitosa indica cuándo terminó la última carga correcta. Son conceptos distintos y pueden mostrar fechas diferentes.
Pruebas manuales de la demo
Caso	Resultado esperado
Elegir enero a octubre de 2026	Aparecen diez meses en el gráfico.
Elegir octubre de 2026 en ambos campos	Aparece un mes con 0,74 % de variación del dólar mayorista y 2,2 % de inflación.
Elegir octubre como inicio y enero como fin	Aparece un aviso de rango invertido que desaparece automáticamente.
Elegir enero de 2000 en ambos campos	Aparece un aviso de que la consulta está vacía. Al volver a un rango cargado reaparece el gráfico.
Consultar un rango cargado que incluya el mes en curso	Aparece el aviso de que su promedio y variación pueden cambiar.
Consultar un mes con dólar cargado e IPC ausente en la base	Se conserva el dólar y aparece el aviso de IPC faltante; no se sustituye por cero.
Ejecutar verificar_datos.py con el historial actual sin huecos de meses	Informa que hay cotizaciones y que no encontró meses enteros faltantes.


Los valores numéricos de septiembre y octubre corresponden a las pruebas de desarrollo y pueden cambiar si las fuentes revisan sus series. Para comprobar el aviso del mes en curso, elegí el mes actual de la ejecución, no una fecha fija.

La lógica SQL de meses faltantes también se probó manualmente con filas creadas dentro de una consulta mediante VALUES: con agosto y octubre detectó septiembre; al agregar septiembre devolvió cero filas. Esa prueba no modificó las cotizaciones reales ni ejecutó la rama de error de Python. No existe todavía una suite automatizada de regresión para estos casos.
Alcance y límites actuales
- El proyecto funciona en desarrollo local. La programación de Windows depende de esa máquina y de la sesión configurada.
- El control de meses detecta huecos internos completos; no verifica días faltantes, el inicio histórico esperado ni el atraso del último dato frente a la fuente.
- Una carga terminada correctamente no certifica que todo el histórico esté completo ni que incluya la última publicación disponible.
- La actualización reciente del BCRA no recupera por sí sola huecos históricos anteriores a su ventana de consulta.
- El gráfico consulta el histórico guardado en PostgreSQL. La cobertura del dólar y la del IPC pueden ser diferentes.