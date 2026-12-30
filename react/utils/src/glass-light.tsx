import { useEffect, type ReactNode } from 'react';
import { followPointerLight } from '../../../projects/utils/src/lib/glass-light-core';

/**
 * Makes the sheen of glass surfaces follow the pointer.
 *
 * The glass layer of ng-hub-ui-ds draws the sheen at `--hub-glass-light-x/-y` of each
 * `.hub-glass-surface`, by default just above its top edge, out of sight. This writes those two
 * values on every surface under the pointer and drops them when the pointer leaves. How bright,
 * how wide and what colour it is stay in CSS.
 *
 * Put it once, around the application or anywhere in it. Nothing runs on the server or for a
 * reader who asked for reduced motion.
 */
export function HubGlassLightProvider({ children }: { /** Your application, if you wrap it. */ children?: ReactNode }) {
	useEffect(() => followPointerLight(document), []);
	return <>{children}</>;
}
