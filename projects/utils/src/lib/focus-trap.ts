import { NgZone } from '@angular/core';

import { Observable } from 'rxjs';
import { take } from 'rxjs/operators';

import { trapFocus } from './focus-trap-core';

export { FOCUSABLE_ELEMENTS_SELECTOR, getFocusableBoundaryElements } from './focus-trap-core';

/**
 * Function that enforces browser focus to be trapped inside a DOM element.
 *
 * Works only for clicks inside the element and navigation with 'Tab', ignoring clicks outside of the element
 *
 * @param zone Angular zone
 * @param element The element around which focus will be trapped inside
 * @param stopFocusTrap$ The observable stream. When completed the focus trap will clean up listeners
 * and free internal resources
 * @param refocusOnClick Put the focus back to the last focused element whenever a click occurs on element (default to
 * false)
 */
export const hubFocusTrap = (zone: NgZone, element: HTMLElement, stopFocusTrap$: Observable<any>, refocusOnClick = false) => {
	zone.runOutsideAngular(() => {
		const release = trapFocus(element, refocusOnClick);
		stopFocusTrap$.pipe(take(1)).subscribe(() => release());
	});
};
