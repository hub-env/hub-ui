import { forwardRef, useImperativeHandle, useRef, useState, type HTMLAttributes, type Ref } from 'react';
import { HubHost, ucfirst, useHubLayoutEffect, useHubTranslation } from 'react-hub-ui-utils';

/** The two bounds of a range, as the inputs give them. */
export type HubPaginableRange = [string | number | null, string | number | null];

/** Props of {@link HubPaginableTableRangeInput}. */
export interface HubPaginableTableRangeInputProps extends Omit<
	HTMLAttributes<HTMLElement>,
	'children' | 'defaultValue' | 'onBlur'
> {
	/** What both bounds are. A date field shows a visible label too. @default 'number' */
	type?: 'number' | 'date';
	/** What is being bounded, so each field can say which one it is. @default null */
	label?: string | null;
	/** The range, when the application keeps it. Anything that is not a pair is an empty range. */
	value?: HubPaginableRange | null;
	/** The range at first, when the field keeps it. */
	defaultValue?: HubPaginableRange | null;
	/** Called when a bound is committed. */
	onValueChange?: (value: HubPaginableRange) => void;
	/** Name both fields are sent with in a form. */
	name?: string;
	/** Kept for the forms that set it. The fields stay usable. @default false */
	disabled?: boolean;
}

const EMPTY: HubPaginableRange = [null, null];
const pair = (value: unknown): HubPaginableRange =>
	Array.isArray(value) && value.length === 2 ? (value as HubPaginableRange) : EMPTY;

/** Two fields for the lower and upper bound of a column filter. */
export const HubPaginableTableRangeInput = forwardRef(function HubPaginableTableRangeInput(
	{
		type = 'number',
		label = null,
		value: given,
		defaultValue,
		onValueChange,
		name,
		disabled = false,
		...rest
	}: HubPaginableTableRangeInputProps,
	ref: Ref<HTMLElement>
) {
	const element = useRef<HTMLElement>(null);
	useImperativeHandle(ref, () => element.current!, []);
	/* What is being typed lives here until it is committed, controlled or not. */
	const [value, setValue] = useState<HubPaginableRange | null>(given ?? defaultValue ?? EMPTY);
	const [seen, setSeen] = useState(given);
	if (given !== undefined && given !== seen) {
		setSeen(given);
		if (!pair(given).every((bound, at) => bound === pair(seen)[at])) setValue(given);
	}
	const bounds = pair(value);
	const { translate } = useHubTranslation();
	const committed = useRef({ bounds, onValueChange });
	committed.current = { bounds, onValueChange };

	useHubLayoutEffect(() => {
		/* The browser's `change`: React's `onChange` fires on every keystroke. */
		const commit = () => committed.current.onValueChange?.(committed.current.bounds);
		const host = element.current!;
		host.addEventListener('change', commit);
		return () => host.removeEventListener('change', commit);
	}, []);

	const field = (key: 'FROM' | 'TO', index: 0 | 1) => {
		const bound = ucfirst(translate(key));
		return (
			<div className="range-input__field">
				{type === 'date' && <label className="range-input__label">{bound}:</label>}
				<input
					className="range-input__control"
					type={type}
					name={name}
					value={bounds[index] ?? ''}
					placeholder={bound}
					aria-label={label ? `${label}: ${bound}` : bound}
					onChange={(event) => {
						const next: HubPaginableRange = [bounds[0], bounds[1]];
						next[index] = event.target.value;
						committed.current.bounds = next;
						setValue(next);
					}}
				/>
			</div>
		);
	};

	return (
		<HubHost as="hub-table-range-input" {...rest} ref={element}>
			<div className="range-input">
				{field('FROM', 0)}
				{field('TO', 1)}
			</div>
		</HubHost>
	);
});
