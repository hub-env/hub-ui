import { Pipe, PipeTransform } from '@angular/core';
import { invertColor } from './invert-color';

/**
 * Inverts a colour, or returns the best contrasting black/white when `bw` is enabled.
 */
@Pipe({
	name: 'hubInvertColor'
})
export class HubInvertColorPipe implements PipeTransform {
	/**
	 * @param color - Any CSS colour: hex (3/4/6/8 digits, `#` optional), `rgb()`, `hsl()`,
	 * `oklch()`, `oklab()` or a named colour.
	 * @param bw - When `true`, returns the black or white that reads best on `color`.
	 * @param metric - How `bw` decides. `'lightness'` (default) matches the
	 * `--hub-sys-color-*-on` design-system token; `'apca'` and `'wcag'` score the two
	 * candidates instead.
	 * @returns The inverted (or contrasting) colour as a hex string, or `#000000` when the
	 * input is empty or is not a colour this can resolve.
	 */
	transform(color: string, bw: boolean = false, metric: 'lightness' | 'apca' | 'wcag' = 'lightness'): string {
		return invertColor(color, bw, metric);
	}
}
