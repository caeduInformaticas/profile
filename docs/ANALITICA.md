# Analítica del portafolio

## Tres capas independientes

| Capa | Antes de decidir / rechazar Google | Después de aceptar Google | Consola |
| --- | --- | --- | --- |
| Registros técnicos Hosting | Activos si se habilita la integración | Activos | Cloud Logging |
| Estadística propia | Activa salvo desactivación o Global Privacy Control | Igual | Observability Analytics / Logs Explorer |
| GA4 y Firebase Performance | Sin cargar SDK ni enviar eventos | Activos si están configurados | Google Analytics / Firebase Performance |

No se usa Auth para visitantes, ni siquiera Auth anónimo. La preferencia `portfolio-privacy-v1` contiene solo dos elecciones y vencimiento (183 días), no identifica visitantes. Rechazar **analítica opcional** no desactiva la estadística propia. Preferencias permite desactivar ambas; los logs del servidor siguen funcionando. GPC prevalece sobre una elección anterior. Los payloads estadísticos no llevan IP, pero los logs de transporte pueden contenerla: no se afirma que toda la infraestructura sea anónima ni que la medición esté universalmente exenta de consentimiento.

## Activación y despliegue

Requiere Node 22.18+, Firebase CLI y el proyecto real en Blaze. No ejecutar `firebase init` sobre la configuración existente.

1. `npm ci`, `npm run typecheck`, `npm run test:telemetry`, `npm run test:publication` y `npm run test:ui:telemetry`.
2. Copiar `apps/telemetry/.env.example` a `.env.PROJECT_ID` en la misma carpeta. Completar `TELEMETRY_ALLOWED_ORIGINS` con **orígenes exactos** separados por comas (sin rutas ni `/` final). Incluir el dominio propio y los dominios de Hosting realmente usados. Mantener `TELEMETRY_INGESTION_ENABLED=true`.
3. Desplegar primero `firebase deploy --only functions:telemetry --project PROJECT_ID`. La compilación empaqueta el contrato compartido: el artefacto desplegado no depende de otros workspaces. El recolector usa `us-central1`, Node 22, 256 MiB, min 0/max 1 instancias, concurrencia 20 y timeout 10 s.
4. Firebase Console → configuración del proyecto → Integraciones → Cloud Logging → vincular únicamente el sitio de producción. Habilitar la API de Logging si hace falta. Esta vinculación es diferente de los logs automáticos de Functions.
5. En Logs Storage verificar retención **30 días**, una sola copia por destino y acceso restringido al propietario. Para consultas SQL habilitar Observability Analytics en el bucket de logs, sin crear un dataset vinculado a BigQuery. No cambiar retenciones de recursos ajenos.
6. Firebase Console → Integraciones → Google Analytics: reutilizar propiedad/flujo web existente. En GA4 → Administrar → Flujos de datos → Web, **desactivar Medición mejorada** (incluidos cambios del historial, clics salientes, formularios, descargas y videos). El código registra esos eventos explícitamente. Configurar retención de eventos/usuarios a **2 meses**, desactivar reinicio de retención por actividad, Google Signals y funciones publicitarias. No activar GA4 en el frontend antes de verificar estos ajustes: `send_page_view:false` por sí solo no desactiva el historial automático.
7. Configurar `apps/web/.env`: `VITE_BASIC_TELEMETRY_ENABLED=true`; `VITE_PERFORMANCE_ENABLED=true`; `VITE_ANALYTICS_ENABLED=true` **solo después del paso anterior**; `VITE_FIREBASE_MEASUREMENT_ID=G-...`; `VITE_APP_VERSION` con versión técnica o commit corto. No incluir secretos.
8. `npm run build` (lee contenido público real) y `firebase deploy --only hosting --project PROJECT_ID`. No desplegar un `build:demo` a producción.
9. Validar como visitante sin login. Rechazar Google, abrir proyecto/cambiar filtro, esperar 15 s: `/api/telemetry` debe responder 204 y aparecer `portfolio_telemetry` en Logging. Aceptar Google y verificar eventos en DebugView usando Google Analytics Debugger durante la prueba, y datos/trazas en Performance. Desactivar ambas y comprobar que no hay nuevos envíos del navegador. Los datos de Google no son necesariamente inmediatos.

