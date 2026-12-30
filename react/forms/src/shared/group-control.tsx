import { useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import { revealsErrors, type HubGroupErrorTrigger } from '../../../../projects/forms/src/lib/shared/group-errors';
import { get } from '../../../../projects/forms/src/lib/utils/common';
import { HUB_FORMS_CONFIG } from './config';
import { ErrorFeedback, type HubErrorRenderers } from './feedback';
import { GroupContext, type FieldEntry, type HubFieldErrors, type HubFormGroup } from './group-context';

/** What a form and a group of fields take to show their own errors. */
export interface HubGroupControlOptions {
	/** Errors of the group as a whole. Without it, those of the closest group around. */
	group?: HubFormGroup | null;
	/** Name of the group among the `groups` of the one around. `'address.street'` goes further in. */
	groupName?: string;
	/** When the errors are shown: `'touched'`, `'submit'` or `'always'`. @default 'touched' */
	errorTrigger?: HubGroupErrorTrigger;
	/** Builds the messages of the errors of this group. HTML is allowed. */
	invalidFeedbackTemplateFn?: ((key: string, value: any) => string) | null;
	/** Paints some errors in another way, by key. */
	renderErrors?: HubErrorRenderers;
}

/** What {@link useHubGroupControl} gives. */
export interface HubGroupControl {
	/** Whether the errors of the group are on screen. */
	isInvalid: boolean;
	/** Errors of the group. Those of its fields are not here. */
	errors: HubFieldErrors | null;
	/** The errors, ready to be painted. Nothing while there are none to show. */
	feedback: ReactNode;
	/** Puts the group around its fields, so it hears about them. */
	provide(children: ReactNode): ReactNode;
	/** Marks every field inside as touched and shows the errors of the group. */
	submit(): void;
	/** Message of an error: the one of the group, of the configuration or of the library. */
	getInvalidFeedbackTemplate(key: string, value: any): string;
}

const named = (group: HubFormGroup | null | undefined, path: string): HubFormGroup | null =>
	path.split('.').reduce<HubFormGroup | null>((at, name) => get(at?.groups ?? {}, name) ?? null, group ?? null);

/**
 * What a form and a group of fields share: which errors are theirs and when they are shown. Use it to
 * write a container of your own.
 *
 * ```tsx
 * const group = useHubGroupControl({ group: { errors } });
 * return <section>{group.provide(children)}{group.feedback}</section>;
 * ```
 */
export function useHubGroupControl({
	group: given,
	groupName,
	errorTrigger = 'touched',
	invalidFeedbackTemplateFn,
	renderErrors
}: HubGroupControlOptions = {}): HubGroupControl {
	const config = useContext(HUB_FORMS_CONFIG);
	const parent = useContext(GroupContext);
	const fields = useRef(new Set<FieldEntry>());
	const [touchedInside, setTouchedInside] = useState(false);
	const [submitted, setSubmitted] = useState(false);
	const group = given ?? (groupName ? named(parent?.group, groupName) : (parent?.group ?? null));

	const registerAbove = parent?.register;
	const register = useCallback(
		(field: FieldEntry) => {
			const look = () => setTouchedInside([...fields.current].some((one) => one.touched));
			const leaveAbove = registerAbove?.(field);
			fields.current.add(field);
			look();
			return () => {
				fields.current.delete(field);
				leaveAbove?.();
				look();
			};
		},
		[registerAbove]
	);
	const context = useMemo(() => ({ group, register }), [group, register]);

	const errors = group?.errors ?? null;
	const isInvalid = Boolean(errors) && revealsErrors(errorTrigger, group?.touched ?? touchedInside, submitted);
	const getInvalidFeedbackTemplate = invalidFeedbackTemplateFn ?? config.invalidFeedbackTemplateFn;

	return {
		isInvalid,
		errors,
		feedback: (
			<ErrorFeedback
				shown={isInvalid}
				errors={errors}
				renderErrors={renderErrors}
				messageOf={getInvalidFeedbackTemplate}
			/>
		),
		provide: (children) => <GroupContext.Provider value={context}>{children}</GroupContext.Provider>,
		submit: () => {
			fields.current.forEach((field) => field.touch());
			setSubmitted(true);
		},
		getInvalidFeedbackTemplate
	};
}
