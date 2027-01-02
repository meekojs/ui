import assert from 'node:assert/strict'
import { test } from 'node:test'

import { anchorOf, closestLink, exactly, linksOf, markOfAddress } from '../src/app/utils/links.ts'

const current = (addresses: string[], path: string) =>
	closestLink(
		addresses.map((href) => ({ href, label: href })),
		(link) => markOfAddress(link.href!, path),
	)?.href

test('the current link is that of the page, or the closest one that it is under', () => {
	const links = ['/account', '/account/security', '/account/orders?state=open']
	const cases: [path: string, current: string | undefined][] = [
		['/account', '/account'],
		['/account/', '/account'],
		['/account/security', '/account/security'],
		['/account/security/devices', '/account/security'],
		['/account/orders/1042', '/account/orders?state=open'],
		['/account/other', '/account'],
		['/accounts', undefined],
	]

	for (const [path, expected] of cases) assert.equal(current(links, path), expected, path)
	assert.equal(current(['/', '/blog'], '/blog/first'), '/blog')
})

test('a link with exact is the current one in its page, and not in those that are under it', () => {
	const links = [
		{ exact: true, href: '/panel', label: 'Home' },
		{ href: '/panel/sales', label: 'Sales' },
	]
	const cases: [path: string, current: string | undefined][] = [
		['/panel', '/panel'],
		['/panel/account', undefined],
		['/panel/sales/1042', '/panel/sales'],
	]

	for (const [path, expected] of cases) assert.equal(closestLink(links, (link) => exactly(link, markOfAddress(link.href!, path)))?.href, expected, path)
})

test('a link is also the current one in its routes of match, which win over one that is only further from the page', () => {
	const links = [
		{ href: '/clients', label: 'Clients', match: ['/orders/[id]', '/reports'] },
		{ href: '/orders', label: 'Orders' },
		{ href: '/reports/archive', label: 'Archive' },
		{ exact: true, href: '/help', label: 'Help', match: '/faq' },
	]
	const cases: [path: string, route: string, current: string | undefined][] = [
		['/orders', '/orders', '/orders'],
		['/orders/1042', '/orders/[id]', '/clients'],
		['/orders/1042/lines', '/orders/[id]/lines', '/clients'],
		['/clients/7', '/clients/[id]', '/clients'],
		['/reports/2026', '/reports/[year]', '/clients'],
		['/reports/archive/2026', '/reports/archive/[year]', '/reports/archive'],
		['/faq', '/faq', '/help'],
		['/faq/returns', '/faq/[question]', undefined],
		['/other', '/other', undefined],
	]

	for (const [path, route, expected] of cases) assert.equal(closestLink(links, (link) => exactly(link, markOfAddress(link.href!, path)), route)?.href, expected, path)
})

test('the link to the home page is marked in it and in its routes of match, and not in the other pages', () => {
	const links = [
		{ href: '/panel', label: 'Home', match: '/search' },
		{ href: '/panel/sales', label: 'Sales' },
	]
	const cases: [path: string, current: string | undefined][] = [
		['/panel', '/panel'],
		['/panel/account', undefined],
		['/panel/sales/1042', '/panel/sales'],
		['/search', '/panel'],
	]

	for (const [path, expected] of cases) assert.equal(closestLink(links, (link) => exactly(link, markOfAddress(link.href!, path), '/panel'), path)?.href, expected, path)
})

test('the links of a submenu count as those of its menu, in their order', () => {
	const [home, orders, clients, account] = ['/', '/orders', '/clients', '/account'].map((href) => ({ href, label: href }))
	assert.deepEqual(linksOf([home!, { children: [orders!, clients!], label: 'Sales' }, account!]), [home, orders, clients, account])
})

test('with a filter in the address, the current link is the one that has it, in any order', () => {
	const links = ['/orders', '/orders?state=new', '/orders?state=new&sort=date']
	const cases: [path: string, current: string][] = [
		['/orders', '/orders'],
		['/orders?page=2', '/orders'],
		['/orders?state=new', '/orders?state=new'],
		['/orders?sort=date&state=new', '/orders?state=new&sort=date'],
	]

	for (const [path, expected] of cases) {
		assert.equal(current(links, path), expected, path)
		assert.equal(current(links.toReversed(), path), expected, `${path}, the other way round`)
	}
})

test('an address says if it is the page, one over it, or another', () => {
	const cases: [address: string, path: string, mark: string | undefined][] = [
		['/blog', '/blog/?page=2#comments', 'page'],
		['/clients?client=ana', '/clients?client=ana&tab=orders', 'page'],
		['/clients?client=ana', '/clients?client=luis', undefined],
		['/clients?client=ana', '/clients', undefined],
		['/', '/', 'page'],
		['/blog', '/blog/first', 'true'],
		['/', '/blog', undefined],
		['#comments', '/blog', undefined],
		['/#prices', '/', undefined],
		['/#prices', '/#prices', undefined],
		['/#', '/', 'page'],
		['https://example.com/blog', '/blog', undefined],
	]

	for (const [address, path, mark] of cases) assert.equal(markOfAddress(address, path), mark, `${address} in ${path}`)
})

test('the anchor of an address is read, and one that is badly written stays as it is', () => {
	const cases: [address: string, anchor: string][] = [
		['/blog#a%C3%B1o', 'año'],
		['/blog#100%', '100%'],
		['/blog', ''],
	]

	for (const [address, anchor] of cases) assert.equal(anchorOf(address), anchor, address)
})
