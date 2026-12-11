# Instrucciones para Codex — Gijón Gastronómico

## 1. Objetivo

Implementa una web pública, responsive, rápida y elegante que permita explorar los restaurantes de Gijón recomendados por su autor mediante un mapa interactivo y un listado sincronizado. No es una plataforma de reseñas colectivas: las puntuaciones y recomendaciones gastronómicas son exclusivamente las del autor.

El nombre provisional es **Gijón Gastronómico**. Centraliza el nombre, textos de identidad y configuración en un único módulo para poder cambiarlos fácilmente. Idioma de toda la interfaz: español de España.

Entrega código funcional, no solamente un prototipo, una descripción o capturas. Revisa primero los archivos existentes, conserva el trabajo útil y evita sobrescribir datos del usuario. Si el directorio está vacío, inicializa el proyecto. Implementa, prueba y documenta la aplicación en el repositorio local; no publiques ni realices operaciones remotas destructivas sin autorización.

## 2. Arquitectura y restricciones

- React + TypeScript en modo estricto, Vite, Leaflet y React-Leaflet (elige versiones estables compatibles; verifica sus peer dependencies). CSS moderno con variables de diseño; no incorporar un framework pesado si no hace falta.
- SPA estática sin backend, base de datos, cuentas, autenticación ni APIs de pago. No necesita Python, Docker ni FastAPI. No requiere claves de API para el MVP.
- Usar `restaurantes_gijon.json` como fuente de verdad editable, con los 21 restaurantes iniciales. Buscar primero en la raíz y trasladar una copia a `src/data/restaurantes_gijon.json` si procede. Si falta, notificarlo explícitamente; no sustituirlo por datos ficticios.
- Mapa de Leaflet con cartografía OpenStreetMap como proveedor inicial de bajo tráfico; atribución visible y configuración del proveedor centralizada. Cumplir la política de teselas: https://operations.osmfoundation.org/policies/tiles/ . No precargar masivamente, descargar zonas para uso offline, alterar cabeceras para ocultar el referente ni impedir la caché normal del navegador. Incluir en la web un contacto real del responsable si se usa ese proveedor; no inventar una dirección de correo. Documentar la configuración y dejar su confirmación como requisito de publicación. Para mayor tráfico, cambiar a un proveedor con capacidad y condiciones adecuadas.
- Hosting: GitHub Pages mediante GitHub Actions, plan gratuito para repositorios públicos. Sin dependencias de servidores en tiempo de ejecución. El código y el JSON publicado serán públicos; no introducir secretos o datos personales innecesarios.
- Evitar rutas SPA que requieran reescrituras del servidor. Para compartir una ficha usar `?restaurante=slug` y conservar la ruta base. Configurar `base` de Vite para funcionar tanto en local como en `https://usuario.github.io/repositorio/`, y con dominio propio si se configura (por ejemplo, variable `BASE_PATH`, valor `/` para dominio raíz y `/<repo>/` para Pages de proyecto). No hardcodear el usuario de GitHub ni el nombre del repositorio.

## 3. Datos y geolocalización

El JSON existente es un array de objetos con esta estructura real:

```json
{
  "nombre": "Restaurante Ciudadela",
  "precio": "$$$",
  "direccion": "Calle Capua, 7, 33202 Gijón, Asturias, España",
  "platos": ["Fabada", "Callos", "Solomillo"],
  "estrellas": 5
}
```

Mantener los campos existentes, las valoraciones originales y todos los platos. No cambiar puntuaciones, rellenar platos inexistentes ni redondear decimales. Una recomendación general, como la de Casa Gabriel, es válida aunque no contenga tres platos. No confundir puntuaciones del autor con las de Google.

Definir tipos y validación de datos:

```ts
type Precio = '$' | '$$' | '$$$' | null;
interface Restaurante {
  nombre: string;
  precio: Precio;
  direccion: string;
  platos: string[];
  estrellas: number; // finito, entre 0 y 5 inclusive
  id?: string;       // identificador estable, único
  latitud?: number | null;
  longitud?: number | null;
  fuenteDireccion?: string;
  fuenteCoordenadas?: string;
  fuentePrecio?: string;
  fechaVerificacion?: string; // ISO YYYY-MM-DD
  comentario?: string; // solamente si el autor lo facilita
}
```

Asignar identificadores estables a los registros (slug con sufijo si colisiona). Validar campos obligatorios, valores permitidos, IDs únicos, coordenadas finitas y rangos geográficos; latitud y longitud deben aparecer juntas o ambas faltar. El tipo TypeScript por sí solo no valida JSON: incorporar una validación ejecutable en build y tests. Conservar el contenido original durante la migración.

