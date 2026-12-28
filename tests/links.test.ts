import assert from 'node:assert/strict'
import { test } from 'node:test'

import { currentAddress, isSamePage } from '../src/app/utils/links.ts'

test('the current tab is that of the page, or the closest one that it is under', () => {
	const tabs = ['/account', '/account/security', '/account/orders?state=open']
	const cases: [path: string, current: string | undefined][] = [
		['/account', '/account'],
		['/account/', '/account'],
		['/account/security', '/account/security'],
		['/account/security/devices', '/account/security'],
		['/account/orders/1042', '/account/orders?state=open'],
		['/account/other', '/account'],
		['/accounts', undefined],
	]

	for (const [path, current] of cases) assert.equal(currentAddress(tabs, path), current, path)
	assert.equal(currentAddress(['/', '/blog'], '/blog/first'), '/blog')
})

test('a page is the same with or without its last slash and its search', () => {
	assert.deepEqual([isSamePage('/blog?page=2', '/blog/'), isSamePage('/', '/'), isSamePage('/blog', '/blog/first')], [true, true, false])
})
