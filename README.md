# Gijón Gastronómico

Guía personal de restaurantes de Gijón. La lista y el mapa comparten búsqueda, filtros y selección. Cada ficha recoge la valoración del autor, su estimación de precio, las recomendaciones originales y un enlace de indicaciones. La web es estática y se puede servir desde una carpeta.

## Arrancar en local

Usa Node.js 24 LTS (24.12 o posterior en esa rama) y npm. Desde la raíz:

```sh
npm ci
npm run dev
```

Abre la dirección local que imprima Vite, normalmente `http://127.0.0.1:5173/`. Para detener el servidor, pulsa Ctrl+C. En PowerShell puedes usar `npm.cmd` si la política de ejecución bloquea `npm.ps1`.

```sh
npm run validate:data
npm run lint
npm test
npm run build
npm run preview
```

La compilación valida el JSON y TypeScript y genera `dist/`. La vista previa suele estar en `http://127.0.0.1:4173/`. Los recursos usan la base de Vite, el mapa se carga por separado y las imágenes están incluidas en el proyecto. El sitio funciona con fuentes locales y sin claves.

### Pruebas de navegador

Después de compilar, ejecuta `npm run test:e2e`. Playwright abre la compilación en un servidor temporal en el puerto 4175. En Windows utiliza Edge si está instalado en la ubicación estándar. Para otros equipos instala Chromium una vez con `npx playwright install chromium`, o en Linux con `npx playwright install --with-deps chromium`. Las pruebas interceptan las solicitudes de teselas externas y comprueban escritorio, móvil, selección, filtros, fallos de red, atribución y enlaces compartidos.

Para simular una página de proyecto en PowerShell:

```powershell
$env:BASE_PATH = '/mi-guia/'
npm run build
npm run test:e2e
npm run preview
```

Abre `http://127.0.0.1:4173/mi-guia/?restaurante=casa-zabala`. Al terminar, detén la vista previa, ejecuta `Remove-Item Env:BASE_PATH` y vuelve a compilar para la raíz. En bash puedes pasar `BASE_PATH=/mi-guia/` delante de cada comando.

## Editar la guía

Edita **`src/data/restaurantes_gijon.json`**. El JSON de la raíz conserva la entrega original. La copia de la aplicación añade identificadores estables, coordenadas, fecha y procedencia por registro. Los textos de identidad y la configuración del mapa están en `src/lib/config.ts`.

- Conserva el `id` al cambiar el nombre o la dirección. Se admite un slug explícito único. Si falta, se deriva del nombre y se resuelven colisiones con sufijos. Guarda el ID explícitamente para que la URL sobreviva a futuros cambios.
- Los precios admitidos son `"$"`, `"$$"`, `"$$$"` y `null`. Para indicar un rango, usa `precio` para el nivel inferior y `precioMaximo` para el superior. El filtro incluye todos los niveles del rango. Las estimaciones proceden del autor.
- Las puntuaciones admiten números de 0 a 5, incluidos decimales. `platos` es un array de textos. `comentario` es opcional.
- `tiposCocina` recoge una o más categorías por restaurante. En `fuenteCocina` indica `"Autor"` para una clasificación personal o guarda la URL de la fuente consultada. Para Tripadvisor se usan hasta dos categorías principales de cocina de la ficha. El selector «Tipo de comida» toma las opciones del catálogo y se combina con los demás filtros.
- Para ubicar un local nuevo, contrasta su nombre y dirección con una fuente independiente. Identifica el establecimiento o el portal exacto en datos abiertos que permitan su reutilización. Comprueba calle, número, municipio, orden de ejes y sistema de coordenadas. Documenta `fuenteDireccion`, `fuenteCoordenadas` y `fechaVerificacion` en formato `YYYY-MM-DD`. Guarda latitud y longitud geográficas en grados.
- Si el punto sigue siendo dudoso, omite ambos campos o déjalos en `null`. La ficha seguirá en el listado con su aviso. El validador rechaza puntos parciales, fuera de rango o sin procedencia ni fecha.
- Ejecuta `npm run report:data` tras actualizar el catálogo. Regenera la tabla de fuentes y pendientes. [Informe de ubicaciones](UBICACIONES.md)

### Cartografía y fuentes

