# Portafolio profesional — Monorepo React + Firebase

Sitio bilingüe **es-BO / en**, pensado para reclutadores de Technical Product Manager, Product Owner y productos digitales B2B. Incluye casos de estudio, experiencia, laboratorio de IA y panel de contenido. Todas las imágenes SVG iniciales son **DEMO** y reemplazables.

Guía extendida de arquitectura: [`docs/ARQUITECTURA.md`](docs/ARQUITECTURA.md).

Analítica sin login: [`docs/ANALITICA.md`](docs/ANALITICA.md) describe el recolector propio en Functions, las preferencias ES/EN, Analytics/Performance opcionales, IP/ubicación en Hosting, consultas y controles de costo. Las tres capas se configuran de forma independiente.

## Estructura

```text
apps/web/                       React 19 + TypeScript + Vite
  src/components/               Componentes reutilizables y accesibles
  src/pages/                    Inicio, caso de estudio, admin
  src/lib/                      Firebase SDK, repositorio, SEO
  public/assets/                Recursos de ejemplo (SVG)
  public/icons/                 Favicon, icono de app
packages/content/src/           Modelos de datos, copia ES/EN, datos demo
scripts/postbuild.mjs           HTML SEO estático + sitemap + robots
firestore.rules                 Control de lectura/escritura
storage.rules                   Acceso SDK a archivos sólo para el dueño
firebase.json                   Hosting, reglas y emuladores
```

### Primer arranque

Requisitos: Node.js 22.18 o superior, npm moderno. Desde la **raíz**:

```bash
npm install
npm run dev
```

Abrir `http://localhost:5173/es` (o puerto mostrado por Vite). Panel: `http://localhost:5173/es/admin`.

En modo demostración sin Firebase, el editor se puede usar, pero los cambios se guardan **sólo en localStorage de ese navegador**. Usa **Exportar JSON** para conservar cambios. No es un CMS público hasta configurar Firebase.

### Imágenes y recursos: dos formas de trabajar

| Forma | Cómo agregar una imagen | Cuándo se ve en la web desplegada |
| --- | --- | --- |
| Archivo estático, sin Storage | Copia `foto.png` a `apps/web/public/assets/` y usa `/assets/foto.png` como URL en **Recursos** o **Imagen de portada**. | Después de `npm run build` y `firebase deploy --only hosting`. Todos los archivos de `public/` son accesibles por URL, aunque un proyecto esté oculto. |
| Firebase Storage | Con Firebase configurado, crea un recurso en `/es/admin` y usa **Seleccionar imagen o PDF**. El panel sube el archivo a Storage y coloca su URL en el recurso. | El archivo se sube de inmediato; su URL aparece en el documento público cuando publicas un proyecto vinculado o la copias a un campo público, como la portada. No hace falta volver a desplegar Hosting por cada recurso. |

Para mostrar un recurso dentro de un proyecto: edita **Recursos** (nombre, descripción ES/EN y URL o archivo), luego abre **Proyectos** y marca ese recurso en **Recursos vinculados**. El campo **Proyecto asociado (ID opcional)** del recurso no sustituye esta casilla. Para usarlo también como portada, copia su URL al campo **Imagen de portada (URL)** del proyecto. Marca **Visible en web** y pulsa **Publicar cambios**.

Un enlace de **carpeta de Google Drive** es un recurso de tipo **link**: abre la carpeta en otra pestaña; no es un video reproducible dentro de la página. Los videos de YouTube se muestran incrustados. Para un MP4, crea un recurso de tipo **Video**, pulsa **Subir vídeo MP4** y, opcionalmente, **Subir portada**. El visitante verá la miniatura, controles nativos y `preload="metadata"`; el archivo debe pesar menos de 100 MB. Si un recurso marcado como **video** usa otra URL válida, la página ofrece un reproductor MP4 nativo o un enlace externo según el formato. Para que los visitantes puedan abrir un recurso de Drive, configura su acceso como **Cualquier persona con el enlace → Lector** y pruébalo en una ventana privada. Usa un nombre descriptivo en vez de dejar “pendiente” y escribe una descripción del recurso en el campo **Alt / descripción accesible**.

Sin Firebase, **Guardar borrador** y **Publicar cambios** sólo afectan a este navegador. Antes de activar Firebase, exporta el JSON desde el panel; después configura Firebase, importa ese JSON y vuelve a publicar. Como alternativa para un sitio completamente estático, incorpora el contenido aprobado a `packages/content/src/defaults.ts`, construye y despliega Hosting. No incluyas material privado en `public/` ni en `defaults.ts`.

