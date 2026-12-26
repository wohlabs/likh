import assert from 'node:assert/strict';
import { test } from 'node:test';
import { waitlistSchema } from '../src/schemas/waitlist';

const parse = (body: unknown) => waitlistSchema.safeParse(body);

test('tidies what was sent and drops unknown fields', () =>
{
	const form = parse({ email: '  Ria@Example.COM ', name: ' ria ', wants: '   ', reads: 'daily', admin: true });
	assert.deepEqual(form.data, { email: 'ria@example.com', name: 'ria', wants: undefined, reads: 'daily' });
});

test('refuses a missing, broken or non-text email', () =>
{
	for (const email of [undefined, '', 'nope', 'a@b', 'a b@c.com', { $gt: '' }]) assert.equal(parse({ email }).success, false);
});

test('refuses text that is too long instead of cutting it', () =>
{
	assert.equal(parse({ email: `${'a'.repeat(250)}@example.com` }).success, false);
	assert.equal(parse({ email: 'a@example.com', name: 'a'.repeat(81) }).success, false);
});

test('refuses answers that are not on the list', () =>
{
	assert.equal(parse({ email: 'a@example.com', reads: 'hourly' }).success, false);
	assert.equal(parse({ email: 'a@example.com', tracker: 'mal' }).success, false);
});
