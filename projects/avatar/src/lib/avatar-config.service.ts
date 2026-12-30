import { Inject, Injectable, Optional } from '@angular/core';

import type { AvatarConfig } from './avatar-config';
import { AVATAR_CONFIG } from './avatar-config.token';
import { configuredColors, configuredDisableSrcCache, configuredSources } from './avatar-settings';
import { AvatarSource } from './sources/avatar-source.enum';

@Injectable({ providedIn: 'root' })
export class AvatarConfigService {
	constructor(
		@Optional()
		@Inject(AVATAR_CONFIG)
		public userConfig: AvatarConfig
	) {}

	public getAvatarSources(defaultSources: AvatarSource[]): AvatarSource[] {
		return configuredSources(this.userConfig, defaultSources);
	}

	public getAvatarColors(defaultColors: string[]): string[] {
		return configuredColors(this.userConfig, defaultColors);
	}

	public getDisableSrcCache(defaultDisableSrcCache: boolean): boolean {
		return configuredDisableSrcCache(this.userConfig, defaultDisableSrcCache);
	}
}
