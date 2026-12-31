import express from 'express';
import jwt from 'jsonwebtoken';
import assert from 'node:assert/strict';
import { AddressInfo } from 'node:net';
import { after, mock, test } from 'node:test';
import { JWT_SECRET } from '../src/middleware/Authentication';
import { User } from '../src/models/user.model';
import { UserMediaEntry } from '../src/models/user_media_status.model';
import routes from '../src/routes/media_entry';

// No database: nobody has linked AniList, and no manga has an entry yet.
mock.method(User, 'findById', async () => ({}));
mock.method(UserMediaEntry, 'findOne', async () => null);
const save = mock.method(UserMediaEntry.prototype, 'save', async function (this: { validate: () => Promise<void> }) { await this.validate(); });

const server = express().use('/media-entry', routes).listen(0);
after(() => server.close());

const token = jwt.sign({ id: '507f1f77bcf86cd799439011' }, JWT_SECRET);
const post = (body: object) => fetch(`http://127.0.0.1:${(server.address() as AddressInfo).port}/media-entry?mangaId=1`, {
	method: 'POST',
	headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
	body: JSON.stringify(body),
});

test('a manga that is new to your library keeps the status you picked', async () =>
{
	for (const status of ['CURRENT', 'COMPLETED', 'DROPPED'])
	{
		const entry = await (await post({ status, score: 8 })).json();
		assert.equal(entry.status, status);
		assert.equal(entry.score, 8);
	}
	assert.equal(save.mock.callCount(), 3);
});

test('without a status it goes on the planning list', async () =>
{
	assert.equal((await (await post({ score: 7 })).json()).status, 'PLANNING');
});

test('an unknown status is refused, not reported as saved', async () =>
{
	assert.equal((await post({ status: 'NOPE' })).status, 500);
});
