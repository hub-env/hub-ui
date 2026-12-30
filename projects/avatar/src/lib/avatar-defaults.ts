import { AvatarSource } from './sources/avatar-source.enum';

/**
 * list of Supported avatar sources
 */
export const defaultSources = [
	AvatarSource.FACEBOOK,
	AvatarSource.GRAVATAR,
	AvatarSource.GITHUB,
	AvatarSource.CUSTOM,
	AvatarSource.INITIALS,
	AvatarSource.VALUE
];

/**
 * list of default colors
 */
export const defaultColors = ['#1abc9c', '#3498db', '#f1c40f', '#8e44ad', '#e74c3c', '#d35400', '#2c3e50', '#7f8c8d'];

/**
 * Default disable custom source cache settings
 */
export const defaultDisableSrcCache = false;
