import { Injectable } from '@angular/core';
import { PanelGeometry } from './panel-geometry';

/**
 * Calculates dropdown panel dimensions, virtual-scroll ranges, and scroll offsets. One for each select.
 *
 * @since 3.0.0
 */
@Injectable()
export class SelectPanelService extends PanelGeometry {}
