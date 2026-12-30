import { Pipe, PipeTransform } from '@angular/core';
import { invertHexColor } from './invert-color';

/**
 * Converts a hexadecimal color string into its inverted counterpart, offering both
 * high-contrast black/white and full-spectrum inversion modes.
 *
 * The name is qualified with the library because `ng-hub-ui-forms` publishes a
 * `HubInvertColorPipe` of its own; the two could not be imported into the same file
 * otherwise. That one resolves any CSS colour and never throws, so prefer it when the
 * application already depends on `ng-hub-ui-forms`.
 *
 * @publicApi
 */
@Pipe({
	name: 'hubBoardInvertColor',
	standalone: true
})
export class HubBoardInvertColorPipe implements PipeTransform {
	/**
	 * Inverts a HEX color value.
	 *
	 * @param hex - Color expressed as a 3- or 6-digit HEX string with or without a hash prefix.
	 * @param bw - When `true`, returns either black or white based on perceived brightness to maximise contrast.
	 * @returns The inverted color represented as a 6-digit HEX string (always prefixed with `#`).
	 * @throws Error if the provided value cannot be parsed as a valid HEX color.
	 */
	transform(hex: string, bw: boolean): string {
		return invertHexColor(hex, bw);
	}
}

/**
 * @deprecated Renamed to `HubBoardInvertColorPipe` (template name `hubBoardInvertColor`),
 * and removed under this name in **23.0.0**. `invertColor` is an unprefixed name in the
 * application's own template namespace, which is not the library's to take. Behaviour is
 * unchanged: this subclass exists only so templates written against the old name keep
 * rendering until the removal.
 */
@Pipe({
	name: 'invertColor',
	standalone: true
})
export class InvertColorPipe extends HubBoardInvertColorPipe {}
