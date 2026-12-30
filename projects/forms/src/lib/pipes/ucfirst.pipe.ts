import { Pipe, PipeTransform } from '@angular/core';
import { ucfirst } from './ucfirst';

/**
 * Capitalizes the first letter of a string, skipping leading non-letter characters.
 */
@Pipe({
	name: 'hubUcfirst'
})
export class HubUcfirstPipe implements PipeTransform {
	/**
	 * @param value - Input string.
	 * @returns The string with its first letter uppercased.
	 */
	transform(value: string = ''): string {
		return ucfirst(value);
	}
}
