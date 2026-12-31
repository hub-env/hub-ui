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
- Dos barras de pasos: botones con texto, o la línea `nav="track"`, con marcas numeradas, un conector y una señal en cada paso en orden
- Tus propios botones, barra de pasos o disparadores
- Validez de cada paso: dices con `valid` si está bien, y el stepper decide a dónde se puede ir
- `beforeStepChange`, una comprobación que se ejecuta antes de cambiar de paso, para guardar lo escrito y frenar el salto si falla
- Barra de pasos con el patrón de pestañas de WAI-ARIA y manejo completo con el teclado
- Escritura de derecha a izquierda y disposición lateral
- Transiciones CSS entre pasos, apagadas hasta que las pidas
- Los títulos largos se pueden cortar, con el texto entero en un tooltip
- Textos en diez idiomas
- Temas con variables CSS o con el mixin de Sass `hub-stepper-theme()`

El stepper no mira tus formularios. Recibe tu veredicto en `valid` y con él calcula a dónde puede ir la persona.

### Cuatro palabras que no significan lo mismo

- **Visitado** (`visited`): la persona ha estado en el paso.
- **Válido** (`valid`): tu componente dice que sus datos están bien.
- **En orden** (`inOrder`): declarado válido o, si nadie ha dicho nada, visitado.
- **Alcanzable** (`reachable`): la línea deja saltar a él desde el paso actual.

`isCompleted`, en el contexto de un disparador, es otra cosa: `index < currentIndex`, solo la posición.

### Accesibilidad

La barra es un `tablist` de WAI-ARIA: cada disparador es un `tab` y el contenido de cada paso, un `tabpanel`. El tabulador se para una sola vez en ella. Las flechas mueven el foco entre los pasos activos y dan la vuelta al llegar al final, `Inicio` y `Fin` van al primero y al último, e `Intro` o `Espacio` activan el paso con las mismas reglas que un clic. El nombre accesible de la barra es `railLabel`, `'Steps'` por defecto.

## Instalación

```bash
npm install react-hub-ui-stepper react-hub-ui-utils
```

```ts
import 'react-hub-ui-utils/styles.css';
import 'react-hub-ui-stepper/styles.css';
```

La primera hoja lleva los estilos del tooltip que usa `truncateTitles`.

## Uso

Rodea los steppers con `HubStepperProvider` para que los botones de atrás, continuar y enviar tengan texto:

```tsx
import { HubStep, HubStepper, HubStepperProvider } from 'react-hub-ui-stepper';

export function Checkout() {
	return (
		<HubStepperProvider language="es">
			<HubStepper onCompleted={() => console.log('hecho')}>
				<HubStep title="Dirección">...</HubStep>
				<HubStep title="Pago">...</HubStep>
				<HubStep title="Resumen">...</HubStep>
			</HubStepper>
		</HubStepperProvider>
	);
}
```

## Ejemplos

### Stepper lineal

Activa y desactiva los pasos desde tu propio estado:

```tsx
<HubStepper onCompleted={finish}>
	<HubStep title="Paso 1">...</HubStep>
	<HubStep title="Paso 2" disabled={!isFirstStepValid}>
		...
	</HubStep>
</HubStepper>
```

### Tu propia barra

`renderNav` sustituye la barra entera. Recibe `steps`, con el `title`, el `disabled` y el resto del estado de cada paso, y `currentIndex`. Para moverte usa `goTo()`, en la `ref` del stepper:

```tsx
const stepper = useRef<HubStepperHandle>(null);

<HubStepper
	ref={stepper}
	renderNav={({ steps, currentIndex }) => (
		<ol className="my-custom-nav">
			{steps.map((step) => (
				<li key={step.index}>
					<button
						type="button"
						className={step.index === currentIndex ? 'active' : undefined}
						disabled={step.disabled}
						onClick={() => stepper.current?.goTo(step.index)}
					>
						{step.title || `Paso ${step.index + 1}`}
					</button>
				</li>
			))}
		</ol>
	)}
>
	<HubStep title="A">...</HubStep>
	<HubStep title="B">...</HubStep>
</HubStepper>;
```

