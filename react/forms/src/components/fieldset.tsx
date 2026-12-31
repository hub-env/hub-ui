import { forwardRef, useRef, type HTMLAttributes, type ReactNode, type Ref } from 'react';
import { HubHost, hubClassNames, hubMergeRefs } from 'react-hub-ui-utils';
import { useFormGroupControl, type HubGroupControlOptions } from '../shared/group-control';
import { HubLegend } from './legend';

export interface HubFieldsetProps extends HTMLAttributes<HTMLElement>, HubGroupControlOptions {
	/** Fields of the group. */
	children?: ReactNode;
	/**
	 * Element to draw as. `'fieldset'` saves one: by default the `<fieldset>` goes inside a
	 * `<hub-fieldset>`. @default 'hub-fieldset'
	 */
	as?: 'hub-fieldset' | 'fieldset';
	/** Title of the group: a text, a {@link HubLegend} with its own props, or any other content. */
	legend?: ReactNode;
	/** More classes for the root element. */
	classlist?: string;
}

/**
 * Fields that go together, under a title, with the errors of the group after them.
 *
 * ```tsx
 * <HubFieldset as="fieldset" legend="Password" group={{ errors: same ? null : { equal: true } }}>…</HubFieldset>
 * ```
 */
export const HubFieldset = forwardRef<HTMLElement, HubFieldsetProps>(function HubFieldset(
	{
		children,
		as = 'hub-fieldset',
		legend,
		classlist,
		group,
		groupName,
		errorTrigger,
		invalidFeedbackTemplateFn,
		renderErrors,
		className,
		...rest
	},
	ref
) {
	const element = useRef<HTMLElement | null>(null);
	const control = useFormGroupControl({ group, groupName, errorTrigger, invalidFeedbackTemplateFn, renderErrors }, element);
	const root = hubMergeRefs(element, ref);
	const hostClasses = ['hub-fieldset-host', classlist, className];
	const ownClasses = ['hub-fieldset', control.isInvalid && 'hub-fieldset--invalid'];
	const body = (
		<>
			{legend && (
				<legend className="hub-fieldset__legend">
					{typeof legend === 'string' ? <HubLegend>{legend}</HubLegend> : legend}
				</legend>
			)}
			<div className="hub-fieldset__content">{control.provide(children)}</div>
			{control.feedback}
		</>
	);
	if (as === 'fieldset')
		return (
			<fieldset {...rest} ref={root as Ref<HTMLFieldSetElement>} className={hubClassNames(...hostClasses, ...ownClasses)}>
				{body}
			</fieldset>
		);
	return (
		<HubHost as={as} {...rest} ref={root} className={hubClassNames(...hostClasses)}>
			<fieldset className={hubClassNames(...ownClasses)}>{body}</fieldset>
		</HubHost>
	);
});
