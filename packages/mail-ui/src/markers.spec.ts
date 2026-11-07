import { describe, expect, test } from 'bun:test';
import { restoreMarkers } from './markers';

describe('restoreMarkers', () => {
	test('writes a wrapped marker back on one line', () => {
		expect(
			restoreMarkers(
				'<!--nx:end\nlogoUrl--><!--nx:unless\n  logoUrl-->x<!--nx:if logoUrl\n-->',
			),
		).toBe(
			'<!--nx:end logoUrl--><!--nx:unless logoUrl-->x<!--nx:if logoUrl-->',
		);
	});

	test('leaves other comments alone', () => {
		const html = '<!--[if mso]>\n<![endif]--><!--keep\nme--><!--nx:end-->';
		expect(restoreMarkers(html)).toBe(html);
	});
});
