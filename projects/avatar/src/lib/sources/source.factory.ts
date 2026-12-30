import { Injectable } from '@angular/core';
import { Source } from './source';
import { SourceCreator } from './source.creator';
import { AvatarSource } from './avatar-source.enum';
import { sourceCreators } from './source.creators';
import { AvatarConfigService } from '../avatar-config.service';
import { defaultDisableSrcCache } from '../avatar.service';

/**
 * Factory class that implements factory method pattern.
 * Used to create Source implementation class based
 * on the source Type
 */
@Injectable({ providedIn: 'root' })
export class SourceFactory {
	private sources: { [key: string]: SourceCreator } = {};

	constructor(avatarConfigService: AvatarConfigService) {
		this.sources = sourceCreators(avatarConfigService.getDisableSrcCache(defaultDisableSrcCache));
	}

	public newInstance(sourceType: AvatarSource, sourceValue: string): Source {
		return new this.sources[sourceType](sourceValue);
	}
}
