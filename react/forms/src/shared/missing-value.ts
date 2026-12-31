import { useRef } from 'react';
import { useHubLayoutEffect } from 'react-hub-ui-utils';
import { useHubFieldControl, type HubFieldControl, type HubFieldControlOptions } from './field-control';

/** A field whose value the browser cannot check, and what it has to be told about it. */
export interface MissingValueControl {
	field: HubFieldControl;
	/** Call it on every paint with whether a value is missing. */
	useReportMissing(isMissing: boolean): void;
}

/**
 * {@link useHubFieldControl} for the fields that hold their value in something with no validity of
 * its own: when the value is required and missing, they say it as a text box does.
 */
export function useRequiredFieldControl(options: HubFieldControlOptions): MissingValueControl {
	const missing = useRef(false);
	const field = useHubFieldControl(options, (found) => (missing.current ? { ...found, required: true } : found));
	return {
		field,
		useReportMissing: (isMissing) => {
			const applies = isMissing && field.required && !options.disabled;
			useHubLayoutEffect(() => {
				missing.current = applies;
				field.updateNativeErrors();
			}, [applies]);
		}
	};
}
