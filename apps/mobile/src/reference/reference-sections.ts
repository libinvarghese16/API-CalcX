export type ReferenceCategoryId = 'Tank' | 'Piping' | 'Pressure Vessels';
export type ReferenceView = 'parts' | 'code';
/** Top-level Reference tabs: one per equipment type, plus the shared code tables. */
export type ReferenceTabId = ReferenceCategoryId | 'Code tables';
export type CodeTablesCode = 'ALL' | 'B31.3' | 'B31.1' | 'VIII-1' | 'VIII-3' | 'B16.5' | 'II-D' | 'API 574';
export type CodeDatabaseApp = '653' | '570' | '510';
export type Theme = 'light' | 'dark';

export type ReferenceCategory = {
 id: ReferenceCategoryId;
 app: CodeDatabaseApp;
 partsLabel: string;
 codeLabel: string;
 /** False until the parts and damage-mechanism content for this equipment type is supplied. */
 partsReady: boolean;
};

export const referenceCategories: readonly ReferenceCategory[] = [
 {id: 'Tank', app: '653', partsLabel: 'Tank parts and damage', codeLabel: 'API 653 clauses and annexes', partsReady: true},
 {id: 'Piping', app: '570', partsLabel: 'Piping parts and damage', codeLabel: 'API 570 clauses and annexes', partsReady: false},
 {id: 'Pressure Vessels', app: '510', partsLabel: 'Vessel parts and damage', codeLabel: 'API 510 clauses and annexes', partsReady: false},
];

export const referenceViews: readonly {id: ReferenceView; label: (c: ReferenceCategory) => string}[] = [
 {id: 'parts', label: c => c.partsLabel},
 {id: 'code', label: c => c.codeLabel},
];

/** Code tables is common to all equipment types, so it sits next to Pressure Vessels. */
export const referenceTabs: readonly ReferenceTabId[] = [...referenceCategories.map(c => c.id), 'Code tables'];

export const CODE_DATABASE_PATH = '/reference/codedb/index.html';
export const CODE_TABLES_PATH = '/reference/codetables/index.html';

export function codeDatabaseUrl(app: CodeDatabaseApp, theme: Theme): string {
 return `${CODE_DATABASE_PATH}?${new URLSearchParams({app, theme})}`;
}

export function codeTablesUrl(code: CodeTablesCode, theme: Theme): string {
 const params = new URLSearchParams({theme});
 if (code !== 'ALL') params.set('code', code);
 return `${CODE_TABLES_PATH}?${params}`;
}

export function categoryById(id: ReferenceCategoryId): ReferenceCategory {
 const found = referenceCategories.find(c => c.id === id);
 if (!found) throw new Error(`Unknown reference category: ${id}`);
 return found;
}

/** How far a module frame extends past the page content on each side (its negative margin). */
export function frameBleed(marginLeft: string): number {
 const value = -parseFloat(marginLeft);
 return Number.isFinite(value) && value > 0 ? value : 0;
}
