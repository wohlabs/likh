import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chunk } from '../src/Utility';

test('splits into groups of at most the size, keeping every item in order', () =>
{
	const ids = Array.from({ length: 2001 }, (_, i) => i);
	const groups = chunk(ids, 50);
	assert.equal(groups.length, 41);
	assert.ok(groups.every((group) => group.length <= 50));
	assert.deepEqual(groups.flat(), ids);
});

test('an empty list gives no groups', () => assert.deepEqual(chunk([], 50), []));
