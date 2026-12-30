import { Injectable, inject } from '@angular/core';
import { HubPaginationService } from './pagination.service';
import { TableClientData } from './table-client-data';

/**
 * The {@link TableClientData} engine as an Angular service, reading nested properties through
 * {@link HubPaginationService}.
 *
 * @see HubPaginationService for the raw-item utility variant used in manual setups.
 */
@Injectable({
	providedIn: 'root'
})
export class TableClientDataService extends TableClientData {
	constructor() {
		super(inject(HubPaginationService));
	}
}
