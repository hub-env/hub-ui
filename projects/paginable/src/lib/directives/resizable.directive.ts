import { DOCUMENT } from '@angular/common';
import { Directive, ElementRef, Inject, Output } from '@angular/core';
import { Observable } from 'rxjs';
import { listenColumnResize } from './column-resize-drag';

@Directive({
	selector: '[resizable]'
})
export class HubResizableDirective {
	@Output()
	readonly resizable: Observable<number>;

	constructor(
		@Inject(DOCUMENT) private readonly documentRef: any /* Document */,
		@Inject(ElementRef) private readonly elementRef: ElementRef<HTMLElement>
	) {
		this.resizable = new Observable<number>((subscriber) =>
			listenColumnResize(this.elementRef.nativeElement, this.documentRef, (width) => subscriber.next(width))
		);
	}
}
