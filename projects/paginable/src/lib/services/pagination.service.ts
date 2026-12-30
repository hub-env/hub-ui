import { Injectable } from '@angular/core';
import { PaginationLogic } from './pagination-logic';

@Injectable({
	providedIn: 'root'
})
export class HubPaginationService {
	generate(items: any[] | ReadonlyArray<any>, params: any): any {
		return PaginationLogic.prototype.generate.call(this, items, params);
	}

	/**
	 * Creates an array of elements, sorted in ascending or descending order by the results of running each element
	 * in a collection thru each iteratee. This method performs a stable sort, that is, it preserves the original s
	 * ort order of equal elements. The iteratees are invoked with one argument: (value).
	 *
	 * @param collection
	 * @param iteratee
	 * @param direction
	 */
	orderBy(collection: any[], iteratee: string, direction: string = 'ASC'): any[] {
		return PaginationLogic.prototype.orderBy.call(this, collection, iteratee, direction);
	}

	get(object: any, path: string | any[]) {
		return PaginationLogic.prototype.get.call(this, object, path);
	}
}