### Coordenadas y verificación

El JSON original **no contiene coordenadas** y sus precios son orientativos, no una copia verificada de los símbolos de Google. Antes de publicar, contrastar las direcciones con fuentes independientes aptas para reutilización (web oficial del restaurante, datos abiertos o confirmación del autor), y los rangos de precio con cartas oficiales o estimación del autor. No hacer scraping de Google Maps ni almacenar datos restringidos de Places/Geocoding API en el JSON. No mostrar el precio como dato oficial de Google. Si no se logra verificar, conservar la dirección como pendiente y etiquetar los precios como orientativos; usar `null` si no hay estimación fiable.

Obtener coordenadas mediante verificación manual en OpenStreetMap u otra fuente cuya licencia permita su uso; registrar su procedencia. Preferir este método para los 21 restaurantes. Se puede crear una herramienta local de importación de coordenadas desde un CSV/JSON revisado, sin llamadas de red, que empareje por ID y no sobrescriba coordenadas confirmadas sin opción explícita. No consultar geocodificadores por cada visita ni en CI. No incorporar un geocodificador público genérico ni autocompletado externo. Si más adelante se desea automatizar la geocodificación, requiere una decisión explícita sobre proveedor, licencia y límites de uso. La política del servicio público Nominatim es https://operations.osmfoundation.org/policies/nominatim/ ; no integrarlo automáticamente.

Nunca inventar coordenadas, utilizar el centro de Gijón como coordenada de un restaurante o asumir que la primera coincidencia es correcta. Si no hay coordenadas verificadas, mostrar el registro en el listado y el detalle con aviso «Ubicación pendiente de verificar» y sin marcador. No bloquear la web por este motivo. Generar un informe local de registros pendientes y dejar la verificación de los 21 como criterio de preparación para publicación. Mantener la app funcional aunque no haya conexión al proveedor de teselas.

## 4. Experiencia de usuario

### Escritorio

- Cabecera con identidad de la web, subtítulo «Mis restaurantes favoritos de Gijón» y acceso a los filtros. Breve nota de autoría: selección y puntuaciones personales, no reseñas agregadas.
- Cuerpo principal dividido en un panel de listado (aprox. 360–420 px, scroll independiente) y el mapa ocupando el resto de la pantalla. En pantallas intermedias ajustar el reparto sin provocar scroll horizontal.
- El mapa comienza centrado aproximadamente en Gijón (43.54, -5.66, zoom 13) o encuadrando los marcadores válidos con `fitBounds` inicial. Si hay un único marcador, limitar el zoom. Permitir zoom, desplazamiento y botón «Ver todos» para encuadrar resultados. No recentrar automáticamente cada vez que cambia una interacción no relacionada.
- Marcadores diferenciados por puntuación, con la nota numérica visible (por ejemplo, 5 y 4). Marcador seleccionado más destacado; no depender únicamente del color. No mostrar precios como si fueran puntuaciones. Usar agrupación de marcadores solo si mejora la legibilidad al crecer el catálogo; no es necesaria para 21 locales.
- Clic en marcador: seleccionar restaurante, abrir ficha, destacar y desplazar su tarjeta a la vista. Clic en tarjeta: seleccionar y centrar el mapa en su marcador si existe. Cerrar ficha sin perder filtros. Al seleccionar un restaurante sin coordenadas, no mover el mapa a una posición inventada.

### Móvil

- Diseño mobile-first con selector «Mapa / Lista», conservando búsqueda, filtros y selección al alternar. Mapa con altura útil y controles táctiles; ficha seleccionada como panel inferior accesible con botón de cierre, scroll propio cuando haga falta y sin tapar la atribución.
- No exigir hover. Botones y zonas táctiles de al menos 44 px cuando sea viable. Probar a 360, 390, 768 y 1440 px; evitar desbordamiento horizontal.
- Gestionar correctamente el cambio de tamaño del contenedor Leaflet (por ejemplo `invalidateSize` mediante observación del tamaño o al volver a mostrar el mapa). No solicitar geolocalización del visitante en el MVP.

### Tarjetas y ficha de detalle

