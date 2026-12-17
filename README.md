# BrewLab

BrewLab es una aplicación para diseñar recetas de cerveza artesanal, estimar sus parámetros y organizar el día de elaboración. Incluye perfiles de receta originales y editables; no incorpora guías, catálogos ni rangos de organizaciones externas.

## Funciones

- 22 plantillas originales para estilos y perfiles de elaboración, con maltas, lúpulos, agua, levadura y proceso iniciales editables.
- Creación de recetas propias al personalizar una plantilla, nombrarla y guardarla.
- Escalado por volumen del lote y eficiencia.
- Cálculo de OG, FG, ABV, SRM/EBC, IBU y relación BU:GU.
- Calculadoras de maltas, lúpulos, agua, levadura y carbonatación.
- Estimación de volúmenes de macerado y lavado.
- Checklist, curva de fermentación y cronómetros para el día de cocción.
- Guardado local, exportación/compartición de recetas individuales e importación de recetas JSON, que también quedan guardadas localmente.
- Aplicación web adaptable, con integración inicial de Android mediante Capacitor.

Las fórmulas ofrecen estimaciones; valida las mediciones y condiciones de tu equipo. Los perfiles son puntos de partida generados por BrewLab, no recetas certificadas.

## Requisitos

- Node.js 24 o superior (requerido por la herramienta Android).
- JDK 21 para compilar Android; los plugins nativos de Capacitor requieren esa versión de compilador.
- npm.
- Para Android: Android Studio y Android SDK instalados.

## Desarrollo web

```bash
npm install
npm run dev
```

Otros comandos:

```bash
npm test
npm run build
npm run preview
```

## Android

Capacitor genera el proyecto nativo Android a partir de la aplicación web:

```bash
npm install
npm run android:sync
npm run android:open
```

El proyecto nativo `android/` ya está incluido. `android:add` solo se necesita una vez si se elimina y luego se quiere regenerar esa carpeta. Después de cambios web, `android:sync` compila `dist` y sincroniza los recursos nativos. Android Studio y el SDK de Android 37 permiten probar el proyecto y generar un Android App Bundle (AAB).

El identificador actual `com.brewlab.cerveceria` es provisional: cámbialo en `capacitor.config.json` antes de publicar y mantenlo estable después de la primera publicación. Para Google Play aún se deben completar firma de lanzamiento, iconos/recursos de tienda, ficha y clasificación de contenido, política de privacidad y los requisitos de pruebas y publicación aplicables. La integración Capacitor por sí sola no implica que la app ya esté aprobada o lista para distribuir.

## Datos y privacidad

La app conserva recetas y ajustes en el almacenamiento local del navegador/dispositivo. No hay cuentas, backend ni sincronización en la nube. Las recetas no se suben ni se comparten automáticamente: para compartirlas, usa el menú nativo de Android o exporta el JSON y envía el archivo; al importarlo, queda guardado localmente en el otro dispositivo. Cualquier persona con acceso al mismo dispositivo/perfil de app podría ver las recetas locales; no están cifradas ni protegidas por cuenta. Borrar los datos de la app elimina las copias locales. Las fuentes tipográficas usan las fuentes del sistema para evitar solicitudes a terceros.

Las plantillas son formulaciones y textos originales de BrewLab, pensados como puntos de partida y no como recetas certificadas. El catálogo no pretende cubrir cada tradición o variante cervecera; se puede ampliar con estilos y recetas creados por los usuarios.

## Estructura

```text
src/
  App.jsx
  components/       Pantallas y módulos de elaboración
  context/          Estado compartido y persistencia local
  data/             Perfiles y catálogos de ingredientes/agua
  utils/            Cálculos cerveceros y pruebas
capacitor.config.json
android/            Proyecto nativo generado con Capacitor
```

## Pruebas

`npm test` comprueba la generación de recetas desde los perfiles propios, el escalado del lote, los cálculos de agua, levadura, carbonatación y color.
