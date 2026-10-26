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
     getDoc published   save draft         demos estáticos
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
- `demoContent` funciona como respaldo visible sin conexión/primera instalación.
- El panel `/es/admin` edita todas las secciones. Las imágenes se suben a Storage y sus enlaces quedan en el borrador hasta que se publique un proyecto que las utilice. Un enlace publicado sigue siendo accesible hasta borrar el archivo o revocarlo manualmente.
- Proyectos grandes: mantener pocas imágenes por caso y links a videos externos para limitar tamaño del documento de Firestore.
- Alta cantidad de contenido futuro: migrar la colección de proyectos a documentos individuales y mantener un índice público de orden. Evitar hacerlo prematuramente.

## Seguridad

El frontend es público. La protección ocurre en `firestore.rules` y `storage.rules` con UID concreto. La publicación guarda el borrador completo y una proyección pública filtrada en un mismo lote de Firestore. No confiar en variables de Vite para roles. Las configuraciones Firebase web no son claves de servicio. No publicar datos personales ni bancarios no autorizados.

## SEO sin SSR

El cliente actualiza tags al cambiar de idioma/página. El script local `postbuild.mjs` genera copias HTML indexables a partir de `demoContent`, sitemap y robots. Firestore no puede modificar el HTML que ya está en CDN; para páginas nuevas o previews exactas, publicar una nueva compilación estática. Esto conserva la arquitectura sin backend.

## Extensiones futuras

- Tests E2E con Playwright y Firebase Emulator Suite en CI.
- Scripts de sincronización de JSON editorial hacia datos de build para evitar edición duplicada.
- Revisión editorial de casos con versión pública/privada y checklist de anonimización.
- Integración ligera de analítica con consentimiento, si realmente necesitas medir visitas.
- Newsletter/blog sólo si lo necesita una estrategia real de contenidos.
