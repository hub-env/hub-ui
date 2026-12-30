import { createContext } from 'react';

/** Validation errors by their key, with what each one says about itself: `{ minlength: { requiredLength: 8 } }`. */
export type HubFieldErrors = Record<string, any>;

/** What a form knows of itself or of one of its groups. */
export interface HubFormGroup {
	/** Errors of the group as a whole, such as two values that should match. */
	errors?: HubFieldErrors | null;
	/** Whether somebody has been in one of its fields. When left out, the fields inside say so. */
	touched?: boolean;
	/** Groups inside this one, by name. */
	groups?: Record<string, HubFormGroup>;
}

/** What a field tells the form it is in. */
export interface FieldEntry {
	touched: boolean;
	touch(): void;
}

export interface GroupContextValue {
	group: HubFormGroup | null;
	/** Adds a field. Returns how to take it out. */
	register(field: FieldEntry): () => void;
}

/** Joins the fields to the closest form or group around them. */
export const GroupContext = createContext<GroupContextValue | null>(null);
