/** Heading level announced by assistive technology, from `h1` to `h6`. */
export type HubBoardHeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

/** Application-wide defaults for `ng-hub-ui-board`. */
export interface HubBoardConfig {
	/** Level of the column titles. */
	headingLevel: HubBoardHeadingLevel;
}

/**
 * Configuration used when the application sets none of its own.
 *
 * Level 2 is the only one that never skips a level, whatever heading the page has before the board.
 */
export const defaultHubBoardConfig: HubBoardConfig = { headingLevel: 2 };
