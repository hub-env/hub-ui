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
- Two rails: text pills and a numbered track that refuses to jump over a step that is out of order
- Your own buttons, rail or rail triggers
- A guard that can stop a change of step, also asynchronously
- Tabs with keyboard navigation, right-to-left and a sidebar layout
- Labels in ten languages

## Installation

```bash
npm install react-hub-ui-stepper react-hub-ui-utils
```

```ts
import 'react-hub-ui-utils/styles.css';
import 'react-hub-ui-stepper/styles.css';
```

## Usage

```tsx
import { HubStep, HubStepper, HubStepperProvider } from 'react-hub-ui-stepper';

export function Checkout() {
	return (
		<HubStepperProvider language="en">
			<HubStepper onCompleted={() => console.log('done')}>
				<HubStep title="Address">...</HubStep>
				<HubStep title="Payment">...</HubStep>
			</HubStepper>
		</HubStepperProvider>
	);
}
```

### Your own buttons

```tsx
<HubStepper
	previousButton={<HubPreviousButton>Back</HubPreviousButton>}
	nextButton={<HubNextButton>Save and continue</HubNextButton>}
	submitButton={<HubSubmitButton>Pay</HubSubmitButton>}
>
	...
</HubStepper>
```

Each one takes the place of the built-in button and is disabled by the same rules. They accept any button prop, and `as` to paint another component. They also work inside a step.

### Own rail and triggers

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

`renderNav({ steps, currentIndex })` replaces the whole rail.

### Track rail and saving before a jump

```tsx
<HubStepper nav="track" beforeStepChange={async ({ from }) => await save(from)}>
	<HubStep title="Data" valid={isValid}>
		...
	</HubStep>
	<HubStep title="Summary">...</HubStep>
</HubStepper>
```

## API

### `HubStepper`

| Prop                                           | Default   | Description                                                        |
| ---------------------------------------------- | --------- | ------------------------------------------------------------------ |
| `variant`                                      |           | Accent: a variant name or any CSS color                            |
| `backLabel`, `continueLabel`, `submitLabel`    | `null`    | Labels instead of the translated ones                              |
| `truncateTitles`                               | `false`   | Cuts long titles and shows them whole in a tooltip                 |
| `railLabel`                                    | `'Steps'` | Accessible name of the rail                                        |
| `nav`                                          | `'pills'` | `'pills'` or `'track'`                                             |
| `showControls`                                 | `true`    | Paints the row of buttons                                          |
| `railReadonly`                                 | `false`   | The track becomes a progress indicator                             |
| `inOrderLabel`                                 | `null`    | Text read on a completed track marker                              |
| `beforeStepChange`                             | `null`    | `false`, a promise of `false` or a rejected one cancels the change |
| `options`                                      |           | `{ layout, rtl }`                                                  |
| `renderStepTrigger`, `renderNav`               |           | Your own triggers or rail                                          |
| `previousButton`, `nextButton`, `submitButton` |           | Your own buttons                                                   |
| `onCompleted`, `onPreviousStep`, `onNextStep`  |           | Completion and changes of step                                     |

The `ref` gives `currentIndex`, `steps`, `goTo`, `goToNext`, `goToPrevious`, `canNavigateTo`, `isInOrder`, `isReachable`, `complete`, `layout` and `element`.

### `HubStep`

| Prop       | Default | Description                                                          |
| ---------- | ------- | -------------------------------------------------------------------- |
| `title`    |         | Title in the rail                                                    |
| `disabled` | `false` | The step cannot be activated                                         |
| `valid`    | `null`  | Your verdict on its data. With `null`, a visited step counts as done |

### Translations and theme

- `HubStepperProvider` (`language`, `fallbackLanguage`) loads the bundled dictionaries. If you already use `HubTranslationProvider`, add `STEPPER_DICTIONARIES` to it instead.
- `useHubStepperTheme().setTheme()` assigns properties of `style`, which browsers ignore for CSS variables. Set the tokens in a stylesheet or with the mixin.

## Styling

```css
.my-stepper {
	--hub-stepper-accent: var(--hub-sys-color-success);
	--hub-stepper-gap: 1.5rem;
}
```

Or with Sass:

```scss
@use 'react-hub-ui-stepper/styles' as *;

.checkout-stepper {
	@include hub-stepper-theme($gap: 1.5rem, $sidebar-width: 220px);
}
```

The classes `hub-stepper--animated`, `hub-stepper--anim-slide` and `hub-stepper--anim-fade` set the transition between steps.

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
