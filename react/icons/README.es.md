# react-hub-ui-icons

[![npm](https://img.shields.io/npm/v/react-hub-ui-icons.svg)](https://www.npmjs.com/package/react-hub-ui-icons)
[![license](https://img.shields.io/npm/l/react-hub-ui-icons.svg)](LICENSE)

> Léelo en otros idiomas: [English](README.md)

Renderizado de iconos **agnóstico al set** para React. Muestra **Font Awesome**, **Bootstrap Icons**, **Material Symbols**, **Solar** o tus **propios SVG** con una única API — y **sin dependencia dura** de ningún paquete de iconos. Tú cargas el CSS/fuente/SVG del set en tu app; `react-hub-ui-icons` solo conoce la convención de nombres de cada set y los tematiza de forma uniforme con variables CSS `--hub-icon-*`.

Parte del ecosistema [react-hub-ui](https://hubui.dev/en/?framework=react).

## Documentación y ejemplos en vivo

Documentación completa: **[hubui.dev/en/icons/overview/](https://hubui.dev/en/icons/overview/?framework=react)** · Ejemplos interactivos: **[hubui.dev/en/icons/examples/](https://hubui.dev/en/icons/examples/?framework=react)**

Incidencias, roadmap y guía para contribuir: **[github.com/hub-env/hub-ui](https://github.com/hub-env/hub-ui)**

## 🚀 Inicio rápido

### 1. Instalación

```bash
npm install react-hub-ui-icons
```

Después carga en tu app el/los set(s) de iconos que quieras — consulta [Sets de iconos compatibles](#-sets-de-iconos-compatibles) para el enlace y la hoja de estilos de cada set. Esta librería **no** incluye ningún recurso de iconos.

### 2. Registra tus packs

```tsx
import { bootstrapPack, faPack, HubIconsProvider, materialSymbolsPack, solarPack } from 'react-hub-ui-icons';
import 'react-hub-ui-icons/styles.css';

// Outside the component, so the same object is used on every render.
const packs = {
	fa: faPack({ defaultVariant: 'solid' }),
	bi: bootstrapPack(),
	ms: materialSymbolsPack({ variant: 'outlined' }),
	solar: solarPack({ variant: 'linear' })
};

export function Root() {
	return (
		<HubIconsProvider defaultPack="fa" packs={packs}>
			<App />
		</HubIconsProvider>
	);
}
```

### 3. Úsalo

```tsx
{/* pack por defecto (fa) */}
<HubIcon name="house" />

{/* pack / variante explícitos */}
<HubIcon name="house" pack="bi" />
<HubIcon name="home" pack="ms" variant="rounded" />

{/* atajo pack:variant:name */}
<HubIcon name="fa:brands:github" label="GitHub" />

{/* tamaño y color, etiqueta accesible */}
<HubIcon name="trash" color="var(--hub-sys-color-danger)" size="1.5rem" label="Eliminar" />
```

## 🎨 Sets de iconos compatibles

La librería **no** incluye ningún recurso de iconos — trae un preset ligero por set popular y tú cargas la hoja de estilos de ese set una vez en tu app (`index.html` o estilos globales). Explora el set, elige nombres de él y registra su preset en `HubIconsProvider`.

| Set                  | Preset                  | Explorar iconos                                                           | Añadir a tu app (cargar una vez)                                                                                                                                                                                                                                                  |
| -------------------- | ----------------------- | ------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Font Awesome** 6   | `faPack()`              | [fontawesome.com/icons](https://fontawesome.com/icons)                    | `<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.7.1/css/all.min.css">`                                                                                                                                                                        |
| **Bootstrap Icons**  | `bootstrapPack()`       | [icons.getbootstrap.com](https://icons.getbootstrap.com/)                 | `<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css">`                                                                                                                                                                 |
| **Material Symbols** | `materialSymbolsPack()` | [fonts.google.com/icons](https://fonts.google.com/icons)                  | `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200">`                                                                                                                             |
| **Solar**            | `solarPack()`           | [icon-sets.iconify.design/solar](https://icon-sets.iconify.design/solar/) | Sin webfont — cárgalo vía [Iconify CSS](https://iconify.design/docs/usage/css/): `<link rel="stylesheet" href="https://api.iconify.design/solar.css?icons=home-bold,star-bold">` y apunta el `template` del pack a las clases `.icon--solar--<name>-<variant>` (o usa `svgPack`). |

### Usa tu propio set

Cualquier otra fuente funciona sin preset:

- **Basado en clases** (webfont) → [`classPack`](#packs-personalizados) con un `template` que construya sus nombres de clase.
- **Basado en ligaduras** (fuente) → `ligaturePack`.
- **SVG inline** → `svgPack({ map })` (tu propio arte, sin set de terceros).
- **Sprite SVG** → un pack que devuelva `{ kind: 'use', href: '#id' }` (o `assets/sprite.svg#id`).
- **Imágenes** (banderas, logos, emoji) → un pack que devuelva `{ kind: 'img', src, alt }`.

> `size` tematiza todos los modos; `color` tematiza glyphs y SVG con `currentColor`/máscara, pero no imágenes ráster.

## 📦 Descripción

`react-hub-ui-icons` desacopla _cómo referencias un icono_ de _qué set lo dibuja_. Un **pack** es un resolver puro `(nombre, variante?) → spec de render`; la librería trae factorías y presets para los sets populares pero no empaqueta ninguno, así tu bundle se mantiene ligero y puedes mezclar sets libremente. Un único juego de tokens `--hub-icon-*` tematiza todos los packs por igual.

## 🎯 Características

- **Agnóstica** — Font Awesome, Bootstrap Icons, Material Symbols (ligadura + ejes de fuente variable), Solar, sprites, SVG inline e `<img>` — todo tras una API.
- **Sin dependencias de iconos** — no empaqueta fuentes/SVG; tú cargas el set, la librería lo formatea.
- **Componente y hook** — `<HubIcon>` para iconos sueltos, `useHubIcon` para decorar tu propio elemento.
- **Registro central** — `<HubIconsProvider defaultPack packs>`; overrides `pack` / `variant` por uso y atajo `pack:variant:name`.
- **Theming uniforme** — `--hub-icon-size` / `--hub-icon-color` (+ ejes de fuente variable) funcionan en todos los sets.
- **Accesible** — `label` expone `role="img"` + `aria-label`; los iconos sin label quedan `aria-hidden`.
- **Packs componibles** — factorías `classPack` / `ligaturePack` / `svgPack` para cualquier set propio, más los modos de render sprite (`use`) e imagen (`img`).

## ⚙️ Uso

### Componente

```tsx
<HubIcon name="house" />
<HubIcon name="house" pack="bi" />
<HubIcon name="home" pack="ms" variant="sharp" />
<HubIcon name="spinner" spin label="Cargando" />
```

Un `ref` en `<HubIcon>` da su elemento raíz.

### Hook

Decora un elemento tuyo. El hook conserva lo que el elemento ya tiene y solo gestiona las clases del pack. Escribe el contenido, así que el elemento va vacío.

```tsx
function Actions() {
	const house = useHubIcon('house');
	const home = useHubIcon('home', { pack: 'ms', variant: 'rounded' });
	// un icono que significa algo por sí solo
	const trash = useHubIcon('trash', { label: 'Eliminar' });

	return (
		<>
			<i {...house} className={`me-2 ${house.className}`} />
			<span {...home} />
			<i {...trash} />
		</>
	);
}
```

> `react-hub-ui-icons/styles.css` sirve para las dos formas. Con Sass puedes usar `@use 'react-hub-ui-icons/styles/index' as *;` en su lugar.

### Packs personalizados

```tsx
import { classPack, HubIconsProvider, svgPack } from 'react-hub-ui-icons';

const packs = {
	// cualquier set basado en clases
	myset: classPack({ template: (name, variant) => `ms ms-${variant ?? 'line'}-${name}`, defaultVariant: 'line' }),
	// tus propios SVG inline
	app: svgPack({ map: { logo: '<svg viewBox="0 0 24 24">…</svg>' } })
};

<HubIconsProvider defaultPack="app" packs={packs}>
	<App />
</HubIconsProvider>;
```

### Theming

Todos los packs leen los mismos tokens, así que tematizas una vez:

```css
.toolbar hub-icon {
	--hub-icon-size: 1.25rem;
	--hub-icon-color: var(--hub-sys-text-muted);
}

/* ejes de fuente variable de Material Symbols */
.filled hub-icon {
	--hub-icon-fill: 1;
	--hub-icon-weight: 600;
}
```

Una utilidad de color también funciona — la `.text-danger` del design system, o una clase tuya —, porque
todas las reglas que esta librería escribe sobre el elemento del icono tienen especificidad cero, así que
gana la tuya sea cual sea el orden:

```tsx
<HubIcon name="triangle-exclamation" className="text-danger" />
```

### Iconos en otros componentes

Sin adapter: basta pasar un `<HubIcon>` como hijo. Por ejemplo, dentro de un botón de `react-hub-ui-buttons` el lado del icono sigue el orden del marcado:

```tsx
<HubButton as="button"><HubIcon name="floppy-disk" /> Guardar</HubButton>
<HubButton as="button">Siguiente <HubIcon name="arrow-right" /></HubButton>
```

## 🔧 API

### Props de `<HubIcon>` y opciones de `useHubIcon`

| Prop      | Tipo      | Por defecto          | Descripción                                                                                                                                                                       |
| --------- | --------- | -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`    | `string`  | —                    | Nombre del icono. Acepta el atajo `pack:variant:name` / `pack:name`. Obligatorio en `<HubIcon>`; en `useHubIcon` es una opción y, si falta, vale el primer argumento.             |
| `hubIcon` | `string`  | `''`                 | Primer argumento de `useHubIcon`; la opción `name` prevalece si se indican ambos. _(solo hook)_                                                                                   |
| `pack`    | `string`  | `defaultPack`        | Clave del pack; sobrescribe el pack del atajo.                                                                                                                                    |
| `variant` | `string`  | por defecto del pack | Variante; sobrescribe la variante del atajo.                                                                                                                                      |
| `size`    | `string`  | `1em`                | Tamaño de este icono (`--hub-icon-size`). _(solo componente)_                                                                                                                     |
| `color`   | `string`  | `currentColor`       | Color de este icono; se escribe en la raíz como `--hub-icon-color` y como `color` en línea, así que gana a una utilidad de color puesta en el mismo elemento. _(solo componente)_ |
| `label`   | `string`  | —                    | Etiqueta accesible (`role="img"` + `aria-label`); sin ella el icono queda `aria-hidden="true"`.                                                                                   |
| `spin`    | `boolean` | `false`              | Rotación continua. _(solo componente)_                                                                                                                                            |

### `<HubIconsProvider>`

| Prop          | Tipo                          | Por defecto     | Descripción                                                                                                      |
| ------------- | ----------------------------- | --------------- | ---------------------------------------------------------------------------------------------------------------- |
| `packs`       | `Record<string, HubIconPack>` | —               | Packs registrados, por el nombre con el que se piden.                                                            |
| `defaultPack` | `string`                      | —               | Pack que se usa cuando falta `pack`.                                                                             |
| `onError`     | `(error: unknown) => void`    | `console.error` | Recibe el error de un icono que no se puede resolver. Un proveedor anidado que no lo lleve conserva el de fuera. |

### Registro

`useHubIconRegistry()` da `resolve(name, pack?, variant?)` y `cssVars(pack?, name?)` con los packs actuales. `createHubIconRegistry(config)` hace lo mismo fuera de un componente. Los packs están también en el contexto `HUB_ICONS_CONFIG`, que por defecto vale `defaultHubIconsConfig`.

### Packs

`faPack(options?)` · `bootstrapPack()` · `materialSymbolsPack(options?)` · `solarPack(options?)` — presets integrados.
`classPack(options)` · `ligaturePack(options)` · `svgPack(options)` — factorías genéricas para cualquier set.

## 🎨 Tokens de estilo

| Token                     | Por defecto    | Descripción                                                                                                                                                                              |
| ------------------------- | -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--hub-icon-size`         | `1em`          | font-size del glyph / ancho y alto del SVG                                                                                                                                               |
| `--hub-icon-color`        | `currentColor` | color del glyph, y a través de él el fill del SVG. Se aplica desde una regla de especificidad cero, así que una utilidad de color —o cualquier regla tuya sobre el mismo elemento— gana. |
| `--hub-icon-fill`         | `0`            | eje `FILL` de Material Symbols                                                                                                                                                           |
| `--hub-icon-weight`       | `400`          | eje `wght` de Material Symbols                                                                                                                                                           |
| `--hub-icon-grade`        | `0`            | eje `GRAD` de Material Symbols                                                                                                                                                           |
| `--hub-icon-optical-size` | `24`           | eje `opsz` de Material Symbols                                                                                                                                                           |

## ♿ Accesibilidad

Pasa `label` para iconos con significado (se renderizan como `role="img"` con `aria-label`). Omítelo en iconos decorativos, que quedan automáticamente `aria-hidden="true"`. Las dos formas se comportan igual: `<HubIcon>` y `useHubIcon`.

Ocultar el caso decorativo importa más de lo que parece con fuentes por ligadura como Material Symbols, donde el glifo se dibuja a partir del nombre del icono escrito como texto dentro del elemento: oculto es un dibujo; expuesto, un lector de pantalla lee «home» junto al enlace que ya dice Home.

Como el hook gestiona `role`, `aria-label` y `aria-hidden` en su elemento, el nombre accesible se pone con `label`, no como atributo del elemento. Un icono que es en sí el control va dentro del control, que conserva su rol y su nombre:

```tsx
const trash = useHubIcon('trash');

<button type="button" aria-label="Eliminar">
	<i {...trash} />
</button>;
```

## 📊 Changelog

Consulta [CHANGELOG.md](CHANGELOG.md).

## 💼 Soporte comercial

Mantengo estas librerías yo mismo: soy [Carlos Morcillo Fernández](https://www.carlosmorcillo.com), arquitecto frontend autónomo, y trabajo con equipos que construyen y mantienen aplicaciones frontend.

Si tu equipo depende de Hub-UI y necesita más de lo que se resuelve en un hilo de incidencias, eso es a lo que me dedico: auditorías de arquitectura, sistemas de diseño, migraciones de Angular y mentoría de equipos. Cuando el proyecto pide además diseño y un equipo completo, lo llevo por [Frog Hub](https://froghub.es), mi estudio de desarrollo.

Aquí están [los servicios](https://www.carlosmorcillo.com/servicios/) y aquí puedes [contarme tu proyecto](https://www.carlosmorcillo.com/contacto/).

## 📄 Licencia

MIT © [Carlos Morcillo Fernández](https://www.carlosmorcillo.com)
