/** scripts/gen-api.mjs 的类型声明（供 tests/unit/docs-api.spec.ts import 时通过 typecheck） */
export interface ApiPropInfo {
	name: string;
	type: string;
	default: string | null;
	required: boolean;
	description: string;
}
export declare function parseChartProProps(): ApiPropInfo[];
