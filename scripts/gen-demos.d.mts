/** gen-demos.mjs 的类型声明（tests/unit/docs-demos.spec.ts import 用） */
export interface ParsedDemo {
	name: string;
	file: string;
	group: string;
	description: string;
	page: string | null;
	pageTitle: string | null;
	section: string | null;
	anchor: string | null;
}

export function parseDemos(): ParsedDemo[];

/** 生成示例总览页 markdown（docs/guide/examples.md 的内容） */
export function buildExamplesMd(demos: ParsedDemo[]): string;
