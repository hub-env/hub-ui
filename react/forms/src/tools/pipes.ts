import { get } from '../../../../projects/forms/src/lib/utils/common';

export { invertColor as hubInvertColor } from '../../../../projects/forms/src/lib/pipes/invert-color';
export { ucfirst as hubUcfirst } from '../../../../projects/forms/src/lib/pipes/ucfirst';
export {
	camelToSnakeUpper as hubSnakeUpper,
	joinButLast as hubJoinButLast
} from '../../../../projects/forms/src/lib/utils/common';

/** The value that each item has at a path, such as `'address.city'`. */
export const hubMap = (items: any[], path: string): any[] => items.map((item) => get(item, path));
