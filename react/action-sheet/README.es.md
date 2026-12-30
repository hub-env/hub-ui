# react-hub-ui-action-sheet

**Español** | [English](./README.md)

[![npm](https://img.shields.io/npm/v/react-hub-ui-action-sheet.svg)](https://www.npmjs.com/package/react-hub-ui-action-sheet)
[![license](https://img.shields.io/npm/l/react-hub-ui-action-sheet.svg)](LICENSE)

> Action sheets accesibles y pensadas para móvil para React, parte de Hub UI.

## Documentación y ejemplos en vivo

Este paquete forma parte de [Hub UI](https://hubui.dev/en/?framework=react).

- Documentación: https://hubui.dev/en/action-sheet/overview/?framework=react
- Ejemplos en vivo: https://hubui.dev/en/action-sheet/examples/?framework=react
- Hub UI en GitHub (incidencias, hoja de ruta y contribución): https://github.com/hub-env/hub-ui

## Descripción

`react-hub-ui-action-sheet` muestra una lista corta de acciones sobre la pantalla actual: la hoja que sube desde abajo al mantener pulsada una fila o al tocar un botón de «más». Se abre con un hook, así que no hay nada en la página mientras está cerrada, y la llamada se resuelve con lo que se haya elegido. Solo depende de React.

## Características

- **Acciones con rol**: `cancel` va aparte al final, `destructive` usa el color de peligro, `selected` queda marcada y cualquier otro texto llega al resultado sin cambios.
- **Handlers que pueden negarse**: si devuelven `false`, o una promesa de `false`, la hoja sigue abierta.
- **Grupos** con título opcional, además de cabecera y subtítulo.
- **Tres formas de salir**: el fondo, `Escape` y arrastrar hacia abajo, cada una con su rol y todas ejecutando antes el handler de cancelar.
- **Accesible**: `role="dialog"` con `aria-modal`, con el nombre de la cabecera; el foco entra, queda atrapado y vuelve a donde estaba.
- **Variables CSS**: `--hub-action-sheet-*`; las animaciones se quitan con `prefers-reduced-motion`.

## Instalación

```bash
npm install react-hub-ui-action-sheet
```

```ts
import 'react-hub-ui-action-sheet/styles.css';
```

## Uso

### Abrir una hoja

```tsx
import { useHubActionSheet } from 'react-hub-ui-action-sheet';

export function InvoiceRow() {
	const sheet = useHubActionSheet();

	async function openActions() {
		const { role, data } = await sheet.open<string>({
			header: 'Invoice 2026-0184',
			subHeader: 'Issued 12 August · 1.240,00 €',
			buttons: [
				{ text: 'Download PDF', icon: 'fa-solid fa-download', data: 'pdf' },
				{ text: 'Send by email', icon: 'fa-solid fa-envelope', data: 'email' },
				{ text: 'Delete', role: 'destructive', icon: 'fa-solid fa-trash' },
				{ text: 'Cancel', role: 'cancel' }
			]
		}).result;

		if (role === 'destructive') remove();
		else if (data === 'pdf') download();
	}

	return (
		<button type="button" onClick={openActions}>
			More
		</button>
	);
}
```

La promesa se resuelve una vez: con el rol y los datos de la acción elegida, o con `{ role: 'backdrop' | 'escape' | 'swipe' }` si se cerró sin elegir.

### Un handler que se niega a cerrar

```tsx
sheet.open({
	buttons: [
		{ text: 'Delete', role: 'destructive', handler: async () => await api.delete(invoice.id) },
		{ text: 'Cancel', role: 'cancel' }
	]
});
```

### Acciones agrupadas

```tsx
sheet.open({
	header: 'Document',
	buttons: [
		{ title: 'Share', buttons: [{ text: 'Copy link' }, { text: 'Send by email' }] },
		{ title: 'Danger zone', buttons: [{ text: 'Delete', role: 'destructive' }] },
		{ text: 'Cancel', role: 'cancel' }
	]
});
```

### Valores por defecto para toda la aplicación

```tsx
import { HubActionSheetProvider } from 'react-hub-ui-action-sheet';

<HubActionSheetProvider swipeToClose={false} variant="brand" panelClass="app-sheet">
	<App />
</HubActionSheetProvider>;
```

El proveedor admite los campos de `HubActionSheetConfig`. Lo que pase un `open()` concreto gana, y las claves que deje en `undefined` toman los valores configurados. Un proveedor dentro de otro parte de los valores de fábrica.

## Referencia de API

### `useHubActionSheet()`

| Método | Firma                                                              | Descripción                            |
| ------ | ------------------------------------------------------------------ | -------------------------------------- |
| `open` | `open<D>(options: HubActionSheetOptions<D>): HubActionSheetRef<D>` | Monta una hoja y devuelve su manejador |

`createHubActionSheet(config)` da lo mismo fuera de un componente.

### `HubActionSheetRef<D>`

| Miembro   | Tipo                               | Descripción                                                             |
| --------- | ---------------------------------- | ----------------------------------------------------------------------- |
| `result`  | `Promise<HubActionSheetResult<D>>` | Se resuelve una vez con la acción o el cierre                           |
| `closed`  | `{ subscribe(next) }`              | El mismo valor por suscripción; `subscribe` devuelve cómo darse de baja |
| `dismiss` | `(role?) => void`                  | Cierra la hoja desde fuera                                              |
| `settled` | `boolean`                          | Si ya ha respondido                                                     |

### `HubActionSheetOptions<D>`

| Propiedad         | Tipo                                                    | Por defecto | Descripción                                  |
| ----------------- | ------------------------------------------------------- | ----------- | -------------------------------------------- |
| `buttons`         | `(HubActionSheetButton<D> \| HubActionSheetGroup<D>)[]` |             | Acciones, sueltas o en grupos                |
| `header`          | `string`                                                |             | Título y nombre accesible                    |
| `subHeader`       | `string`                                                |             | Línea bajo el título                         |
| `variant`         | `string`                                                |             | Acento, leído de `--hub-sys-color-<variant>` |
| `backdropDismiss` | `boolean`                                               | `true`      | Un clic en el fondo cierra                   |
| `keyboard`        | `boolean`                                               | `true`      | `Escape` cierra                              |
| `swipeToClose`    | `boolean`                                               | `true`      | Arrastrar hacia abajo cierra                 |
| `animation`       | `boolean`                                               | `true`      | Animación de entrada y salida                |
| `panelClass`      | `string \| string[]`                                    |             | Clases de la hoja                            |
| `ariaLabel`       | `string`                                                |             | Nombre cuando no hay título                  |

### `HubActionSheetButton<D>`

| Propiedad  | Tipo                                                | Descripción                                          |
| ---------- | --------------------------------------------------- | ---------------------------------------------------- |
| `text`     | `string`                                            | Texto visible y nombre accesible                     |
| `role`     | `'cancel' \| 'destructive' \| 'selected' \| string` | Dónde se coloca y cómo se ve                         |
| `icon`     | `string`                                            | Clase de icono antes del texto                       |
| `disabled` | `boolean`                                           | Inactiva                                             |
| `data`     | `D`                                                 | Se devuelve en el resultado                          |
| `cssClass` | `string \| string[]`                                | Clases adicionales                                   |
| `handler`  | `() => boolean \| void \| Promise<boolean \| void>` | Se ejecuta al elegirla; `false` deja la hoja abierta |

### `HubActionSheetGroup<D>`

`title` (encabezado opcional) y `buttons`.

### `HubActionSheetConfig`

`backdropDismiss`, `keyboard`, `swipeToClose`, `animation` (todos `true`), `variant` y `panelClass`.

### Configuración

| Exportación                 | Descripción                                                                        |
| --------------------------- | ---------------------------------------------------------------------------------- |
| `HubActionSheetProvider`    | Fija los valores por defecto sobre `HUB_ACTION_SHEET_DEFAULTS`                     |
| `HUB_ACTION_SHEET_CONFIG`   | El contexto que lee el servicio; al proveerlo se sustituye la configuración entera |
| `HUB_ACTION_SHEET_DEFAULTS` | Las cuatro opciones, en `true`                                                     |

### Resultado y roles

`result` se resuelve con `{ role?, data? }`. El handler de cancelar se ejecuta en los tres cierres y puede rechazarlos devolviendo `false`.

### `HubActionSheetComponent` (obsoleto)

El componente de la hoja se exporta por paridad y no debe usarse a mano: una hoja puesta en tu JSX resuelve su resultado y se queda en pantalla. Ábrelas con `useHubActionSheet().open()`.

## Estilos

Cada decisión visual es una variable CSS. Ponlas en la hoja (`panelClass` le da una clase) o en `:root`; el componente no declara valores en el elemento, así que `:root` le llega.

| Variable                               | Por defecto                                    | Descripción                 |
| -------------------------------------- | ---------------------------------------------- | --------------------------- |
| `--hub-action-sheet-bg`                | `var(--hub-sys-surface-page, #fff)`            | Fondo                       |
| `--hub-action-sheet-color`             | `var(--hub-sys-text-body, #212529)`            | Texto                       |
| `--hub-action-sheet-backdrop-bg`       | `rgba(0, 0, 0, 0.45)`                          | Fondo oscurecido            |
| `--hub-action-sheet-border-radius`     | `var(--hub-ref-radius-lg, 0.5rem)`             | Radio                       |
| `--hub-action-sheet-max-width`         | `34rem`                                        | Ancho en pantallas grandes  |
| `--hub-action-sheet-action-min-height` | `3rem`                                         | Área táctil                 |
| `--hub-action-sheet-destructive-color` | `var(--hub-sys-color-danger, #dc3545)`         | Acción destructiva          |
| `--hub-action-sheet-accent`            | `var(--hub-sys-color-primary, #0d6efd)`        | Acento, lo cambia `variant` |
| `--hub-action-sheet-handle-color`      | `var(--hub-sys-border-color-default, #dee2e6)` | Asa                         |
| `--hub-action-sheet-duration`          | `240ms`                                        | Animaciones                 |

Lista completa: [css-variables-reference.md](https://github.com/hub-env/hub-ui/blob/main/projects/action-sheet/docs/css-variables-reference.md).

```scss
.branded-sheet {
	--hub-action-sheet-border-radius: 1.25rem;
	--hub-action-sheet-accent: #7c3aed;
	--hub-action-sheet-action-min-height: 3.5rem;
}
```

## Cristal

El cristal viene de la capa de cristal de `ng-hub-ui-ds`: pon `[data-hub-glass]`, o `data-theme="glass"`, en `<body>` o en `<html>`, porque la hoja se monta en `document.body`. Sin la capa no cambia nada. La luz del puntero necesita `HubGlassLightProvider` de `react-hub-ui-utils`.

## Changelog

Consulta [CHANGELOG.md](./CHANGELOG.md).

## Contribuir

Las contribuciones son bienvenidas. Abre una incidencia antes de un cambio grande y apunta cada cambio de la biblioteca en `CHANGELOG.md`.

## Soporte

- **Incidencias**: [GitHub Issues](https://github.com/hub-env/hub-ui/issues)
- **Autor**: [Carlos Morcillo](https://www.carlosmorcillo.com)

## Soporte comercial

Mantengo estas librerías yo mismo: soy [Carlos Morcillo Fernández](https://www.carlosmorcillo.com), arquitecto frontend autónomo, y trabajo con equipos que construyen y mantienen aplicaciones frontend.

Si tu equipo depende de Hub-UI y necesita más de lo que se resuelve en un hilo de incidencias, eso es a lo que me dedico: auditorías de arquitectura, sistemas de diseño, migraciones de Angular y mentoría de equipos. Cuando el proyecto pide además diseño y un equipo completo, lo llevo por [Frog Hub](https://froghub.es), mi estudio de desarrollo.

Aquí están [los servicios](https://www.carlosmorcillo.com/servicios/) y aquí puedes [contarme tu proyecto](https://www.carlosmorcillo.com/contacto/).

## Licencia

MIT © [Carlos Morcillo Fernández](https://www.carlosmorcillo.com)