El patrón de pestañas, el foco único y las flechas son de la barra incluida. La tuya tiene que traer su propia semántica.

### Tus propios botones

```tsx
<HubStepper
	previousButton={<HubPreviousButton className="btn-back">Volver</HubPreviousButton>}
	nextButton={<HubNextButton className="btn-next">Siguiente</HubNextButton>}
	submitButton={<HubSubmitButton className="btn-done">Terminar</HubSubmitButton>}
>
	...
</HubStepper>
```

Cada uno ocupa el sitio del botón incluido y se desactiva con las mismas reglas. Admiten cualquier prop de botón, y `as` para pintar otro componente. También funcionan dentro de un paso: con `showControls={false}` desaparece la fila de botones, para cuando los pasos traen los suyos.

Los botones pueden vivir fuera del stepper. El `footerSelector` de un diálogo de Hub UI los lleva al pie con `.hub-stepper__controls`, donde siguen funcionando y conservan su aspecto. Una variable que pongas en el stepper hay que ponerla también en `.hub-stepper__button`, porque ya no heredan de él.

### Transiciones entre pasos

Las transiciones son CSS. Añade `hub-stepper--animated` al stepper y elige `hub-stepper--anim-slide`, la de por defecto, o `hub-stepper--anim-fade`. La duración es `--hub-stepper-animation-duration`:

```tsx
<HubStepper
	className="hub-stepper--animated hub-stepper--anim-fade"
	style={{ '--hub-stepper-animation-duration': '240ms' } as CSSProperties}
>
	<HubStep title="Perfil">...</HubStep>
	<HubStep title="Resumen">...</HubStep>
</HubStepper>
```

### Tus propios disparadores

Si solo quieres otro control dentro de cada elemento de la barra, como un círculo con el número o un icono, usa `renderStepTrigger`. La barra conserva su lista, su `role="tablist"`, su orientación y su etiqueta:

```tsx
const wizard = useRef<HubStepperHandle>(null);

<HubStepper
	ref={wizard}
	renderStepTrigger={({ title, index, isCurrent, disabled }) => (
		<button
			type="button"
			role="tab"
			aria-selected={isCurrent}
			disabled={disabled}
			onClick={() => wizard.current?.goTo(index)}
		>
			<span className="badge">{index + 1}</span> {title}
		</button>
	)}
>
	<HubStep title="Cuenta">...</HubStep>
	<HubStep title="Pago">...</HubStep>
</HubStepper>;
```

El contexto lleva `step`, `title`, `index`, `isCurrent`, `isCompleted`, `disabled`, `visited`, `valid`, `inOrder` y `reachable`. Activar el paso es cosa tuya. Pon `role="tab"` a tu disparador para que las flechas, `Inicio` y `Fin` de la barra lleguen a él.

Con las dos props manda `renderNav`. La línea pinta sus propias marcas y no usa `renderStepTrigger`.

### La línea de pasos

`nav="track"` cambia los botones por una marca numerada para cada paso, unidas por un conector, con una señal en la esquina de los pasos en orden. El número sigue a la vista debajo.

La línea añade una regla que los botones no tienen: hacia atrás se puede ir siempre, y hacia delante solo cuando todos los pasos intermedios están en orden.

```tsx
<HubStepper nav="track" beforeStepChange={saveBeforeLeaving}>
	<HubStep title="Cuenta" valid={isAccountValid}>
		...
	</HubStep>
	<HubStep title="Dirección" valid={isAddressValid}>
		...
	</HubStep>
	<HubStep title="Resumen">...</HubStep>
</HubStepper>
```

