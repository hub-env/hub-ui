import type { FocusEvent, ReactNode } from 'react';
import { hubClassNames, useHubTooltip } from 'react-hub-ui-utils';
import type { HubLabelType } from '../../../../projects/forms/src/lib/interfaces/common.interface';
import { toAddonList } from '../../../../projects/forms/src/lib/utils/addons';
import type { HubFieldControl } from './field-control';
import { ErrorFeedback, ErrorList, Feedback } from './feedback';

interface PartProps {
	field: HubFieldControl;
}

/** The question mark that carries the help. */
export function Hint({ text }: { text: string }) {
	const tooltip = useHubTooltip<HTMLButtonElement>(text, { placement: 'top' });
	return <button type="button" className="hub-field__hint" aria-label={text} {...tooltip} />;
}

interface FieldLabelProps extends PartProps {
	label?: string;
	labelType?: HubLabelType;
	/** Identifier of the control, unless the field is made of several. */
	htmlFor?: string;
	/** Identifier of the label, for a field that is named by it with `aria-labelledby`. */
	id?: string;
	/** Leaves out the label and keeps the question mark, for a field that paints its label inside. */
	markOnly?: boolean;
}

/** The text of a label with its asterisk. */
export function LabelText({ field, label }: PartProps & { label?: string }) {
	return (
		<>
			{label}{' '}
			{field.required && (
				<span className="hub-field__required" aria-hidden="true">
					*
				</span>
			)}
		</>
	);
}

/**
 * The label of a field and, next to it, the question mark. The mark is there without a label too:
 * the help has nowhere else to go.
 */
export function FieldLabel({ field, label, labelType, htmlFor, id, markOnly }: FieldLabelProps) {
	const text = !markOnly && (label || field.required) && (
		<label
			id={id}
			htmlFor={htmlFor}
			className={hubClassNames(
				'hub-field__label',
				labelType === 'visually-hidden' && 'hub-field__label--visually-hidden'
			)}
		>
			<LabelText field={field} label={label} />
		</label>
	);
	if (!field.showsFormTextTooltip) return <>{text || null}</>;
	return (
		<div className="hub-field__label-row">
			{text || null}
			<Hint text={field.options.formText as string} />
		</div>
	);
}

/** The help under a field. */
export function FieldText({ field }: PartProps) {
	const { formText, disabled } = field.options;
	if (field.showsFormTextTooltip || !formText) return null;
	return (
		<div className={hubClassNames('hub-field__form-text', disabled && 'hub-field__form-text--disabled')}>{formText}</div>
	);
}

/** The errors of a field and its success message. With `plain` they come and go at once, as bare text. */
export function FieldFeedback({ field, plain }: PartProps & { plain?: boolean }) {
	const { isInvalid, showsValid, errors, getInvalidFeedbackTemplate: messageOf } = field;
	const { validFeedback, renderErrors } = field.options;
	const praised = showsValid && Boolean(validFeedback);
	const praise = <span className="hub-field__feedback-text">{validFeedback}</span>;
	if (plain)
		return (
			<>
				{isInvalid && (
					<div className="hub-field__feedback" role="alert">
						<ErrorList errors={errors} messageOf={messageOf} plain />
					</div>
				)}
				{praised && (
					<div className="hub-field__feedback hub-field__feedback--valid" role="status">
						{praise}
					</div>
				)}
			</>
		);
	return (
		<>
			<ErrorFeedback shown={isInvalid} errors={errors} renderErrors={renderErrors} messageOf={messageOf} />
			<Feedback shown={praised} role="status" className="hub-field__feedback hub-field__feedback--valid">
				{praise}
			</Feedback>
		</>
	);
}

/** What goes attached to the edges of a control. */
export interface HubFieldAddons {
	/** Text attached before the control, such as a unit. With several, one after another. */
	prepend?: string | string[];
	/** Text attached after the control. */
	append?: string | string[];
	/** Any other thing attached before the control, such as a button. */
	prependContent?: ReactNode;
	/** Any other thing attached after the control. */
	appendContent?: ReactNode;
}

interface AttachedProps extends HubFieldAddons {
	/** Class of the field, which names those of its pieces. */
	block: string;
	/** More classes for the group. */
	className?: string;
	/** Called when the focus leaves one of the pieces. */
	onBlur?: (event: FocusEvent<HTMLElement>) => void;
	/** The control. */
	children: ReactNode;
	/** What goes on top of the group, after everything that is attached to it. */
	over?: ReactNode;
}

/** Whether a slot has something to paint. */
export const isThere = (content: ReactNode) => content !== undefined && content !== null && content !== false;

/** A control between what is attached to its edges. */
export function Attached({ block, className, onBlur, children, over, ...addons }: AttachedProps) {
	const { prepend, append, prependContent, appendContent } = addons;
	const before = toAddonList(prepend ?? '');
	const after = toAddonList(append ?? '');
	const piece = (kind: 'addon' | 'attached', side: 'prepend' | 'append') => `${block}__${kind} ${block}__${kind}--${side}`;
	return (
		<div
			className={hubClassNames(
				`${block}__group`,
				(before.length > 0 || isThere(prependContent)) && `${block}__group--has-prepend`,
				(after.length > 0 || isThere(appendContent)) && `${block}__group--has-append`,
				className
			)}
			onBlur={onBlur}
		>
			{isThere(prependContent) && <span className={piece('attached', 'prepend')}>{prependContent}</span>}
			{before.map((text, index) => (
				<span key={index} className={piece('addon', 'prepend')}>
					{text}
				</span>
			))}
			{children}
			{after.map((text, index) => (
				<span key={index} className={piece('addon', 'append')}>
					{text}
				</span>
			))}
			{isThere(appendContent) && <span className={piece('attached', 'append')}>{appendContent}</span>}
			{over}
		</div>
	);
}
