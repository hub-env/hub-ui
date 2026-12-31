# react-hub-ui-signature

**English** | [Español](./README.es.md)

SVG-backed signature field for React forms. It records mouse, touch and pen input through Pointer Events (or arrow keys and Space, for signing without a pointer), gives its value as a scalable SVG and can export the rendered canvas as PNG.

Part of [Hub UI](https://hubui.dev/en/?framework=react). Documentation and live examples: [hubui.dev/en/signature/overview/](https://hubui.dev/en/signature/overview/?framework=react). Issues, roadmap and contributing guide: [github.com/hub-env/hub-ui](https://github.com/hub-env/hub-ui).

## Install

```bash
npm install react-hub-ui-signature react-hub-ui-forms react-hub-ui-utils
```

Then load both stylesheets once, at the entry point of the application. The root of the field is
`class="hub-field hub-signature"`, and everything around the canvas (the label row, the helper text,
the validation feedback and the `?` mark that opens it) is styled by `react-hub-ui-forms`, not by the
sheet of the signature. Without the first line the canvas looks right and the rest does not: helper
text and errors are unstyled, and the `?` mark is an empty button.

```tsx
import 'react-hub-ui-forms/styles.css';
import 'react-hub-ui-signature/styles.css';
```

If you use `formTextType="tooltip"`, load the styles of the bubble too. It is appended to `<body>`:

```scss
@use 'react-hub-ui-utils/styles/tooltip';
```

`react-hub-ui-signature/styles` replaces none of these: that entry point forwards the theming mixin
described below.

## Usage

```tsx
import { useState } from 'react';
import { HubSignature } from 'react-hub-ui-signature';

export function ContractForm() {
	const [signature, setSignature] = useState('');
	return <HubSignature name="signature" label="Signature" value={signature} onValueChange={setSignature} />;
}
```

The value is an SVG string. Leave out `value` and the field keeps its own, starting from
`defaultValue`; with a `name` it travels with its `<form>` and goes back to the start on reset. Through
a `ref` you can call `toDataUrl('image/png')` for a bitmap, or `clear()`, `undo()` and `redo()`.

## Props

| Prop                        | Type                                            | Default          | What it does                                                                                                               |
| --------------------------- | ----------------------------------------------- | ---------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `value`                     | `string`                                        | —                | The signature as SVG. A new value is drawn; without it the field keeps its own.                                            |
| `defaultValue`              | `string`                                        | `''`             | Signature to start with, and the one a reset goes back to.                                                                 |
| `name`                      | `string`                                        | —                | Name of the field in its `<form>`.                                                                                         |
| `label`                     | `string`                                        | —                | Visible label, and the accessible name of the surface. See [How the field is named](#how-the-field-is-named).              |
| `labelType`                 | `HubLabelType`                                  | `'stacked'`      | `'horizontal'` puts the label in a first column beside the surface. `'floating'` falls back to stacked.                    |
| `formText`                  | `ReactNode`                                     | —                | Helper text.                                                                                                               |
| `formTextType`              | `'bottom' \| 'tooltip'`                         | `'bottom'`       | Where the helper text goes: under the surface, or behind a `?` at the end of the label row. Only text goes in the tooltip. |
| `height`                    | `number`                                        | `160`            | Logical surface height in CSS pixels. The bitmap and the `viewBox` of the value follow it.                                 |
| `strokeColor`               | `string`                                        | `'currentColor'` | Ink recorded in new strokes, resolved to a concrete colour before capture.                                                 |
| `strokeWidth`               | `number`                                        | `2`              | Base width recorded in new strokes.                                                                                        |
| `readonly`                  | `boolean`                                       | `false`          | Keeps the signature readable and focusable, refuses new strokes.                                                           |
| `controls`                  | `boolean`                                       | `true`           | Shows the built-in clear / undo / redo row.                                                                                |
| `ariaLabel`                 | `string`                                        | `''`             | Accessible name for a surface with **no** visible `label`; ignored when there is one.                                      |
| `labels`                    | `Partial<HubSignatureLabels>`                   | `{}`             | Per-field override of the translated labels.                                                                               |
| `classlist`                 | `string`                                        | —                | Extra classes on the root element, `<hub-signature>`, not on the canvas.                                                   |
| `required`                  | `boolean \| null`                               | `false`          | Shows the asterisk. Without `errors` nor `invalid`, the field reports `required` while it is empty.                        |
| `disabled`                  | `boolean`                                       | `false`          | Refuses strokes and disables the buttons.                                                                                  |
| `errors`                    | `HubFieldErrors \| null`                        | —                | Errors of the field by key.                                                                                                |
| `invalid`                   | `boolean`                                       | —                | Whether the value is wrong. By default, when there are `errors`.                                                           |
| `touched`                   | `boolean`                                       | —                | Whether the field has been used. Errors wait for it. `defaultTouched` sets the start.                                      |
| `showValid`                 | `boolean`                                       | `false`          | Opt-in success state; defaults to the `showValid` of `HubFormsProvider`.                                                   |
| `validFeedback`             | `string \| null`                                | —                | Success message, shown only while `showValid` is on and the field is touched and valid.                                    |
| `invalidFeedbackTemplateFn` | `((key: string, value: any) => string) \| null` | —                | Per-field override of the error-message builder.                                                                           |
| `renderErrors`              | `HubErrorRenderers`                             | —                | Paints some errors your own way, by key.                                                                                   |

The rest of the props (`className`, `style`, `id`, `data-*`, events) go to the root element. The `id`
of the canvas is made by the field.

## Asking what the field holds

The `ref` answers without parsing the SVG.

```tsx
import { useRef } from 'react';
import { HubSignature, type HubSignatureHandle } from 'react-hub-ui-signature';

export function CopySignature() {
	const signature = useRef<HubSignatureHandle>(null);
	const other = useRef<HubSignatureHandle>(null);

	const copy = () => {
		// Validate without parsing the serialized value.
		if (signature.current!.isEmpty()) return;

		// The geometry itself, which the SVG does not carry whole.
		const strokes = signature.current!.toStrokes(); // HubSignatureStroke[]
		other.current!.fromStrokes(strokes); // repaints; onValueChange is not called
	};

	return (
		<>
			<HubSignature ref={signature} />
			<HubSignature ref={other} />
			<button type="button" onClick={copy}>
				Copy
			</button>
		</>
	);
}
```

The `ref` also has `toSvg()`, `toDataUrl(type?)`, `clear()`, `undo()`, `redo()`, `resizeCanvas()`,
`startStroke()`, `moveStroke()`, `finishStroke()`, `cancelStroke()`, `show()`, `hide()`, `toggle()` and
`element`. What `fromStrokes()` draws is not part of `value` until the user changes the signature.

## Reacting while the user draws

| Callback          | Argument                | Called                                                     |
| ----------------- | ----------------------- | ---------------------------------------------------------- |
| `onValueChange`   | `string`                | After a user-originated change, with the SVG               |
| `onDrawStart`     | `HubSignatureDrawEvent` | When a stroke begins                                       |
| `onDrawEnd`       | `HubSignatureDrawEvent` | When a stroke is finished and committed                    |
| `onTouchedChange` | `boolean`               | When the field becomes touched, or a reset takes that back |
| `onBlur`          | `FocusEvent`            | When the focus leaves the field or moves between its parts |

`onDrawStart` and `onDrawEnd` let you react to drawing activity (pausing an autosave, arming a submit
button) without polling the value. They fire for user drawing only, so a value you set never looks
like one, and a stroke that was cancelled rather than finished calls no `onDrawEnd`.

`HubSignatureDrawEvent` is the DOM `PointerEvent | KeyboardEvent`, because a stroke can be written
either way. Narrow with `instanceof` when the input device matters.

## Signing with the keyboard

The field is operable without a pointer. With the surface focused:

| Keys           | Effect                                                          |
| -------------- | --------------------------------------------------------------- |
| Arrow keys     | Move the pen; hold Shift for a coarser step                     |
| Space or Enter | Lower the pen, and press again to lift it and commit the stroke |
| Escape         | Discard the stroke in progress                                  |

The resulting stroke is an ordinary one: same `HubSignatureStroke`, same SVG, same value, same
`onDrawStart` / `onDrawEnd`. It obeys `readonly` and `disabled` like the pointer path, and the
instructions are announced to assistive technology through `aria-describedby`. Translate them under
`HUBUI.SIGNATURE.KEYBOARD_HINT`.

The canvas carries `role="application"` so screen readers hand it the arrow keys instead of using
them to navigate the document. A keyboard signature is a polyline, not handwriting; decide whether
that satisfies what your signature is evidence of.

## How the field is named

`label` is the accessible name. The drawing surface is wired to it with `aria-labelledby`, so the
text a sighted user reads and the text a screen reader announces are the same node. Translating
`label` translates the announcement. Clicking the label focuses the surface.

```tsx
<HubSignature label={t('consent.signature')} />
```

`ariaLabel` names a surface that has **no** visible label, such as a bare box in a layout that labels
it some other way. On a field that has a `label` it is not consulted. Left empty it resolves like the
button texts: `labels` or `HubSignatureProvider`, then `HUBUI.SIGNATURE.ARIA_LABEL`, then the English
`Signature`.

```tsx
<HubSignature controls={false} ariaLabel={t('consent.signature')} />
```

`<label for>` is not used: `for` associates only with labelable elements, and a `<canvas>` is not one.

## Localized actions

The component works with any translation library. Connect yours once with the shared Hub UI adapter;
it gives one dictionary to every Hub UI package. The source is anything with `subscribe` that sends
the dictionary each time the language changes.

```tsx
import { HubTranslationAdapterProvider } from 'react-hub-ui-utils';

<HubTranslationAdapterProvider source={{ dictionary: hubuiDictionary$, namespace: 'HUBUI' }}>
	<App />
</HubTranslationAdapterProvider>;
```

Add `HUBUI.SIGNATURE.ACTION.CLEAR`, `HUBUI.SIGNATURE.ACTION.UNDO` and `HUBUI.SIGNATURE.ACTION.REDO`
to the language files of the application. The `HUBUI` root avoids collisions with your own keys.
Every signature field follows a change of language, and `overrides` maps a single action to another
stream.

`HubSignatureProvider` sets texts for the fields inside it, and `labels` for one field. Both take
strings or streams:

```tsx
<HubSignature labels={{ clear: 'Erase signature' }} />
```

## Theming

Every surface of the field is customizable with `--hub-signature-*` variables. The defaults follow the
field contract of `react-hub-ui-forms` (the drawing surface reads the `--hub-input-*` tokens, the
label reads `--hub-label-*` and the disabled state reads `--hub-form-disabled-opacity`), so theming a
form themes its signature field too.

```scss
@use 'react-hub-ui-signature/styles/index' as hub;

.contract-form {
	@include hub.hub-signature-theme($border-radius: 0.75rem);
}
```

The invalid and valid states colour the drawing surface from `--hub-form-invalid-*` and
`--hub-form-valid-*`, so a signature turns red beside the inputs around it.

**Setting the variables on a wrapper does nothing.** The variables are declared on the field element
itself, and a custom property declared on an element beats one inherited from an ancestor. Target the
field, which is what the mixin does:

```scss
/* Does nothing: the field overrides this on itself. */
.contract-form {
	--hub-signature-bg: #0f172a;
}

/* Works, and is what @include hub-signature-theme() emits. */
.contract-form .hub-signature {
	--hub-signature-bg: #0f172a;
}
```

## Commercial support

These libraries are maintained by [Carlos Morcillo Fernández](https://www.carlosmorcillo.com), a freelance frontend architect working with teams that build and maintain frontend applications.

If your team depends on Hub-UI and needs more than an issue thread can solve, that is my day job: architecture audits, design systems, Angular migrations and team mentoring. For projects that also need design and a full team, I run them through [Frog Hub](https://froghub.es), my development studio.

Have a look at [the services](https://www.carlosmorcillo.com/en/services/) or [tell me about your project](https://www.carlosmorcillo.com/en/contact/).

## License

This project is licensed under the MIT License.