Los SDK se cargan después de aceptar y el recolector debe tolerarse como no disponible: nunca se bloquea la navegación por un error de medición. Al retirar una preferencia se descartan eventos en cola y se cancelan solicitudes propias pendientes; no pueden recuperarse las ya entregadas.

## Contrato y catálogo

Fuente: `packages/telemetry/src/index.ts`. `npm run telemetry:contract` genera `docs/telemetry.openapi.json`; `node scripts/telemetry-contract.mjs --check` comprueba que no esté desactualizado.

`POST /api/telemetry`: JSON `{schema:1,events:[...]}`, hasta 20 eventos y 16 KiB UTF-8. No acepta propiedades desconocidas ni campos de texto libre. Se verifican Origin y Sec-Fetch-Site. Respuestas: 204, 400, 403, 405, 413, 415, 429 y 503. Un 204 también puede indicar que el interruptor administrativo está apagado. No hay reintentos ni entrega garantizada.

Cada evento contiene `name`, `page` (`home`, `project`, `privacy`, `not_found`), `locale`, `version`, `device`, `browser` y `params`. No se envían rutas arbitrarias, query strings, referrer completo, emails, contenido de archivos, stack traces, IDs de usuario/sesión ni marcas de tiempo del visitante. Los IDs de proyectos/recursos son identificadores públicos técnicos, no textos o URLs. El backend agrupa eventos iguales en el lote y añade `count`.

| Evento | Parámetros |
| --- | --- |
| `page_view` | Ninguno; una vista por cambio de ruta normalizada, no anclas |
| `project_view` | `project_id` |
| `section_view` | `section`, una exposición por vista |
| `scroll_depth` | `percent`: 25, 50, 75, 90 |
| `project_filter` | `category` |
| `experience_expand` | `resource_id` |
| `language_change` | `language` |
| `resume_click` | Ninguno |
| `contact_click`, `contact_copy` | `channel`: email, linkedin, github |
| `resource_open` | `resource_id`, `kind` |
| `video_start`, `video_complete` | `resource_id` |
| `video_progress` | `resource_id`, `percent`: 25, 50, 75 |
| `exception` | `operation`, `code` normalizado, `fatal` |
| `performance` | `metric`: LCP, CLS, INP, FCP, TTFB, content_load; `value` |

Las métricas web se asocian al documento de entrada: no se reinician artificialmente con cada ruta SPA. Las observaciones no disponibles se omiten. Si se desactiva medición durante el documento, se descartan métricas de ciclo de vida para no reenviar periodos sin medición. El contenido puede seguir midiéndose en operaciones nuevas. Las reproducciones internas de YouTube no se miden; los MP4 nativos sí. Clic en CV no demuestra lectura/descarga; clic en correo no demuestra envío.

Se envían lotes cada 15 s, a 20 eventos o al ocultar/salir; máximo 100 pendientes en memoria, sin persistencia, credenciales ni reintentos. No se crean perfiles ni conteos fiables de personas únicas. Bots pueden falsificar eventos; Origin no autentica una petición. El límite de 5 solicitudes/s y ráfaga de 20 es **por instancia, en memoria**, no una cuota global durable.

GA4 replica los eventos aceptados y agrega sus métricas propias de sesiones. Registrar dimensiones de evento para `locale`, `app_version`, `app_area`, `project_id`, `resource_id`, `category`, `channel`, `operation`, `code` y `metric`. Marcar `contact_click` y `resume_click` como eventos clave. Filtrar `app_area=public` en informes públicos; administración solo registra errores clasificados y trazas explícitas. No sumar GA4 con el recolector: se solapan.

## Consultas

Logs Explorer, estadísticas propias:

```text
resource.type="cloud_run_revision"
resource.labels.service_name="telemetry"
jsonPayload.message="portfolio_telemetry"
```

Hosting, IP y ubicación aproximada (no unir con identificadores de GA4 o lotes estadísticos):

```text
resource.type="firebase_domain"
logName="projects/PROJECT_ID/logs/firebasehosting.googleapis.com%2Fwebrequests"
```

Mostrar `httpRequest.remoteIp`, `jsonPayload.remoteIpCountry`, `jsonPayload.remoteIpCity`, `httpRequest.userAgent`, `httpRequest.requestUrl`, `httpRequest.status`, `httpRequest.latency` y `httpRequest.cacheHit`. Filtrar errores con `httpRequest.status>=400`. Si el nombre del log difiere, empezar solo con `resource.type="firebase_domain"` y seleccionar el log webrequests existente.

