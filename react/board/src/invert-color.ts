import { invertHexColor } from '../../../projects/board/src/lib/pipes/invert-color';

/**
 * Inverts a HEX color. With `bw` it gives black or white, whichever contrasts more. An empty value
 * gives black and one that is not a HEX color throws.
 */
export const hubBoardInvertColor: (hex: string, bw: boolean) => string = invertHexColor;

/** @deprecated Use {@link hubBoardInvertColor}. This name is removed in the same release as in the rest of the family. */
export const invertColor = hubBoardInvertColor;