- Nombre, puntuación numérica sobre 5 y estrellas gráficas (admitir fracciones, mostrar 0 correctamente), rango de precio, dirección y recomendaciones.
- En el detalle, sección «Qué pedir» con todos los platos del registro; respetar aclaraciones como «en temporada» o «según menú». Si hay comentario del autor, mostrarlo como opcional.
- Etiquetar «Mi valoración» o «Valoración del autor», y los precios como «Precio orientativo». Si el precio es nulo, mostrar «Precio no disponible». No confundir el número de dólares con euros exactos; leyenda aproximada opcional: `$` menos de 20 €, `$$` 20–menos de 40 €, `$$$` desde 40 € por persona, estimaciones revisables.
- Botón «Cómo llegar» que abre Google Maps mediante una URL de direcciones estándar con el destino codificado (`https://www.google.com/maps/dir/?api=1&destination=...`), sin claves ni extracción de datos. Usar nombre y dirección verificada, o coordenadas verificadas; si está pendiente, indicar que la ubicación debe confirmarse. Enlaces externos con `noopener noreferrer` si abren otra pestaña.
- Botón «Compartir» opcional: copiar URL a la ficha usando el ID estable, y fallback si el portapapeles no está disponible. Si se abre una URL con un ID desconocido, mantener lista y mapa operativos.
- No generar reseñas, imágenes de restaurantes, horarios, cocinas, etiquetas gastronómicas o fotos ficticias. No descargar imágenes de Google ni usar fotos sin licencia.

### Búsqueda, filtros y ordenación

- Búsqueda instantánea local por nombre, plato y dirección, insensible a mayúsculas y tildes; normalizar Unicode. Sin peticiones externas.
- Filtro por puntuación mínima: todas, 3+, 4+, 4.5+, 5. Filtro multiselección por precio `$`, `$$`, `$$$` y sin precio. Aplicar búsqueda y filtros mediante AND; precios seleccionados entre sí mediante OR. Sin selección de precio significa todos.
- Ordenación por puntuación descendente (desempate nombre), nombre A–Z y precio ascendente (desconocidos al final). El orden cambia la lista, no las coordenadas.
- Listado y mapa deben representar exactamente los mismos resultados filtrados, salvo los registros sin ubicación (mostrarlos en lista y señalar cuántos no pueden dibujarse). Contador de resultados y acción «Limpiar filtros». Si la selección queda fuera del filtro, limpiar la selección y la ficha. Estado vacío con mensaje y botón de restaurar filtros.
- No filtrar inicialmente según área visible del mapa; al moverlo no desaparecen restaurantes de la lista. No introducir filtros de tipo de cocina hasta que exista información proporcionada por el autor.

## 5. Dirección visual

Crear una web gastronómica moderna y cuidada, no un dashboard corporativo. Inspiración editorial mediterránea/asturiana: marfil cálido `#FAF8F3`, verde profundo `#23483C`, terracota `#B85D43` para detalles y texto oscuro `#202823`. Mantener contraste WCAG AA y ajustar tonos si no superan el contraste necesario. Tipografía de títulos serif con fallback local (Georgia), cuerpo sans-serif del sistema, sin dependencia obligatoria de fuentes externas. Espaciado generoso, esquinas discretas y sombras ligeras. Iconos SVG o librería ligera, no emojis como interfaz principal. Evitar gradientes innecesarios, animaciones pesadas y cabeceras gigantes que resten espacio al mapa.

Incluir foco visible, etiquetas accesibles para controles, navegación por teclado de lista y filtros, anuncios de resultados cuando corresponda y respeto de `prefers-reduced-motion`. El listado debe ofrecer una alternativa completa a la interacción con el mapa. No convertir toda la interfaz en una colección de tarjetas ornamentales; el mapa es el protagonista.

## 6. Estructura orientativa

```text
.
├── .github/workflows/deploy.yml
├── public/
│   └── favicon.svg
├── src/
│   ├── components/
│   │   ├── Header.tsx
│   │   ├── Filters.tsx
│   │   ├── RestaurantList.tsx
│   │   ├── RestaurantCard.tsx
│   │   ├── RestaurantDetail.tsx
│   │   ├── RestaurantMap.tsx
│   │   └── Rating.tsx
│   ├── data/restaurantes_gijon.json
│   ├── lib/
│   │   ├── config.ts
│   │   ├── filters.ts
│   │   └── validation.ts
│   ├── types/restaurant.ts
│   ├── styles/
│   ├── App.tsx
│   └── main.tsx
├── scripts/                    # validación y herramientas locales opcionales
├── tests/
├── index.html
├── package.json
├── package-lock.json
├── vite.config.ts
├── tsconfig.json
├── .gitignore
└── README.md
```

Adapta la estructura si el proyecto ya existe. Centraliza estado de filtros, selección y datos en React (no Redux para este tamaño). Deriva resultados filtrados de ese estado. Importa el CSS de Leaflet y verifica que sus iconos o los marcadores personalizados funcionan en build, incluso con subruta. Para construir marcadores personalizados no inyectes HTML sin escapar proveniente de JSON. No uses `dangerouslySetInnerHTML` con datos de restaurantes. No introducir secretos ni dependencias innecesarias.

## 7. Desarrollo y despliegue

