import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';

import { Observable } from 'rxjs';

import { AvatarConfigService } from './avatar-config.service';
import { defaultColors, defaultDisableSrcCache, defaultSources } from './avatar-defaults';
import { avatarSourceKey, colorForText } from './avatar-settings';
import { AvatarSource } from './sources/avatar-source.enum';
import { Source } from './sources/source';

export { defaultColors, defaultDisableSrcCache, defaultSources };

/**
 * Provides utilities methods related to Avatar component
 */
@Injectable({ providedIn: 'root' })
export class HubAvatarService {
	public avatarSources: AvatarSource[] = defaultSources;
	public avatarColors: string[] = defaultColors;

	private readonly failedSources = new Map<string, Source>();

	constructor(
		private http: HttpClient,
		private avatarConfigService: AvatarConfigService
	) {
		this.overrideAvatarSources();
		this.overrideAvatarColors();
	}

	public fetchAvatar(avatarUrl: string): Observable<unknown> {
		return this.http.get(avatarUrl);
	}

	public getRandomColor(avatarText: string): string {
		return colorForText(avatarText, this.avatarColors);
	}

	public compareSources(sourceType1: AvatarSource, sourceType2: AvatarSource): number {
		return this.getSourcePriority(sourceType1) - this.getSourcePriority(sourceType2);
	}

	public isSource(source: string): boolean {
		return this.avatarSources.includes(source as AvatarSource);
	}

	public isTextAvatar(sourceType: AvatarSource): boolean {
		return [AvatarSource.INITIALS, AvatarSource.VALUE].includes(sourceType);
	}

	public sourceHasFailedBefore(source: Source): boolean {
		return this.failedSources.has(avatarSourceKey(source));
	}

	public markSourceAsFailed(source: Source): void {
		this.failedSources.set(avatarSourceKey(source), source);
	}

	private overrideAvatarSources(): void {
		this.avatarSources = this.avatarConfigService.getAvatarSources(defaultSources);
	}

	private overrideAvatarColors(): void {
		this.avatarColors = this.avatarConfigService.getAvatarColors(defaultColors);
	}

	private getSourcePriority(sourceType: AvatarSource) {
		return this.avatarSources.indexOf(sourceType);
	}
}