`valid` tiene tres estados. `true` y `false` son tu veredicto. Sin la prop nadie lo ha mirado todavía, y el paso cuenta como en orden cuando se ha visitado.

### Guardar antes de saltar

`beforeStepChange` se ejecuta con el stepper todavía en el paso que se deja. Devuelve `false`, una promesa de `false` o una promesa que falla, y el cambio se cancela:

```tsx
const saveBeforeLeaving = async ({ from }: StepperStepChange) => {
	try {
		await drafts.save(from);
		return true;
	} catch {
		toast.error(`No se ha podido guardar el paso ${from + 1}`);
		return false;
	}
};
```

`onNextStep` no sirve para esto, porque llega cuando el paso ya ha cambiado. Es el mismo contrato que `beforeDismiss` en `react-hub-ui-portal`.

## API

### `HubStepper`

| Prop                | Tipo                             | Por defecto | Descripción                                                                                                                                                                                                                                   |
| ------------------- | -------------------------------- | ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `variant`           | `string`                         |             | Color del paso activo y de los botones de seguir y enviar; sin él, el primario. `primary`, `secondary`, `success`, `danger`, `warning`, `info`, `neutral`, `light`, `dark` o cualquier otro nombre, que se lee de `--hub-sys-color-<variant>` |
| `backLabel`         | `string \| null`                 | `null`      | Texto del botón de volver. Con `null`, la traducción de `BACK`                                                                                                                                                                                |
| `continueLabel`     | `string \| null`                 | `null`      | Texto del botón de continuar. Con `null`, la traducción de `CONTINUE`                                                                                                                                                                         |
| `submitLabel`       | `string \| null`                 | `null`      | Texto del botón de enviar. Con `null`, la traducción de `SUBMIT`                                                                                                                                                                              |
| `truncateTitles`    | `boolean`                        | `false`     | Corta cada título en `--hub-stepper-nav-title-max-width` (`12rem`) y lo enseña entero en un tooltip cuando no cabe                                                                                                                            |
| `railLabel`         | `string`                         | `'Steps'`   | Nombre accesible de la barra                                                                                                                                                                                                                  |
| `nav`               | `'pills' \| 'track'`             | `'pills'`   | Qué barra se pinta                                                                                                                                                                                                                            |
| `showControls`      | `boolean`                        | `true`      | Pinta la fila de botones. Con `false` no está en la página, tampoco tus botones                                                                                                                                                               |
| `railReadonly`      | `boolean`                        | `false`     | Con `nav="track"`, la barra solo indica el progreso: sus marcas no reciben el foco ni se pulsan, y deja de ser un `tablist`. La de botones no lo tiene en cuenta                                                                              |
| `inOrderLabel`      | `string \| null`                 | `null`      | Lo que oye un lector de pantalla en una marca con señal. Con `null`, la traducción de `IN_ORDER`                                                                                                                                              |
| `beforeStepChange`  | `StepperStepChangeGuard \| null` | `null`      | Se consulta antes de cambiar de paso. `false`, una promesa de `false` o una que falla cancelan el cambio                                                                                                                                      |
| `options`           | `StepperOptions`                 |             | Disposición y dirección                                                                                                                                                                                                                       |
| `renderStepTrigger` | `(context) => ReactNode`         |             | Pinta el disparador de cada paso en la barra de botones                                                                                                                                                                                       |
| `renderNav`         | `(context) => ReactNode`         |             | Pinta la barra entera                                                                                                                                                                                                                         |
| `previousButton`    | `ReactNode`                      |             | Un `HubPreviousButton` en lugar del incluido                                                                                                                                                                                                  |
| `nextButton`        | `ReactNode`                      |             | Un `HubNextButton` en lugar del incluido                                                                                                                                                                                                      |
| `submitButton`      | `ReactNode`                      |             | Un `HubSubmitButton` en lugar del incluido                                                                                                                                                                                                    |
| `onCompleted`       | `() => void`                     |             | Se ha completado el último paso                                                                                                                                                                                                               |
| `onPreviousStep`    | `(index: number) => void`        |             | El stepper ha retrocedido a esa posición                                                                                                                                                                                                      |
| `onNextStep`        | `(index: number) => void`        |             | El stepper ha avanzado a esa posición                                                                                                                                                                                                         |

