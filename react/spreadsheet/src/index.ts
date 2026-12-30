export type * from '../../../projects/spreadsheet/src/lib/models/spreadsheet.types';
export * from '../../../projects/spreadsheet/src/lib/models/spreadsheet-records';
export type { HubSpreadsheetFilter, HubSpreadsheetFilters } from '../../../projects/spreadsheet/src/lib/models/row-filters';
export {
	cellMatchesFilter,
	filteredOutRows,
	isFilterActive,
	toggleFilterValue,
	withFilter
} from '../../../projects/spreadsheet/src/lib/models/row-filters';
export type {
	HubClipboardCell,
	HubClipboardPayload,
	HubClipboardWrite
} from '../../../projects/spreadsheet/src/lib/clipboard/clipboard-table';
export {
	parseClipboardTable,
	parseDecimal,
	serialiseClipboardTable
} from '../../../projects/spreadsheet/src/lib/clipboard/clipboard-table';
export * from '../../../projects/spreadsheet/src/lib/models/spreadsheet-structure';
export type {
	HubSpreadsheetCellContext,
	HubSpreadsheetEditorContext,
	HubSpreadsheetHeaderContext
} from '../../../projects/spreadsheet/src/lib/components/spreadsheet/sheet-contexts';
export { displayValue, isTruthy, optionFor, parseForColumn } from '../../../projects/spreadsheet/src/lib/columns/cell-values';

/* Formulas: the parser, the evaluator and running a whole sheet of them in dependency order. */
export { isFormula, parseFormula } from '../../../projects/spreadsheet/src/lib/formulas/formula-parser';
export { evaluateFormula } from '../../../projects/spreadsheet/src/lib/formulas/formula-evaluator';
export { evaluateSheet } from '../../../projects/spreadsheet/src/lib/formulas/formula-sheet';
export {
	HUB_FORMULA_FUNCTIONS,
	applySuggestion,
	formulaFragment,
	suggestFormula
} from '../../../projects/spreadsheet/src/lib/formulas/formula-suggest';
export {
	columnIndexOf,
	columnLabel,
	formatCoordinate,
	moveCoordinate,
	parseCoordinate,
	rewriteCoordinates,
	rewriteRowFormulas
} from '../../../projects/spreadsheet/src/lib/formulas/formula-coordinates';
export type {
	HubFormulaCoordinate,
	HubFormulaShapeChange
} from '../../../projects/spreadsheet/src/lib/formulas/formula-coordinates';
export type { HubFormulaNames } from '../../../projects/spreadsheet/src/lib/formulas/formula-names';
export type {
	HubFormulaFragment,
	HubFormulaSuggestion,
	HubFormulaVocabulary
} from '../../../projects/spreadsheet/src/lib/formulas/formula-suggest';
export type {
	HubFormulaCellResult,
	HubFormulaSheet,
	HubFormulaSheetInput
} from '../../../projects/spreadsheet/src/lib/formulas/formula-sheet';
export type * from '../../../projects/spreadsheet/src/lib/formulas/formula.types';

/* Files: a sheet out as CSV or as a workbook, and a file somebody sends back in. */
export {
	csvToRecords,
	csvToTable,
	downloadText,
	sheetToCsv,
	sniffDelimiter
} from '../../../projects/spreadsheet/src/lib/exchange/csv';
export type { HubCsvOptions } from '../../../projects/spreadsheet/src/lib/exchange/csv';
export { XLSX_MEDIA_TYPE, downloadXlsx, sheetToXlsx } from '../../../projects/spreadsheet/src/lib/exchange/xlsx';
export type { HubXlsxOptions } from '../../../projects/spreadsheet/src/lib/exchange/xlsx';
export { xlsxToRecords, xlsxToTable } from '../../../projects/spreadsheet/src/lib/exchange/xlsx-read';
export type { HubXlsxReadOptions } from '../../../projects/spreadsheet/src/lib/exchange/xlsx-read';
export { tableToRecords } from '../../../projects/spreadsheet/src/lib/exchange/table-records';
export type { HubSheetTable } from '../../../projects/spreadsheet/src/lib/exchange/table-records';
export { sheetValues } from '../../../projects/spreadsheet/src/lib/exchange/sheet-values';
export type { HubSheetValuesOptions } from '../../../projects/spreadsheet/src/lib/exchange/sheet-values';

/* What a cell shows for a formula that could not be worked out, to write your own. */
export * from '../../../projects/spreadsheet/src/lib/formulas/formula-errors';

/* Putting cells together and taking them apart, for whoever keeps the list of blocks. */
export {
	applySpanMerge,
	applySpanUnmerge,
	mergeRequestFor,
	spansWithin
} from '../../../projects/spreadsheet/src/lib/models/spreadsheet-spans';
export type { HubSpreadsheetMergeRequest } from '../../../projects/spreadsheet/src/lib/models/spreadsheet-spans';

export type {
	HubSpreadsheetControlConfig,
	HubSpreadsheetControlHandle,
	HubSpreadsheetControlLabelType,
	HubSpreadsheetControlOption
} from '../../../projects/spreadsheet/src/lib/editors/editor-adapter.shapes';

export { locale as enSpreadsheetLocale } from '../../../projects/spreadsheet/src/lib/assets/i18n/en';
export { locale as esSpreadsheetLocale } from '../../../projects/spreadsheet/src/lib/assets/i18n/es';
export { locale as frSpreadsheetLocale } from '../../../projects/spreadsheet/src/lib/assets/i18n/fr';
export { locale as deSpreadsheetLocale } from '../../../projects/spreadsheet/src/lib/assets/i18n/de';
export { locale as ruSpreadsheetLocale } from '../../../projects/spreadsheet/src/lib/assets/i18n/ru';
export { locale as jaSpreadsheetLocale } from '../../../projects/spreadsheet/src/lib/assets/i18n/ja';
export { locale as zhSpreadsheetLocale } from '../../../projects/spreadsheet/src/lib/assets/i18n/zh';
export { locale as arSpreadsheetLocale } from '../../../projects/spreadsheet/src/lib/assets/i18n/ar';

export * from './controls';
export * from './spreadsheet';
export type * from './spreadsheet.types';
