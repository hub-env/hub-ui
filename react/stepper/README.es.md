# react-hub-ui-stepper

**Español** | [English](./README.md)

[![NPM Version](https://img.shields.io/npm/v/react-hub-ui-stepper.svg)](https://www.npmjs.com/package/react-hub-ui-stepper)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

Un stepper para React 18 y 19: formularios de varios pasos y asistentes con una barra de pasos, manejo con teclado y botones incluidos.

## Documentación y ejemplos en vivo

Este paquete forma parte de [Hub UI](https://hubui.dev/es/?framework=react), una colección de bibliotecas de componentes para Angular y React.

- Documentación: https://hubui.dev/es/stepper/overview/?framework=react
- Ejemplos en vivo: https://hubui.dev/es/stepper/examples/?framework=react
- Hub UI: https://hubui.dev/es/?framework=react
- Hub UI en GitHub (incidencias, hoja de ruta y contribuciones): https://github.com/hub-env/hub-ui

## Familia de bibliotecas `react-hub-ui`

- [react-hub-ui-action-sheet](https://www.npmjs.com/package/react-hub-ui-action-sheet)
- [react-hub-ui-avatar](https://www.npmjs.com/package/react-hub-ui-avatar)
- [react-hub-ui-badges](https://www.npmjs.com/package/react-hub-ui-badges)
- [react-hub-ui-board](https://www.npmjs.com/package/react-hub-ui-board)
- [react-hub-ui-breadcrumbs](https://www.npmjs.com/package/react-hub-ui-breadcrumbs)
- [react-hub-ui-buttons](https://www.npmjs.com/package/react-hub-ui-buttons)
- [react-hub-ui-calendar](https://www.npmjs.com/package/react-hub-ui-calendar)
- [react-hub-ui-forms](https://www.npmjs.com/package/react-hub-ui-forms)
- [react-hub-ui-history](https://www.npmjs.com/package/react-hub-ui-history)
- [react-hub-ui-icons](https://www.npmjs.com/package/react-hub-ui-icons)
- [react-hub-ui-loading](https://www.npmjs.com/package/react-hub-ui-loading)
- [react-hub-ui-metrics](https://www.npmjs.com/package/react-hub-ui-metrics)
- [react-hub-ui-milestones](https://www.npmjs.com/package/react-hub-ui-milestones)
- [react-hub-ui-modal](https://www.npmjs.com/package/react-hub-ui-modal)
- [react-hub-ui-nav](https://www.npmjs.com/package/react-hub-ui-nav)
- [react-hub-ui-paginable](https://www.npmjs.com/package/react-hub-ui-paginable)
- [react-hub-ui-panels](https://www.npmjs.com/package/react-hub-ui-panels)
- [react-hub-ui-portal](https://www.npmjs.com/package/react-hub-ui-portal)
- [react-hub-ui-signature](https://www.npmjs.com/package/react-hub-ui-signature)
- [react-hub-ui-skeleton](https://www.npmjs.com/package/react-hub-ui-skeleton)
- [react-hub-ui-sortable](https://www.npmjs.com/package/react-hub-ui-sortable)
- [react-hub-ui-spreadsheet](https://www.npmjs.com/package/react-hub-ui-spreadsheet)
- [react-hub-ui-stepper](https://www.npmjs.com/package/react-hub-ui-stepper) ← estás aquí
- [react-hub-ui-toast](https://www.npmjs.com/package/react-hub-ui-toast)
- [react-hub-ui-utils](https://www.npmjs.com/package/react-hub-ui-utils)

## Características

- Pasos declarados como componentes, cada uno con su contenido, que sigue montado mientras se ve otro paso
- Dos barras de pasos: botones con texto y una línea numerada que no deja saltar un paso sin completar
- Tus propios botones, barra de pasos o disparadores
- Una comprobación que puede frenar el cambio de paso, también asíncrona
- Pestañas navegables con teclado, escritura de derecha a izquierda y disposición lateral
- Textos en diez idiomas

## Instalación

```bash
npm install react-hub-ui-stepper react-hub-ui-utils
```

```ts
import 'react-hub-ui-utils/styles.css';
import 'react-hub-ui-stepper/styles.css';
```

## Uso

```tsx
import { HubStep, HubStepper, HubStepperProvider } from 'react-hub-ui-stepper';

export function Checkout() {
	return (
		<HubStepperProvider language="es">
			<HubStepper onCompleted={() => console.log('done')}>
				<HubStep title="Dirección">...</HubStep>
				<HubStep title="Pago">...</HubStep>
			</HubStepper>
		</HubStepperProvider>
	);
}
```

### Tus propios botones

```tsx
<HubStepper
	previousButton={<HubPreviousButton>Atrás</HubPreviousButton>}
	nextButton={<HubNextButton>Guardar y seguir</HubNextButton>}
	submitButton={<HubSubmitButton>Pagar</HubSubmitButton>}
>
	...
</HubStepper>
```

Cada uno ocupa el lugar del botón incluido y se desactiva con las mismas reglas. Admiten cualquier propiedad de un botón, y `as` para pintar otro componente. También funcionan dentro de un paso.

### Barra y disparadores propios

```tsx
const stepper = useRef<HubStepperHandle>(null);

<HubStepper
	ref={stepper}
	renderStepTrigger={({ title, index, isCurrent, reachable }) => (
		<button
			type="button"
			aria-current={isCurrent ? 'step' : undefined}
			disabled={!reachable}
			onClick={() => stepper.current?.goTo(index)}
		>
			{title}
		</button>
	)}
>
	...
</HubStepper>;
```

`renderNav({ steps, currentIndex })` sustituye la barra entera.

### Línea numerada y guardar antes de saltar

```tsx
<HubStepper nav="track" beforeStepChange={async ({ from }) => await save(from)}>
	<HubStep title="Datos" valid={isValid}>
		...
	</HubStep>
	<HubStep title="Resumen">...</HubStep>
</HubStepper>
```

## API

### `HubStepper`

| Propiedad                                      | Por defecto | Descripción                                                        |
| ---------------------------------------------- | ----------- | ------------------------------------------------------------------ |
| `variant`                                      |             | Color de acento: nombre de variante o cualquier color CSS          |
| `backLabel`, `continueLabel`, `submitLabel`    | `null`      | Textos en lugar de los traducidos                                  |
| `truncateTitles`                               | `false`     | Recorta los títulos largos y los muestra enteros al pasar el ratón |
| `railLabel`                                    | `'Steps'`   | Nombre accesible de la barra                                       |
| `nav`                                          | `'pills'`   | `'pills'` o `'track'`                                              |
| `showControls`                                 | `true`      | Pinta la fila de botones                                           |
| `railReadonly`                                 | `false`     | La línea numerada queda como indicador de avance                   |
| `inOrderLabel`                                 | `null`      | Texto que se lee en un marcador completado                         |
| `beforeStepChange`                             | `null`      | `false`, una promesa de `false` o una rechazada cancelan el cambio |
| `options`                                      |             | `{ layout, rtl }`                                                  |
| `renderStepTrigger`, `renderNav`               |             | Tus disparadores o tu barra                                        |
| `previousButton`, `nextButton`, `submitButton` |             | Tus botones                                                        |
| `onCompleted`, `onPreviousStep`, `onNextStep`  |             | Finalización y cambios de paso                                     |

El `ref` ofrece `currentIndex`, `steps`, `goTo`, `goToNext`, `goToPrevious`, `canNavigateTo`, `isInOrder`, `isReachable`, `complete`, `layout` y `element`.

### `HubStep`

| Propiedad  | Por defecto | Descripción                                                                 |
| ---------- | ----------- | --------------------------------------------------------------------------- |
| `title`    |             | Título en la barra                                                          |
| `disabled` | `false`     | El paso no se puede activar                                                 |
| `valid`    | `null`      | Tu dictamen sobre sus datos. Con `null`, un paso visitado cuenta como hecho |

### Traducciones y tema

- `HubStepperProvider` (`language`, `fallbackLanguage`) carga los diccionarios incluidos. Si ya usas `HubTranslationProvider`, añade en él `STEPPER_DICTIONARIES`.
- `useHubStepperTheme().setTheme()` asigna propiedades de `style`, que el navegador ignora para las variables CSS. Define los valores en una hoja de estilos o con el mixin.

## Estilos

```css
.my-stepper {
	--hub-stepper-accent: var(--hub-sys-color-success);
	--hub-stepper-gap: 1.5rem;
}
```

O con Sass:

```scss
@use 'react-hub-ui-stepper/styles' as *;

.checkout-stepper {
	@include hub-stepper-theme($gap: 1.5rem, $sidebar-width: 220px);
}
```

Las clases `hub-stepper--animated`, `hub-stepper--anim-slide` y `hub-stepper--anim-fade` definen la transición entre pasos.

## Contribuir

Las contribuciones son bienvenidas:

1. Haz un fork del repositorio
2. Crea tu rama: `git checkout -b feature/my-new-feature`
3. Guarda tus cambios: `git commit -am 'Add some feature'`
4. Sube la rama: `git push origin feature/my-new-feature`
5. Abre un pull request

## Apoya el proyecto

Si el proyecto te resulta útil, puedes invitarme a un café:

[!["Buy Me A Coffee"](https://www.buymeacoffee.com/assets/img/custom_images/orange_img.png)](https://buymeacoffee.com/carlosmorcillo)

## Soporte comercial

Estas bibliotecas las mantiene [Carlos Morcillo Fernández](https://www.carlosmorcillo.com), arquitecto frontend freelance que trabaja con equipos que crean y mantienen aplicaciones web.

Si tu equipo depende de Hub-UI y necesita más de lo que resuelve una incidencia, ese es mi trabajo diario: auditorías de arquitectura, sistemas de diseño, migraciones y acompañamiento de equipos. Los proyectos que además necesitan diseño y un equipo completo los llevo a través de [Frog Hub](https://froghub.es), mi estudio de desarrollo.

Puedes ver [los servicios](https://www.carlosmorcillo.com/es/services/) o [contarme tu proyecto](https://www.carlosmorcillo.com/es/contact/).

## Licencia

MIT © [Carlos Morcillo Fernández](https://www.carlosmorcillo.com). Consulta el fichero [LICENSE](LICENSE).
