import { Pipe, PipeTransform } from '@angular/core';
import { filterOption } from './table-logic';

/** Value and text of one option of a dropdown filter. Not exported. */
@Pipe({ name: 'hubFilterOption', standalone: true })
export class HubFilterOptionPipe implements PipeTransform {
	transform(option: unknown, filter: { bindValue?: string; bindLabel?: string }) {
		return filterOption(option, filter);
	}
}
