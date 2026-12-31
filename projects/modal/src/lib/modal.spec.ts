import type { MockedObject } from 'vitest';
import { EventEmitter, Injector, TemplateRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HubModalConfig, HubModalOptions } from './modal-config';
import { HubModalPlacement } from './modal-placement';
import { HubModalRef } from './modal-ref';
import { HubModalStack } from './modal-stack';
import { HubModal } from './modal';

describe('HubModal', () => {
	let service: HubModal;
	let injector: Injector;
	let modalStack: Pick<MockedObject<HubModalStack>, 'open' | 'dismissAll' | 'hasOpenModals'> & {
		activeInstances: EventEmitter<HubModalRef<any>[]>;
	};
	let modalConfig: HubModalConfig;

	beforeEach(() => {
		modalStack = {
			open: vi.fn().mockName('HubModalStack.open'),
			dismissAll: vi.fn().mockName('HubModalStack.dismissAll'),
			hasOpenModals: vi.fn().mockName('HubModalStack.hasOpenModals'),
			activeInstances: new EventEmitter<HubModalRef<any>[]>()
		};
		modalConfig = new HubModalConfig();

		TestBed.configureTestingModule({
			providers: [
				HubModal,
				{ provide: HubModalStack, useValue: modalStack as unknown as HubModalStack },
				{ provide: HubModalConfig, useValue: modalConfig }
			]
		});

		service = TestBed.inject(HubModal);
		injector = TestBed.inject(Injector);
	});

	it('should be created', () => {
		expect(service).toBeTruthy();
	});

	it('should delegate opening to the stack with merged config options', () => {
		const modalRef = {} as HubModalRef<TemplateRef<unknown>>;
		const template = {} as TemplateRef<unknown>;
		const options: HubModalOptions = {
			size: 'lg',
			windowClass: 'custom-window',
			placement: HubModalPlacement.End
		};

		modalConfig.animation = false;
		modalConfig.backdrop = 'static';
		modalStack.open.mockReturnValue(modalRef);

		const result = service.open(template, options);

		expect(result).toBe(modalRef);
		expect(modalStack.open).toHaveBeenCalledWith(
			injector,
			template,
			expect.objectContaining({
				animation: false,
				backdrop: 'static',
				placement: HubModalPlacement.End,
				size: 'lg',
				windowClass: 'custom-window'
			})
		);
	});

	it('should expose activeInstances from the stack', async () => {
		service.activeInstances.subscribe((instances) => {
			expect(instances).toEqual([]);
		});
		modalStack.activeInstances.emit([]);
	});

	it('should delegate dismissAll to the stack', () => {
		service.dismissAll('cancel');
		expect(modalStack.dismissAll).toHaveBeenCalledWith('cancel');
	});

	it('should delegate hasOpenModals to the stack', () => {
		modalStack.hasOpenModals.mockReturnValue(true);
		expect(service.hasOpenModals()).toBe(true);
		expect(modalStack.hasOpenModals).toHaveBeenCalled();
	});
});

describe('a modal that is told to close while it is leaving', () => {
	it('closes once and gives the focus back to what opened it', async () => {
		const style = document.head.appendChild(document.createElement('style'));
		style.textContent = 'hub-modal-window, hub-modal-window * { transition: opacity 0.05s linear; }';
		const opener = document.body.appendChild(document.createElement('button'));
		opener.focus();
		const closed = vi.fn();
		const dismissed = vi.fn();
		const hidden = vi.fn();
		const ref = TestBed.inject(HubModal).open('Text', { animation: true, backdrop: false });
		ref.closed.subscribe(closed);
		ref.dismissed.subscribe(dismissed);
		ref.hidden.subscribe(hidden);
		await vi.waitFor(() => expect(document.querySelector('hub-modal-window.show')).not.toBeNull());

		ref.close('first');
		ref.close('second');
		ref.dismiss('third');
		await vi.waitFor(() => expect(hidden).toHaveBeenCalled());

		expect(closed.mock.calls).toEqual([['first']]);
		expect(dismissed).not.toHaveBeenCalled();
		await vi.waitFor(() => expect(document.activeElement).toBe(opener));
		style.remove();
		opener.remove();
	});
});
