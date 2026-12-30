import { Injectable } from '@angular/core';
import { ModalRegistry } from './modal-registry';

@Injectable({
	providedIn: 'root'
})
export class ModalService extends ModalRegistry {}
