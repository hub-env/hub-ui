/** When a container reveals its group-level validation errors. */
export type HubGroupErrorTrigger = 'touched' | 'submit' | 'always';

/**
 * Whether a group shows its own errors yet.
 *
 * @param trigger - What it waits for.
 * @param touched - Whether somebody has been in one of its fields.
 * @param submitted - Whether its form has been sent.
 */
export function revealsErrors(trigger: HubGroupErrorTrigger, touched: boolean, submitted: boolean): boolean {
	return trigger === 'always' || submitted || (trigger === 'touched' && touched);
}
