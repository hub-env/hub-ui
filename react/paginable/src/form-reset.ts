import { useEffect, type RefObject } from 'react';
import { useHubEvent } from 'react-hub-ui-utils';

/**
 * Follows the reset of the form a table or a list is in. A native reset unticks their boxes without
 * telling React, so what they keep has to go back with it.
 *
 * @param element Element of the component.
 * @param reset Restores what the component keeps and paints it again.
 */
export function useHubFormReset(element: RefObject<HTMLElement | null>, reset: () => void): void {
	const run = useHubEvent(reset);
	useEffect(() => {
		const page = element.current!.ownerDocument;
		/* Heard after the handlers of the application, which may cancel it. */
		const hear = (event: Event) => {
			const form = element.current?.closest('form');
			if (form && event.target === form && !event.defaultPrevented) run();
		};
		page.addEventListener('reset', hear);
		return () => page.removeEventListener('reset', hear);
	}, [element, run]);
}