También admite los atributos de un elemento, como `className`, `style` o `id`. Su `ref` es un `HubStepperHandle`:

| Miembro                     | Firma                        | Descripción                                                                                                                            |
| --------------------------- | ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `element`                   | `HTMLElement`                | El elemento raíz                                                                                                                       |
| `currentIndex`              | `number`                     | Posición del paso activo                                                                                                               |
| `steps`                     | `HubStepState[]`             | Los pasos, en orden                                                                                                                    |
| `currentStep`               | `HubStepState \| null`       | El paso activo                                                                                                                         |
| `layout`                    | `() => StepperLayout`        | La disposición en uso                                                                                                                  |
| `goTo`                      | `(index: number) => void`    | Activa un paso, si `canNavigateTo()` lo permite y `beforeStepChange` lo deja pasar                                                     |
| `goToPrevious` / `goToNext` | `() => void`                 | Retrocede o avanza un paso                                                                                                             |
| `canNavigateTo`             | `(index: number) => boolean` | Si el paso existe y no está desactivado                                                                                                |
| `isInOrder`                 | `(index: number) => boolean` | Si el paso se ha declarado válido o, sin nada dicho, se ha visitado                                                                    |
| `isReachable`               | `(index: number) => boolean` | Lo que permite la línea: hacia atrás siempre, hacia delante solo con todos los pasos intermedios en orden, y nunca un paso desactivado |
| `complete`                  | `() => void`                 | Llama a `onCompleted`                                                                                                                  |

### `HubStep`

| Prop       | Tipo              | Por defecto | Descripción                                                                          |
| ---------- | ----------------- | ----------- | ------------------------------------------------------------------------------------ |
| `title`    | `string`          |             | Texto en la barra. Sin él, `Step N`                                                  |
| `disabled` | `boolean`         | `false`     | No se puede activar el paso desde la barra ni con los botones                        |
| `valid`    | `boolean \| null` | `null`      | Tu veredicto sobre sus datos. Con `null`, cuenta como en orden cuando se ha visitado |
| `children` | `ReactNode`       |             | Contenido del paso. Sigue montado, con su estado, mientras se ve otro                |

Su `ref` da `element` e `isAccessible()`. La posición, `visited` e `inOrder` son del stepper: se leen en `steps`, en su `ref`, o en el contexto de las props de pintado. Un paso cuenta como visitado cuando se llega a él. Saltárselo no cuenta, y volver atrás no lo deshace.

### Botones

| Componente          | Qué hace                 | Desactivado mientras                               |
| ------------------- | ------------------------ | -------------------------------------------------- |
| `HubNextButton`     | Llama a `goToNext()`     | No se puede llegar al paso siguiente               |
| `HubPreviousButton` | Llama a `goToPrevious()` | No hay un paso activo antes                        |
| `HubSubmitButton`   | Llama a `complete()`     | El paso actual está desactivado o no está en orden |

### Clases del elemento raíz

| Clase                     | Efecto                                                           |
| ------------------------- | ---------------------------------------------------------------- |
| `hub-stepper--animated`   | Enciende la transición entre pasos. Sin ella cambian de golpe    |
| `hub-stepper--anim-slide` | Desliza. Es también lo que sale con solo `hub-stepper--animated` |
| `hub-stepper--anim-fade`  | Funde                                                            |

### Tipos