Ejecuta estas comprobaciones desde la raíz del proyecto. Si tu terminal está en `apps/web`, vuelve con `cd ../..`; los scripts de pruebas también funcionan directamente desde ese workspace.

```bash
npm run typecheck
npm run build
npm run test:publication
npm run preview
```

### Navegación y edición

El menú fijo lleva a Proyectos, Sobre mí, Experiencia y Contacto. Las experiencias se abren con **Ver contribuciones** y los proyectos tienen páginas propias. Cambiar de idioma conserva la página y la sección. Los proyectos destacados aparecen primero, con el orden definido en el editor dentro de cada grupo.

La portada reutiliza `caedu-ia-profile.png` cuando la fotografía está vacía o sigue apuntando a `profile-placeholder.svg`. Puedes elegir otra imagen desde Perfil sin cambiar el código.

El administrador tiene un espacio independiente del sitio público. Una cuenta sólo puede usar el editor después de cargar un borrador autorizado por las reglas; los errores de acceso muestran una pantalla restringida. Las pestañas **Español / English** cambian el idioma que editas sin borrar lo escrito en el otro.

**Guardar borrador** conserva las ediciones completas. **Vista previa** muestra en memoria el contenido filtrado que se publicará, sin guardarlo en el documento público. **Publicar** abre una revisión con proyectos y recursos incluidos; confirma para hacerlo visible. El editor avisa si intentas salir con cambios sin guardar y bloquea acciones incompatibles durante guardados y subidas.

### Revisión editorial y etiquetas ES/EN

Las etiquetas de cada proyecto se editan con las pestañas **Español / English**. Se guardan en `tagsLocalized` y los JSON anteriores siguen funcionando mediante `tags`. Los nombres de empresas, URLs, identificadores y archivos no necesitan traducirse.

La propuesta editorial está en `artifacts/editorial/revision-editorial.md`; incluye el texto anterior en ambos idiomas, las propuestas ES/EN y las dudas factuales. `portfolio-corregido.json` contiene la propuesta pública completa. **No lo uses para reemplazar un borrador con contenido privado.**

Para aplicar sólo los textos revisados, usa **Importar JSON** con `artifacts/editorial/revision-editorial.json` en el administrador actualizado. Esta revisión compara los campos con la copia revisada, conserva proyectos privados y cambios ajenos a los textos, aplica los elementos sin conflicto y conserva los cambios posteriores por elemento. Primero revisa la propuesta, luego importa, abre la vista previa en ambos idiomas, guarda y publica. Importar no guarda ni publica automáticamente.

Para reproducir la propuesta desde su copia de origen, usa `npm run editorial:prepare`. La copia pública se obtiene con `node scripts/editorial-snapshot.mjs` y se conserva en `artifacts/editorial/published-before.json`; el comando se niega a sobrescribir una copia existente. No vuelvas a obtenerla para ocultar conflictos: revisa los cambios nuevos antes de preparar otra propuesta.

### Contenido para buscadores

`npm run build` consulta `portfolio/published` del proyecto configurado en `VITE_FIREBASE_PROJECT_ID`. Genera el HTML inicial, los metadatos y el sitemap con esos datos públicos. Si falta la configuración o falla la lectura/validación, la compilación se detiene. No usa el borrador ni sustituye un error de producción por contenido demo.

Después de publicar cambios editoriales, ejecuta `npm run build` y `firebase deploy --only hosting` para actualizar también las vistas estáticas para buscadores y enlaces compartidos. La app carga los cambios desde Firestore; el HTML estático sólo cambia con ese despliegue. Para una compilación de demostración explícita sin Firebase usa `npm run build:demo` (`SEO_CONTENT_MODE=demo`).

### Pruebas de interfaz

Después de instalar dependencias, ejecuta `npx playwright install chromium` una vez. `npm run test:ui` verifica navegación, edición bilingüe, vista previa, publicación local y tamaños de pantalla; guarda capturas en `artifacts/ui/`. `npm run test:ui:security` requiere Firebase CLI y Java y verifica el editor contra los emuladores del proyecto de demostración `demo-portfolio-security`. Estas pruebas no modifican el proyecto real.

Si Firebase no permite cargar el contenido publicado, la web informa del error y ofrece reintentar. Los datos demostrativos se utilizan al trabajar sin configuración Firebase; no sustituyen una publicación remota que ha fallado.

## Firebase con SDK client: sin Functions ni API propia

