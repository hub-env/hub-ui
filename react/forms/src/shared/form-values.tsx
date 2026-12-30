interface FormValuesProps {
	name: string | undefined;
	disabled?: boolean;
	values: unknown[];
}

const isPlain = (value: unknown) => typeof value !== 'object';

/**
 * Sends the value of a field that no control of the browser holds with the rest of its form. It
 * paints nothing without a `name`, so a field that is alone has no more markup than it needs.
 */
export function FormValues({ name, disabled, values }: FormValuesProps) {
	if (!name) return null;
	return values
		.filter((value) => value !== undefined && value !== null)
		.map((value, index) => (
			<input
				key={index}
				type="hidden"
				name={name}
				value={isPlain(value) ? String(value) : JSON.stringify(value)}
				disabled={disabled}
			/>
		));
}