```ts
interface StepperOptions {
	layout?: StepperLayout; // StepperLayout.Vertical o StepperLayout.Sidebar
	rtl?: boolean;
}

type StepperNavVariant = 'pills' | 'track';

interface StepperStepChange {
	from: number; // el paso que se deja, todavía activo mientras se ejecuta la comprobación
	to: number; // el paso al que se iría
}

type StepperStepChangeGuard = (change: StepperStepChange) => boolean | Promise<boolean>;

interface StepperConfig {
	language?: string; // 'es' por defecto
	fallbackLanguage?: string; // 'en' por defecto
}
```

También se exportan `StepperAnimationDirection`, `HubStepperProps`, `HubStepProps`, `HubStepperButtonProps`, `HubStepperHandle`, `HubStepHandle`, `HubStepState`, `HubStepTriggerContext`, `HubStepperNavContext` y `HubStepperRender`.

## Internacionalización

Los botones incluidos se traducen de dos maneras, y puedes usar las dos.

**Los diccionarios incluidos.** `HubStepperProvider` trae `en`, `es`, `ca`, `eu`, `gl`, `ast`, `an`, `de`, `zh` y `ar`:

```tsx
<HubStepperProvider language="es" fallbackLanguage="en">
	<App />
</HubStepperProvider>
```

Es un proveedor de traducciones como el de `react-hub-ui-utils`, así que dentro de él no se ven los diccionarios de un `HubTranslationProvider` puesto más arriba. Si tu aplicación ya tiene uno, añádele los textos del stepper con `STEPPER_DICTIONARIES`:

```tsx
import { HubTranslationProvider } from 'react-hub-ui-utils';
import { STEPPER_DICTIONARIES } from 'react-hub-ui-stepper';

<HubTranslationProvider
	language="ca"
	fallbackLanguage="en"
	dictionaries={{
		ca: { ...STEPPER_DICTIONARIES['ca'], ...myCatalanTexts },
		en: { ...STEPPER_DICTIONARIES['en'], ...myEnglishTexts }
	}}
>
	<App />
</HubTranslationProvider>;
```

**El diccionario de tu aplicación.** Con `HubTranslationAdapterProvider`, los textos siguen el idioma de tu biblioteca de traducciones. El stepper busca primero `HUBUI.STEPPER.BACK`, `HUBUI.STEPPER.CONTINUE`, `HUBUI.STEPPER.SUBMIT` y `HUBUI.STEPPER.IN_ORDER`, y después las mismas claves sin el prefijo.

`backLabel`, `continueLabel`, `submitLabel` e `inOrderLabel` mandan sobre las dos.

## Estilos

Cada variable se puede cambiar desde cualquier ámbito. La lista completa está en los [estilos de la documentación](https://hubui.dev/es/stepper/styles/?framework=react).

```css
.my-stepper {
	--hub-stepper-accent: var(--hub-sys-color-success);
	--hub-stepper-surface-color: #ffffff;
	--hub-stepper-gap: 1.5rem;
}
```

`--hub-stepper-accent` da color al paso activo y a los botones de seguir y enviar. Por defecto es `var(--hub-sys-color-primary)`, y lo más corto para cambiarlo es `variant`. Los rellenos y los bordes lo leen por `--hub-stepper-primary-color`, que se puede poner aparte del acento.

### Mixin de Sass

Todos los parámetros son opcionales, y solo se escriben los que pases:

```scss
@use 'react-hub-ui-stepper/styles/index' as *;

.checkout-stepper {
	@include hub-stepper-theme(
		$accent: var(--hub-sys-color-success),
		$gap: 1.5rem,
		$nav-link-active-color: #fff,
		$sidebar-width: 220px
	);
}
```

### Cambiar el tema desde el código

`useHubStepperTheme().setTheme()`, o `createHubStepperTheme()` fuera de un componente, escribe las variables `--hub-stepper-*` en el elemento raíz del documento. Las claves van sin el prefijo. Todos los steppers las toman por delante de sus valores por defecto. Un `variant` sigue decidiendo el acento del suyo.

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