Las ubicaciones proceden del catálogo municipal de establecimientos, del callejero y de la entrada catastral de plaza de Italia, 2. Para esta última se transformó el punto ETRS89 / UTM 30N (284735.411, 4824576.76) a coordenadas geográficas. Cada fila del informe identifica las fuentes y la fecha de verificación. Los datos públicos de los portales localizan la dirección y pueden diferir unos metros de la puerta del comedor.

- Ayuntamiento de Gijón/Xixón, datos abiertos, con atribución. [Restaurantes y sidrerías](https://datos.gob.es/es/catalogo/l01330241-restaurantes-y-sidrerias1) · [Calles y números](https://datos.gob.es/es/catalogo/l01330241-calles-y-numeros1) · [CC BY 3.0 ES](https://creativecommons.org/licenses/by/3.0/es/)
- Dirección General del Catastro, direcciones INSPIRE de Gijón, identificación `ES.SDGC.TN.52.024.334` para plaza de Italia. [Portal de cartografía INSPIRE](https://www.catastro.hacienda.gob.es/webinspire/)
- El plano local es una imagen georreferenciada dibujada a partir de datos vectoriales de OpenFreeMap del 22 de noviembre de 2026, esquema OpenMapTiles y datos © OpenStreetMap contributors (ODbL). Comprende las columnas 3965–3969 y filas 2992–2994 en zoom 13. El relieve urbano, la costa y la red viaria proceden de esa cartografía. La interfaz mantiene los créditos con enlaces bajo el mapa. [OpenFreeMap](https://openfreemap.org/) · [OpenMapTiles](https://openmaptiles.org/) · [OpenStreetMap y licencia](https://www.openstreetmap.org/copyright)
- Leaflet sitúa el plano local mediante sus límites Web Mercator. El botón de capas abre el callejero estándar de OpenStreetMap. También se usa al superar el detalle o la cobertura del plano. El navegador solicita las teselas de la vista, conserva sus cabeceras y caché normales y mantiene el plano y los marcadores disponibles si la red falla. El proyecto no empaqueta teselas raster de tile.openstreetmap.org. Para más tráfico, revisa las condiciones y capacidad del proveedor y actualiza la URL y los créditos. [Política de teselas](https://operations.osmfoundation.org/policies/tiles/)
- La verificación de ubicaciones se hace fuera de la aplicación. La web y CI leen el JSON local. El botón «Cómo llegar» abre un enlace de direcciones estándar de Google Maps. El grabado de la cabecera es una ilustración generada para la guía.

## GitHub Pages cuando decidas publicar

1. Crea en GitHub un repositorio **público** vacío con el nombre que prefieras. En **Settings → Pages → Build and deployment → Source** elige **GitHub Actions**.
2. En la copia local inicializada en la rama `main`, revisa `git status`. El archivo `.gitignore` excluye dependencias, compilaciones y resultados temporales. Antes de publicar comprueba las estimaciones de precio, la vigencia de los locales y sus fuentes.
3. Ejecuta los comandos siguientes sustituyendo `USUARIO` y `REPOSITORIO`. El último comando iniciará el primer despliegue.

```sh
git add .
git commit -m "Añadir la guía gastronómica de Gijón"
git remote add origin https://github.com/USUARIO/REPOSITORIO.git
git push -u origin main
```

4. Abre **Actions → Publicar en GitHub Pages**. El flujo instala con `npm ci`, valida el catálogo, ejecuta lint, pruebas unitarias, compilación y pruebas de navegador, sube `dist/` y despliega ese artefacto. La URL aparece en el entorno **github-pages** y en **Settings → Pages**. También puedes iniciar el flujo desde **Run workflow**.
5. La base se obtiene de `actions/configure-pages`. Una página de proyecto usará `/REPOSITORIO/`; una página de usuario o un dominio raíz usará `/`. Si necesitas forzar otra base, configura la variable de repositorio `BASE_PATH` en **Settings → Secrets and variables → Actions → Variables**. La selección usa `?restaurante=slug`, por lo que también funciona al recargar la ficha.
6. Para usar un dominio propio, configúralo en **Settings → Pages → Custom domain**, completa los registros DNS indicados por GitHub, comprueba el dominio, activa HTTPS y vuelve a ejecutar el flujo. [Documentación de GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages) · [Despliegue estático de Vite](https://vite.dev/guide/static-deploy.html)
