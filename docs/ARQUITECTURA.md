# Arquitectura — Portafolio React/Firebase (2026)

## Objetivo

CV web vivo y bilingüe para presentar evidencias de trabajo a reclutadores de Product Management y Product Ownership, con edición segura de datos y archivos desde el navegador. El sitio funciona sin Cloud Functions y sin API propia.

```text
                  Browser / React (Vite)
                            |
             +--------------+---------------+
             |              |               |
           PÚBLICO         ADMIN           SEO/CI
          es / en         Google Auth      build local
             |              |               |
     getDoc published   save draft         published → HTML
             |          publish -> doc      sitemap/hreflang
             |              |               |
       Cloud Firestore <- rules UID ->  Firebase Hosting
                            |
                       Firebase Storage
                       imagen/PDF con lectura SDK del dueño
```

## Contrato editorial

```text
portfolio/published  → documento público con proyectos visibles y sus recursos
portfolio/draft      → contenido completo, solo lectura/escritura UID del dueño
Storage/portfolio/*  → lectura/listado SDK y carga restringidos por UID
```

- Todos los textos editables son `{es:string,en:string}`.
- `SiteContent` está tipado en `packages/content/src/types.ts`.
- `demoContent` se usa cuando la aplicación no tiene Firebase configurado. Un error de conexión a Firebase no activa datos demo.
- El panel `/es/admin` edita todas las secciones. Las imágenes se suben a Storage y sus enlaces quedan en el borrador hasta que se publique un proyecto que las utilice. Un enlace publicado sigue siendo accesible hasta borrar el archivo o revocarlo manualmente.
- Proyectos grandes: mantener pocas imágenes por caso y links a videos externos para limitar tamaño del documento de Firestore.
- Alta cantidad de contenido futuro: migrar la colección de proyectos a documentos individuales y mantener un índice público de orden. Evitar hacerlo prematuramente.

## Seguridad

El frontend es público. La protección ocurre en `firestore.rules` y `storage.rules` con UID concreto. La publicación guarda el borrador completo y una proyección pública filtrada en un mismo lote de Firestore. No confiar en variables de Vite para roles. Las configuraciones Firebase web no son claves de servicio. No publicar datos personales ni bancarios no autorizados.

## Interfaz y navegación

La portada conserva sus secciones y los proyectos sus rutas individuales. El router centraliza anclas, foco, restauración de scroll y compatibilidad con `/es/experience` y `/en/experience`. El administrador se carga bajo demanda y usa un espacio independiente del encabezado público. Los estilos se organizan en variables, base, pantallas públicas, editor y movimiento reducido.

La vista previa editorial recibe `toPublishedContent` en memoria y permite revisar portada y proyectos en ambos idiomas. No utiliza el documento público ni localStorage para almacenar el borrador de la vista previa. La validación de JSON comprueba la estructura y traducciones antes de reemplazar el contenido del editor.

La carga del borrador exige una respuesta del servidor para habilitar la edición; una copia en caché no se utiliza como comprobación de autorización. El sitio público muestra errores de carga con reintento, sin sustituir el contenido remoto por la demostración. El SDK de datos y el administrador se descargan por separado de la interfaz inicial.

## SEO sin SSR

El cliente actualiza metadatos al cambiar de idioma/página. El script local `postbuild.mjs` lee y valida `portfolio/published` por REST y genera copias HTML indexables, sitemap y robots. Si la lectura falla, detiene la compilación; `SEO_CONTENT_MODE=demo` es la única selección explícita de `demoContent`. Firestore no modifica el HTML que ya está en CDN; después de publicar textos o páginas nuevas hay que compilar y desplegar Hosting.

Las etiquetas admiten `tagsLocalized: {es: string[], en: string[]}` y conservan `tags` como alternativa para JSON anteriores. La revisión `portfolio-editorial-v1` contiene una copia pública de origen y una propuesta. Su importación compara exclusivamente campos editoriales contra el borrador cargado por identificador; conserva los registros privados y aplica traducciones por idioma y por elemento, manteniendo los cambios posteriores. Nunca publica automáticamente.

## Extensiones futuras

- Tests E2E con Playwright y Firebase Emulator Suite en CI.
- Scripts de sincronización de JSON editorial hacia datos de build para evitar edición duplicada.
- Revisión editorial de casos con versión pública/privada y checklist de anonimización.
- Integración ligera de analítica con consentimiento, si realmente necesitas medir visitas.
- Newsletter/blog sólo si lo necesita una estrategia real de contenidos.