Observability Analytics: sustituir `PROJECT_ID.LOCATION.BUCKET.LOG_VIEW` por la vista que muestra la consola (normalmente `PROJECT_ID.global._Default._AllLogs`).

```sql
SELECT DATE(timestamp) AS day,
       JSON_VALUE(event, '$.name') AS event_name,
       JSON_VALUE(event, '$.page') AS page,
       SUM(CAST(JSON_VALUE(event, '$.count') AS INT64)) AS total
FROM `PROJECT_ID.LOCATION.BUCKET.LOG_VIEW`,
UNNEST(JSON_QUERY_ARRAY(json_payload, '$.events')) AS event
WHERE JSON_VALUE(json_payload, '$.message') = 'portfolio_telemetry'
GROUP BY day, event_name, page
ORDER BY day DESC, total DESC;
```

Para clics, agrupar también por `$.params.channel` / `$.params.resource_id`; para errores por `$.params.code` y `$.params.operation`; para dispositivos por `$.device` / `$.browser`. Para rendimiento usar `$.params.metric` y media ponderada `SUM(value * count) / SUM(count)`; **CLS no se mide en milisegundos**, las demás métricas sí. No interpretar solicitudes de imágenes/CSS como visitas ni latencia de Hosting como tiempo de renderizado.

## Presupuesto y operación

Crear un presupuesto mensual de referencia de **US$5** con umbrales 50/80/100 % en Cloud Billing. Identificar el proyecto y revisar servicios incluidos (Functions/Cloud Run, Logging, Build, Artifact Registry y tráfico). Los costos existentes de Firestore/Storage/Hosting son independientes y las cuotas gratuitas se comparten por proyecto/cuenta según servicio. No crear presupuestos duplicados si ya existe uno aplicable.

Estimaciones de **volumen**, suponiendo 20 eventos y 4 lotes por vista y aproximadamente 300 bytes por evento antes de sobrecarga:

| Vistas/mes | Eventos | Solicitudes | Payload estadístico aproximado |
| --- | ---: | ---: | ---: |
| 1.000 | 20.000 | 4.000 | 6 MB |
| 10.000 | 200.000 | 40.000 | 60 MB |
| 100.000 | 2.000.000 | 400.000 | 600 MB |

Son hipótesis de capacidad, no promesas de factura. Logging incluye 50 GiB/mes por proyecto; Compute, tráfico, builds y artefactos tienen sus propias tarifas/cuotas. Revisar uso real tras 24–48 h. Configurar limpieza de imágenes de Functions para no acumular versiones antiguas. `maxInstances` y las alertas no son un límite monetario duro; peticiones rechazadas también pueden generar costos.

Apagado: poner `TELEMETRY_INGESTION_ENABLED=false` y redesplegar Functions para dejar de ingerir. Para detener nuevas solicitudes del cliente, poner `VITE_BASIC_TELEMETRY_ENABLED=false`, compilar y desplegar Hosting. Si hay abuso directo del endpoint, retirar temporalmente la función y la regla `/api/telemetry`; no basta con ocultar la URL o cambiar Origin. Mantener el resto del sitio operativo. Desactivar Google con sus interruptores de frontend. No apagar la facturación del proyecto como mecanismo de control, porque afectaría servicios existentes.

## Evidencia de pruebas

`test:telemetry` prueba contrato, rechazo de campos privados, límites, agrupación, fallos de logs, preferencias y cola. `test:ui:telemetry` usa Chromium y adaptadores de SDK **solo en modo telemetry-test y localhost**: prueba las cuatro preferencias, retirada durante la carga, GPC, navegación y no envío de IDs/tokens. Ese modo nunca debe desplegarse. Los adaptadores verifican la integración local, no acreditan recepción en Google. La verificación real en las tres consolas se registra por separado.

Fuentes: [Hosting logs](https://firebase.google.com/docs/hosting/web-request-logs-and-metrics), [precios](https://firebase.google.com/pricing), [Logging](https://cloud.google.com/products/observability/pricing), [presupuestos](https://cloud.google.com/billing/docs/how-to/budgets), [GA4 SPA](https://developers.google.com/analytics/devguides/collection/ga4/views), [Performance web](https://firebase.google.com/docs/perf-mon/get-started-web).
