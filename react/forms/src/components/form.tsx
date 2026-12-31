import { forwardRef, useRef, type FormHTMLAttributes, type ReactNode } from 'react';
import { hubClassNames, hubMergeRefs } from 'react-hub-ui-utils';
import { useFormGroupControl, type HubGroupControlOptions } from '../shared/group-control';

export interface HubFormProps extends FormHTMLAttributes<HTMLFormElement>, HubGroupControlOptions {
	/** Fields and buttons of the form. */
	children?: ReactNode;
}

/**
 * A `<form>` that shows its own errors, those that belong to no field in particular, after its
 * content.
 *
 * When it is sent it stays on the page, marks every field as touched so each one shows what is wrong
 * with it, and then calls your `onSubmit`. With a function as `action`, React 19 runs it.
 *
 * ```tsx
 * <HubForm group={{ errors: passwords === repeated ? null : { equal: true } }} onSubmit={save}>…</HubForm>
 * ```
 */
export const HubForm = forwardRef<HTMLFormElement, HubFormProps>(function HubForm(
	{ children, group, groupName, errorTrigger, invalidFeedbackTemplateFn, renderErrors, className, onSubmit, ...rest },
	ref
) {
	const element = useRef<HTMLFormElement | null>(null);
	const control = useFormGroupControl({ group, groupName, errorTrigger, invalidFeedbackTemplateFn, renderErrors }, element);
	return (
		<form
			noValidate
			{...rest}
			ref={hubMergeRefs(element, ref)}
			className={hubClassNames('hub-form-host', control.isInvalid && 'hub-form--invalid', className)}
			onSubmit={(event) => {
				/* Preventing it would also stop the function, which never leaves the page. */
				if (typeof rest.action !== 'function') event.preventDefault();
				control.submit();
				onSubmit?.(event);
			}}
		>
			{control.provide(children)}
			{control.feedback}
		</form>
	);
});
