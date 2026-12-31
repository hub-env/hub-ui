# react-hub-ui-stepper

[Español](./README.es.md) | **English**

[![NPM Version](https://img.shields.io/npm/v/react-hub-ui-stepper.svg)](https://www.npmjs.com/package/react-hub-ui-stepper)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

A stepper for React 18 and 19: multi-step forms and wizards with a rail of steps, keyboard support and built-in controls.

## Documentation and Live Examples

This package is part of [Hub UI](https://hubui.dev/en/?framework=react), a collection of component libraries for Angular and React.

- Docs: https://hubui.dev/en/stepper/overview/?framework=react
- Live examples: https://hubui.dev/en/stepper/examples/?framework=react
- Hub UI: https://hubui.dev/en/?framework=react
- Hub UI on GitHub (issues, roadmap and contributing): https://github.com/hub-env/hub-ui

## Library family `react-hub-ui`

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
- [react-hub-ui-stepper](https://www.npmjs.com/package/react-hub-ui-stepper) ← you are here
- [react-hub-ui-toast](https://www.npmjs.com/package/react-hub-ui-toast)
- [react-hub-ui-utils](https://www.npmjs.com/package/react-hub-ui-utils)

## Features

- Steps declared as components, with their own content, which stays mounted while another step is shown
- Two rails: text pills, or the inline `nav="track"` with numbered markers, a connector and a tick on every step in order
- Your own buttons, rail or rail triggers
- Step validity: say whether each step passes with `valid`, and the stepper decides what the user can reach
- `beforeStepChange`, a guard that runs before the step moves, so you can save what was typed and refuse the jump if saving fails
- A WAI-ARIA tablist rail with full keyboard navigation
- Right to left, and a sidebar layout
- CSS transitions between steps, off until you ask for them
- Long titles can be cut, with the full text in a tooltip
- Labels in ten languages
- Themes with CSS variables or with the `hub-stepper-theme()` Sass mixin

The stepper never inspects your forms. It takes your verdict in `valid` and works out from it what the user can reach.

### Four words this library keeps apart

- **Visited**: the user has stood on the step.
- **Valid**: your component says that its data passes.
- **In order**: stated valid or, when nothing has been stated, visited.
- **Reachable**: the track lets the user jump to it from the current step.

`isCompleted`, in the context of a trigger, is none of them. It is `index < currentIndex`, the position and nothing else.

### Accessibility

The rail is a WAI-ARIA `tablist`: each trigger is a `tab` and the content of each step a `tabpanel`. It has a roving tabindex, so it is a single Tab stop. The arrow keys move the focus between the enabled steps and wrap around, `Home` and `End` go to the first and the last one, and `Enter` or `Space` activates the focused step under the same rules as a click. The accessible name of the rail is `railLabel`, `'Steps'` by default.

## Installation

```bash
npm install react-hub-ui-stepper react-hub-ui-utils
```

```ts
import 'react-hub-ui-utils/styles.css';
import 'react-hub-ui-stepper/styles.css';
```

The first sheet has the styles of the tooltip that `truncateTitles` uses.

## Usage

Put `HubStepperProvider` around the steppers, so the built-in Back, Continue and Submit buttons have text:

```tsx
import { HubStep, HubStepper, HubStepperProvider } from 'react-hub-ui-stepper';

export function Checkout() {
	return (
		<HubStepperProvider language="en">
			<HubStepper onCompleted={() => console.log('done')}>
				<HubStep title="Address">...</HubStep>
				<HubStep title="Payment">...</HubStep>
				<HubStep title="Review">...</HubStep>
			</HubStepper>
		</HubStepperProvider>
	);
}
```

## Examples

### Linear stepper

Enable and disable the steps from your own state:

```tsx
<HubStepper onCompleted={finish}>
	<HubStep title="Step 1">...</HubStep>
	<HubStep title="Step 2" disabled={!isFirstStepValid}>
		...
	</HubStep>
</HubStepper>
```

### Custom navigation

`renderNav` replaces the whole rail. It receives `steps`, with the `title`, `disabled` and the rest of the state of each one, and `currentIndex`. Move with `goTo()`, on the `ref` of the stepper:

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
						{step.title || `Step ${step.index + 1}`}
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

The tablist, the roving tabindex and the arrow keys belong to the built-in rail. Your own rail has to bring its semantics.

### Custom buttons

```tsx
<HubStepper
	previousButton={<HubPreviousButton className="btn-back">Go back</HubPreviousButton>}
	nextButton={<HubNextButton className="btn-next">Next step</HubNextButton>}
	submitButton={<HubSubmitButton className="btn-done">Complete</HubSubmitButton>}
>
	...
</HubStepper>
```

Each one takes the place of the built-in button and is disabled by the same rules. They accept any button prop, and `as` to paint another component. They also work inside a step: set `showControls={false}` to remove the row of buttons when the steps bring their own.

The buttons can live outside the stepper. The `footerSelector` of a Hub UI dialog takes them to the footer with `.hub-stepper__controls`, where they keep working and keep their look. A variable you set on the stepper has to be set on `.hub-stepper__button` too, because they no longer inherit from the stepper.

### Step transitions

Transitions are plain CSS. Add `hub-stepper--animated` to the stepper and choose `hub-stepper--anim-slide`, the default, or `hub-stepper--anim-fade`. The duration is `--hub-stepper-animation-duration`:

```tsx
<HubStepper
	className="hub-stepper--animated hub-stepper--anim-fade"
	style={{ '--hub-stepper-animation-duration': '240ms' } as CSSProperties}
>
	<HubStep title="Profile">...</HubStep>
	<HubStep title="Summary">...</HubStep>
</HubStepper>
```

### Custom rail triggers

When you only want another control inside each item of the rail, such as a numbered circle or an icon, use `renderStepTrigger`. The rail keeps its list, its `role="tablist"`, its orientation and its label:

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
	<HubStep title="Account">...</HubStep>
	<HubStep title="Payment">...</HubStep>
</HubStepper>;
```

The context has `step`, `title`, `index`, `isCurrent`, `isCompleted`, `disabled`, `visited`, `valid`, `inOrder` and `reachable`. Activating the step is up to you. Give your trigger `role="tab"`, so the arrow keys, `Home` and `End` of the rail reach it.

With both props, `renderNav` wins. The track draws its own markers and ignores `renderStepTrigger`.

### Inline track rail

`nav="track"` changes the pills for one numbered marker per step, joined by a connector, with a tick in the corner of every step in order. The number stays visible under it.

The track adds a rule the pills do not have: a jump back is always allowed, and a jump forward only when every step in between is in order.

```tsx
<HubStepper nav="track" beforeStepChange={saveBeforeLeaving}>
	<HubStep title="Account" valid={isAccountValid}>
		...
	</HubStep>
	<HubStep title="Address" valid={isAddressValid}>
		...
	</HubStep>
	<HubStep title="Review">...</HubStep>
</HubStepper>
```

`valid` has three states. `true` and `false` are your verdict. Without the prop nobody has looked yet, and the step counts as in order once it has been visited.

### Saving before a jump

`beforeStepChange` runs while the stepper is still on the step being left. Return `false`, a promise of `false` or a promise that rejects, and the move is cancelled:

```tsx
const saveBeforeLeaving = async ({ from }: StepperStepChange) => {
	try {
		await drafts.save(from);
		return true;
	} catch {
		toast.error(`Could not save step ${from + 1}`);
		return false;
	}
};
```

`onNextStep` cannot do this, because it is called when the step has already changed. It is the same contract as `beforeDismiss` in `react-hub-ui-portal`.

## API

### `HubStepper`

| Prop                | Type                             | Default   | Description                                                                                                                                                                                                                           |
| ------------------- | -------------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `variant`           | `string`                         |           | Accent of the active step and of the next and submit buttons, primary without it. `primary`, `secondary`, `success`, `danger`, `warning`, `info`, `neutral`, `light`, `dark` or any other name, read from `--hub-sys-color-<variant>` |
| `backLabel`         | `string \| null`                 | `null`    | Text of the back button. With `null`, the translated `BACK`                                                                                                                                                                           |
| `continueLabel`     | `string \| null`                 | `null`    | Text of the continue button. With `null`, the translated `CONTINUE`                                                                                                                                                                   |
| `submitLabel`       | `string \| null`                 | `null`    | Text of the submit button. With `null`, the translated `SUBMIT`                                                                                                                                                                       |
| `truncateTitles`    | `boolean`                        | `false`   | Cuts each title of the rail at `--hub-stepper-nav-title-max-width` (`12rem`) and shows it whole in a tooltip when it does not fit                                                                                                     |
| `railLabel`         | `string`                         | `'Steps'` | Accessible name of the rail                                                                                                                                                                                                           |
| `nav`               | `'pills' \| 'track'`             | `'pills'` | Which rail is drawn                                                                                                                                                                                                                   |
| `showControls`      | `boolean`                        | `true`    | Paints the row of buttons. With `false` the row is not in the page, your own buttons included                                                                                                                                         |
| `railReadonly`      | `boolean`                        | `false`   | With `nav="track"`, the rail is a progress indicator: its markers cannot be focused or clicked, and it is no longer a `tablist`. The pills ignore it                                                                                  |
| `inOrderLabel`      | `string \| null`                 | `null`    | What a screen reader hears on a marker with a tick. With `null`, the translated `IN_ORDER`                                                                                                                                            |
| `beforeStepChange`  | `StepperStepChangeGuard \| null` | `null`    | Asked before the active step changes. `false`, a promise of `false` or a rejected one cancels the move                                                                                                                                |
| `options`           | `StepperOptions`                 |           | Layout and direction                                                                                                                                                                                                                  |
| `renderStepTrigger` | `(context) => ReactNode`         |           | Draws the trigger of each step in the pills rail                                                                                                                                                                                      |
| `renderNav`         | `(context) => ReactNode`         |           | Draws the whole rail                                                                                                                                                                                                                  |
| `previousButton`    | `ReactNode`                      |           | A `HubPreviousButton` instead of the built-in one                                                                                                                                                                                     |
| `nextButton`        | `ReactNode`                      |           | A `HubNextButton` instead of the built-in one                                                                                                                                                                                         |
| `submitButton`      | `ReactNode`                      |           | A `HubSubmitButton` instead of the built-in one                                                                                                                                                                                       |
| `onCompleted`       | `() => void`                     |           | The last step was completed                                                                                                                                                                                                           |
| `onPreviousStep`    | `(index: number) => void`        |           | The stepper moved back, to this index                                                                                                                                                                                                 |
| `onNextStep`        | `(index: number) => void`        |           | The stepper moved forward, to this index                                                                                                                                                                                              |

It also takes the attributes of an element, such as `className`, `style` or `id`. Its `ref` is a `HubStepperHandle`:

| Member                      | Signature                    | Description                                                                                                          |
| --------------------------- | ---------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `element`                   | `HTMLElement`                | The root element                                                                                                     |
| `currentIndex`              | `number`                     | Position of the active step                                                                                          |
| `steps`                     | `HubStepState[]`             | The steps, in order                                                                                                  |
| `currentStep`               | `HubStepState \| null`       | The active step                                                                                                      |
| `layout`                    | `() => StepperLayout`        | The layout in use                                                                                                    |
| `goTo`                      | `(index: number) => void`    | Activates a step, when `canNavigateTo()` allows it and `beforeStepChange` lets it through                            |
| `goToPrevious` / `goToNext` | `() => void`                 | Moves one step back or forward                                                                                       |
| `canNavigateTo`             | `(index: number) => boolean` | Whether the step exists and is not `disabled`                                                                        |
| `isInOrder`                 | `(index: number) => boolean` | Whether the step is stated valid or, with nothing stated, has been visited                                           |
| `isReachable`               | `(index: number) => boolean` | What the track allows: back always, forward only when every step in between is in order, and never a `disabled` step |
| `complete`                  | `() => void`                 | Calls `onCompleted`                                                                                                  |

### `HubStep`

| Prop       | Type              | Default | Description                                                                              |
| ---------- | ----------------- | ------- | ---------------------------------------------------------------------------------------- |
| `title`    | `string`          |         | Text in the rail. Without it, `Step N`                                                   |
| `disabled` | `boolean`         | `false` | The step cannot be activated from the rail nor with the buttons                          |
| `valid`    | `boolean \| null` | `null`  | Your verdict on its data. With `null`, the step counts as in order once it was visited   |
| `children` | `ReactNode`       |         | Content of the step. It stays mounted, and keeps its state, while another step is active |

Its `ref` gives `element` and `isAccessible()`. The position, `visited` and `inOrder` belong to the stepper: read them in `steps`, on its `ref`, or in the context of the render props. A step counts as visited when it is reached. A jump over it does not count, and going back does not undo it.

### Buttons

| Component           | What it does           | Disabled while                                   |
| ------------------- | ---------------------- | ------------------------------------------------ |
| `HubNextButton`     | Calls `goToNext()`     | The next step cannot be reached                  |
| `HubPreviousButton` | Calls `goToPrevious()` | There is no enabled step before                  |
| `HubSubmitButton`   | Calls `complete()`     | The active step is `disabled` or is not in order |

### Classes of the root element

| Class                     | Effect                                                                |
| ------------------------- | --------------------------------------------------------------------- |
| `hub-stepper--animated`   | Turns the transition between steps on. Without it they change at once |
| `hub-stepper--anim-slide` | Slides. It is also what you get with only `hub-stepper--animated`     |
| `hub-stepper--anim-fade`  | Fades                                                                 |

### Types

```ts
interface StepperOptions {
	layout?: StepperLayout; // StepperLayout.Vertical or StepperLayout.Sidebar
	rtl?: boolean;
}

type StepperNavVariant = 'pills' | 'track';

interface StepperStepChange {
	from: number; // the step being left, still the active one while the guard runs
	to: number; // the step the stepper would land on
}

type StepperStepChangeGuard = (change: StepperStepChange) => boolean | Promise<boolean>;

interface StepperConfig {
	language?: string; // 'es' by default
	fallbackLanguage?: string; // 'en' by default
}
```

Also exported: `StepperAnimationDirection`, `HubStepperProps`, `HubStepProps`, `HubStepperButtonProps`, `HubStepperHandle`, `HubStepHandle`, `HubStepState`, `HubStepTriggerContext`, `HubStepperNavContext` and `HubStepperRender`.

## Internationalization

There are two ways to translate the built-in buttons, and you can use both.

**The bundled dictionaries.** `HubStepperProvider` brings `en`, `es`, `ca`, `eu`, `gl`, `ast`, `an`, `de`, `zh` and `ar`:

```tsx
<HubStepperProvider language="en" fallbackLanguage="en">
	<App />
</HubStepperProvider>
```

It is a translation provider like the one of `react-hub-ui-utils`, so inside it the dictionaries of a `HubTranslationProvider` placed above are not seen. If your application has one already, add the texts of the stepper to it with `STEPPER_DICTIONARIES`:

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

**The dictionary of your application.** With `HubTranslationAdapterProvider`, the texts follow the language of your translation library. The stepper looks for `HUBUI.STEPPER.BACK`, `HUBUI.STEPPER.CONTINUE`, `HUBUI.STEPPER.SUBMIT` and `HUBUI.STEPPER.IN_ORDER` first, and then for the same keys without the prefix.

`backLabel`, `continueLabel`, `submitLabel` and `inOrderLabel` win over both.

## Styling

Every token can be set from any scope. The whole list is in the [styles of the documentation](https://hubui.dev/en/stepper/styles/?framework=react).

```css
.my-stepper {
	--hub-stepper-accent: var(--hub-sys-color-success);
	--hub-stepper-surface-color: #ffffff;
	--hub-stepper-gap: 1.5rem;
}
```

`--hub-stepper-accent` colours the active step and the next and submit buttons. It is `var(--hub-sys-color-primary)` by default, and the shortest way to change it is `variant`. The fills and borders read it through `--hub-stepper-primary-color`, which you can set apart from the accent.

### Sass mixin

Every parameter is optional, and only the ones you pass are written:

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

### Theme writer

`useHubStepperTheme().setTheme()`, or `createHubStepperTheme()` outside a component, writes the `--hub-stepper-*` variables on the root element of the document. Keys go without the prefix. Every stepper takes them over its own defaults. A `variant` still decides the accent of its stepper.

## Contributing

Contributions are welcome:

1. Fork the repository
2. Create your feature branch: `git checkout -b feature/my-new-feature`
3. Commit your changes: `git commit -am 'Add some feature'`
4. Push to the branch: `git push origin feature/my-new-feature`
5. Submit a pull request

## Support the Project

If this project is useful to you, you can buy me a coffee:

[!["Buy Me A Coffee"](https://www.buymeacoffee.com/assets/img/custom_images/orange_img.png)](https://buymeacoffee.com/carlosmorcillo)

## Commercial support

These libraries are maintained by [Carlos Morcillo Fernández](https://www.carlosmorcillo.com), a freelance frontend architect working with teams that build and maintain web applications.

If your team depends on Hub-UI and needs more than an issue thread can solve, that is my day job: architecture audits, design systems, migrations and team mentoring. For projects that also need design and a full team, I run them through [Frog Hub](https://froghub.es), my development studio.

Have a look at [the services](https://www.carlosmorcillo.com/en/services/) or [tell me about your project](https://www.carlosmorcillo.com/en/contact/).

## License

MIT © [Carlos Morcillo Fernández](https://www.carlosmorcillo.com). See the [LICENSE](LICENSE) file.
