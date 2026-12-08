# Checklist previo a publicar

## Analítica

- [ ] Desplegué primero Functions `telemetry` con los orígenes exactos de producción.
- [ ] Revisé `docs/ANALITICA.md`, sus costos y el presupuesto de referencia de US$5.
- [ ] Vinculé Hosting con Cloud Logging y comprobé retención de 30 días y acceso restringido.
- [ ] Antes de habilitar GA4, desactivé Medición mejorada, publicidad y Google Signals; retención de eventos/usuarios de 2 meses sin reinicio por actividad.
- [ ] Probé las cuatro combinaciones de preferencias y Global Privacy Control, sin login.
- [ ] Comprobé eventos propios en Logging, recepción en GA4/Performance cuando se aceptan y ausencia de envíos al desactivar ambas capas del navegador.
- [ ] No desplegué contenido demo ni el modo `telemetry-test`.

## Contenido y aplicación

- [ ] Ingresé mi dominio real en `VITE_SITE_URL`, redes de contacto y foto autorizada.
- [ ] Reemplacé todas las imágenes `*-demo.svg` y enlaces de ejemplo.
- [ ] Actualicé textos bilingües y corregí fechas de experiencia.
- [ ] Verifiqué resultados medibles sin inventar logros.
- [ ] Quité referencias a empresas o pantallas no autorizadas por clientes.
- [ ] Configuré Firebase web, Auth Google, Firestore, Storage, Hosting.
- [ ] Sustituí UID dueño en `firestore.rules` y `storage.rules`.
- [ ] Ejecuté `npm run test:publication` y, con Firebase CLI y Java instalados, `npm run test:security`.
- [ ] Probé lectura anónima de publicado, bloqueo anónimo de draft y bloqueo de escritura no autorizada.
- [ ] Probé que publicado excluye proyectos ocultos y recursos no vinculados, y que Storage no permite consultas ni listados anónimos mediante el SDK.
- [ ] Si había un documento público anterior, volví a publicar desde el panel para reemplazarlo por la versión filtrada.
- [ ] Revisé los enlaces de archivos publicados anteriormente; si alguno ya no debe ser accesible, borré el archivo o revoqué su enlace en Firebase Console.
- [ ] Probé modo responsive, navegación teclado y encabezados.
- [ ] Ejecuté `npm run test:ui` y `npm run test:ui:security`; revisé las capturas de escritorio y móvil en `artifacts/ui/`.
- [ ] Probé menú móvil, idioma conservando sección, filtros, contribuciones de experiencia y vista previa privada antes de publicar.
- [ ] Ejecuté `npm run typecheck && npm run build`.
- [ ] Sincronicé el contenido SEO estático con la versión publicada en Firestore.
- [ ] Validé OG card, canonical, `sitemap.xml` y `robots.txt` en dominio final.