- Incluir scripts `dev`, `build`, `preview`, `lint`, `test` (modo no interactivo para CI) y `validate:data` en `package.json`. Elegir una versión LTS de Node compatible con Vite y dependencias, documentarla y usarla también en CI. Añadir lockfile.
- `npm ci` para instalación reproducible; si aún no hay lockfile, generarlo con `npm install`. `npm run dev` para desarrollo; `npm run build` para producción; `npm run preview` para probar la compilación.
- GitHub Actions: al hacer push a `main` (y manualmente con `workflow_dispatch`), instalar dependencias, validar datos, ejecutar lint/tests/build, subir `dist/` como artefacto de Pages y desplegar mediante acciones oficiales `configure-pages`, `upload-pages-artifact` y `deploy-pages` en versiones vigentes compatibles. Otorgar permisos mínimos (`contents: read`, `pages: write`, `id-token: write` según job), entorno `github-pages` y grupo de concurrencia. Obtener la base correcta de la configuración de Pages o del nombre del repo, con soporte de dominio raíz; no asumir que el proyecto se llama igual en todos los entornos.
- README con pasos exactos para crear un repositorio público, subir archivos, configurar Settings > Pages > Source: GitHub Actions y abrir la URL de despliegue. Explicar cómo personalizar dominio más adelante, cómo modificar el JSON y cómo verificar coordenadas sin depender del proveedor de teselas. Referencia: https://vite.dev/guide/static-deploy.html y https://docs.github.com/en/pages/getting-started-with-github-pages .
- No publicar automáticamente desde la sesión de Codex; dejar listo para que el autor active Pages. No configurar facturación ni crear recursos de pago. Añadir metadatos de título, descripción, idioma `es` y favicon original sencillo. No inventar una URL canónica hasta que el dominio sea conocido.

## 8. Pruebas y criterios de aceptación

Implementa tests unitarios con Vitest o equivalente para validación, filtros, normalización, ordenación y estados de datos incompletos. Prueba componentes importantes con una librería adecuada. Si hay navegador disponible, añade smoke tests de integración o Playwright para escritorio y móvil; no depender de teselas reales en CI. Si no se puede ejecutar algo, documentar exactamente qué faltó.

Criterios funcionales:

- Los 21 restaurantes del JSON original aparecen sin duplicados ni cambios de puntuación o platos. No hardcodear 21 en la interfaz: debe ampliarse automáticamente al editar el JSON.
- La búsqueda `tartar` y variantes con tildes/mayúsculas encuentra las recomendaciones pertinentes; los filtros combinados afectan mapa y listado. Puntuación 0 válida, 4.5 no redondeada, 5+ solo devuelve 5. Precio nulo no rompe la interfaz.
- Selección tarjeta/marcador sincronizada, cierre de ficha, estados vacíos, URL compartida y vista móvil funcionan. Los marcadores se corresponden exclusivamente con coordenadas verificadas; nunca con puntos inventados.
- Cada ficha muestra nombre, precio, dirección, puntuación propia y platos originales; el enlace de indicaciones codifica correctamente destino con espacios y tildes.
- La lista y sus filtros siguen funcionando aunque Leaflet/teselas no se carguen; si las teselas fallan, mostrar un aviso no bloqueante y conservar marcadores si es posible.
- No hay errores de TypeScript, lint o tests; el build funciona en `/` y en una subruta de Pages. Atribución cartográfica siempre visible, sin cubrirla con paneles. No hay secretos ni peticiones de geocodificación en tiempo de ejecución.
- Antes de declarar la web lista para publicación: revisar direcciones, coordenadas, procedencia de precios, licencia/atribución y contacto real del responsable. Enumerar los pendientes, sin fingir verificación.

## 9. Fuera de alcance (MVP)

Sin cuentas, comentarios de terceros, panel administrativo, pagos, reservas, datos en tiempo real de Google, ranking por popularidad externa, recogida de ubicación, analytics o cookies de seguimiento. No implementar un CMS: editar el JSON y hacer push es suficiente. Si el autor pide administración web o reseñas públicas, plantear otra arquitectura en una segunda fase.

## 10. Resultado esperado de Codex

1. Inspecciona el repositorio y el JSON; informa de conflictos o datos ausentes.
2. Implementa la app completa y la configuración de despliegue.
3. Ejecuta las comprobaciones disponibles y corrige fallos.
4. Entrega README, datos originales preservados y un resumen conciso de archivos creados, comandos ejecutados, resultados reales, decisiones y tareas pendientes de verificación/publicación.

No detenerse en un plan: construir la web. Priorizar una versión funcional, mantenible y sin costes obligatorios, con mapa y recomendaciones personales como centro de la experiencia.