1. Crea un proyecto en [Firebase Console](https://console.firebase.google.com/).
2. Activa **Authentication → Google**, **Cloud Firestore**, **Cloud Storage** y **Firebase Hosting**. Actualmente [Cloud Storage requiere el plan Blaze](https://firebase.google.com/docs/storage/faqs-storage-changes-announced-sept-2024); comprueba los límites y configura alertas de presupuesto antes de usarlo.
3. Copia `apps/web/.env.example` a `apps/web/.env` y completa las variables de configuración web (no son credenciales de Admin SDK). Agrega `VITE_SITE_URL=https://tu-dominio.web.app` y deja `VITE_USE_EMULATORS` comentado para conectarte al proyecto real. Reinicia Vite si acabas de crear o modificar `.env`.
4. Inicia sesión en `/es/admin` con Google. Si Firebase rechaza `localhost`, añádelo en Authentication → Settings → Authorized domains; [los proyectos nuevos ya no lo incluyen automáticamente](https://firebase.google.com/docs/auth/faq-and-troubleshooting). En Firebase Console → Authentication → Users, copia tu **UID** (no tu email).
5. Sustituye `Xx6SfdN609eD6HIFRgq3kGaGOmq1` en **firestore.rules y storage.rules**, por tu UID. Sin este cambio, la escritura permanece denegada.
6. Instala CLI: `npm install -g firebase-tools` y ejecuta `firebase login`. Copia `.firebaserc.example` a `.firebaserc`, actualiza tu proyecto.
7. Desde la raíz, publica primero reglas: `firebase deploy --only firestore:rules,storage`. Después construye: `npm run build`. Y publica la web: `firebase deploy --only hosting`.
8. Regresa al panel, inicia sesión, completa la información y haz clic en **Publicar cambios**. Se guardará en `portfolio/published`, que puede leer cualquiera.

**Muy importante:** El SDK web no equivale a permisos de escritura. Firestore/Storage validan autorización en Security Rules. No uses llaves JSON de Service Account en el frontend, `.env` ni el repositorio. Configura dominios autorizados en Firebase Authentication. No abras `allow write: if true`.

### Borradores y publicación

- `portfolio/draft`: conserva el contenido completo y sólo el UID dueño puede leerlo o escribirlo.
- `portfolio/published`: lectura pública, escritura únicamente del UID dueño. Contiene sólo proyectos marcados como visibles y recursos vinculados a esos proyectos; perfil, experiencia, formación, habilidades y SEO también son públicos.
- `portfolio/*` (Firebase Storage): sólo el UID dueño puede subir, consultar o enumerar archivos mediante el SDK. El enlace de descarga de un archivo funciona como un enlace de acceso: permanece en el borrador privado hasta que se publica un proyecto que lo utiliza o se copia a otro campo público.
- No hay Cloud Functions, Admin SDK de ejecución ni servidores propios en la web.

La importación/exportación JSON permite versionar contenido aparte del diseño. La biblioteca de recursos admite imágenes, PDF, MP4, YouTube y enlaces externos. Un enlace de descarga ya publicado puede seguir funcionando aunque quites el recurso de la página. Al reemplazar o quitar un recurso en Firestore, el archivo subido no se borra ni se revoca automáticamente: bórralo o revoca su enlace manualmente desde Firebase Console si ya no debe ser accesible. No compartas enlaces de archivos que todavía estén en borrador.

Si ya existía un `portfolio/published` creado con la versión anterior, vuelve a publicar desde el panel para reemplazarlo por la proyección filtrada. Revisa por separado cualquier enlace de descarga que ya se haya compartido. No pongas información privada en `packages/content/src/defaults.ts` ni en `apps/web/public`: ambos se distribuyen con la web.

Para probar las reglas con Auth, Firestore y Storage locales, instala Firebase CLI y Java, y ejecuta `npm run test:security` desde la raíz. La prueba usa un proyecto de demostración, toma el UID dueño de `firestore.rules`, comprueba que coincide con `storage.rules` y verifica la descarga pública de una imagen vinculada.

## Edición cotidiana

| Cambio | Dónde hacerlo |
| --- | --- |
| Titular, contacto, fotografía y textos | `/es/admin` → Perfil |
| Añadir/reordenar casos | `/es/admin` → Proyectos (el orden es de la lista) |
| Trabajos previos | `/es/admin` → Experiencia |
| Educación y habilidades | `/es/admin` → Formación y Perfil |
| Capturas, PDF, videos y enlaces | `/es/admin` → Recursos |
| SEO y redes sociales | `/es/admin` → SEO y enlaces |
| Textos del menú/interfaz | `packages/content/src/copy.ts` |
| Datos demo | `packages/content/src/defaults.ts` |
| Contenido indexable estático de producción | `portfolio/published`, leído durante `npm run build` |
| Diseño | `apps/web/src/styles/main.css` |
| Favicon y vista OG inicial | `apps/web/public/icons/` y `apps/web/public/assets/og-default.png` |

**Bilingüe:** todos los textos personales, proyectos, experiencia, recursos y SEO se editan en ES y EN. La navegación y botones están en `copy.ts`.

### Recursos fake y sustitución

- `profile-placeholder.svg` → fotografía real, retrato cuadrado recomendado.
- `homengine-demo.svg` → capturas autorizadas de HomEngine.
- `fintech-demo.svg` → capturas públicas o mockups anonimizados; evita información bancaria y de usuarios.
- `ai-demo.svg` → diagrama/video del laboratorio real.
- `og-default.png` → imagen social 1200×630; se recomienda PNG/JPG para mejor compatibilidad.
- `contacto@tu-dominio.com` y `github.com/tu-usuario` son placeholders; no se muestran como enlaces utilizables en la portada hasta cambiarlos.
- No se incluyen teléfonos, direcciones privadas ni credenciales del CV original.

Para asignar una imagen como portada, copia la URL que devuelve Storage en la sección **Recursos** y pégala en el campo **Imagen de portada** del proyecto. Después asocia el recurso al proyecto marcando su checkbox.

## SEO, indexación y limitación importante de Firebase client-only

El `index.html` incluye: `title`, descripción, viewport, robots, canonical, hreflang ES/EN, Open Graph, Twitter Card, favicon, manifest y tema. `scripts/postbuild.mjs` genera HTML inicial indexable desde el documento público real (ES/EN y páginas de los proyectos), `sitemap.xml`, `robots.txt`, e incluye Schema.org (`Person` / `CreativeWork`). Sólo `SEO_CONTENT_MODE=demo` selecciona datos de demostración.

**Limitación real:** cambios publicados sólo en Firestore son visibles en el navegador mediante el SDK, pero los robots de redes sociales y buscadores que no ejecuten JS pueden seguir viendo los datos de la **última compilación**. Para que un proyecto nuevo y el SEO de textos nuevos queden indexados de forma robusta sin SSR/backend:

1. Revisa el contenido y publícalo desde el administrador.
2. Ejecuta `npm run build`: leerá y validará `portfolio/published`.
3. Ejecuta `firebase deploy --only hosting` para actualizar las páginas estáticas.

No basta con editar sólo `seo` en Firestore para modificar los previews sociales. Esto es una limitación del hosting estático + CMS client-side, no un fallo de código. Para contenido con publicación frecuente y SEO automático por proyecto, cambiaría a generación estática en CI con origen editorial o a SSR, pero eso excede la restricción actual de Firebase SDK client-only.

`VITE_SITE_URL` **debe** tener el dominio real antes de compilar para evitar `canonical`, hreflang y sitemap con dominio ficticio.

## Seguridad y calidad

- Privilegios sólo para UID configurado; Security Rules bloquean todo lo demás.
- Las credenciales de configuración web Firebase son públicas por diseño; restringe claves API, habilita Authentication y controla permisos con reglas.
- Subidas de imágenes y PDF de hasta 10 MB; vídeos MP4 de hasta 100 MB. Clips de YouTube mediante URL validada.
- Prevención de URLs inseguras en enlaces de medios; embeds permitidos sólo para YouTube.
- Metadatos bilingües, rutas predecibles, accesibilidad de navegación y diseño responsive.
- Recomendado antes de lanzar: ejecutar emuladores y probar reglas con usuarios autenticados/no autenticados, activar App Check, revisar consentimiento de publicación de marcas y capturas, Lighthouse y un test E2E real.
- No subas documentos internos, usuarios bancarios, tokens, claves ni datos financieros privados a recursos que vayas a publicar.

## Rutas

`/es`, `/en`, `/es/projects/homengine`, `/en/projects/homengine`, `/es/projects/productos-fintech`, `/es/projects/ai-lab`, `/es/admin`, `/en/admin`.

> Los ejemplos usan conocimientos compartidos por el propietario del portafolio, pero las imágenes son ilustraciones ficticias y los resultados no medidos se reconocen explícitamente. Revisa el contenido antes de hacerlo público.
