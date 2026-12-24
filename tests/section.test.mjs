import assert from 'node:assert/strict'
import test from 'node:test'

import { attribute, classes, renderGroup, tags } from './helpers/group-render.mjs'
import { sheetRules, styleOf, underApp } from './helpers/ui-sheets.mjs'

/** Renders <UISection> with `attributes`, in SSR, and returns its root and its container box. */
async function render(context, attributes = '', defaults) {
	const html = await renderGroup(context, ['Section'], `<UISection ${attributes}><p>Body</p></UISection>`, { defaults })
	const [root, container] = tags(html, /^<(section|div|article|aside|header|footer)\b/)
	return { html, root, container }
}

test('UISection: a <section> by default and the tag of `as`, with the other attributes on the root', async (context) => {
	for (const [attributes, element] of [
		['', 'section'],
		['as="div"', 'div'],
		['as="article"', 'article'],
		['as="aside"', 'aside'],
		['as="header"', 'header'],
		['as="footer"', 'footer'],
	]) {
		const { html, root, container } = await render(context, `${attributes} id="plans" aria-labelledby="plans-title" data-theme="dark"`)
		assert.ok(root.startsWith(`<${element} `), `${attributes}: ${root}`)
		assert.ok(html.includes(`</div></${element}>`), attributes)
		assert.equal(attribute(root, 'id'), 'plans')
		assert.equal(attribute(root, 'aria-labelledby'), 'plans-title')
		assert.equal(attribute(root, 'data-theme'), 'dark')
		assert.equal(attribute(container, 'id'), undefined, 'the attributes are not on the container')
		assert.ok(html.includes('<p>Body</p>'))
	}
})

test('UISection: padding sets the vertical space for both edges, md by default', async (context) => {
	for (const [attributes, step] of [
		['', 'md'],
		['padding="sm"', 'sm'],
		['padding="lg"', 'lg'],
		['padding="xl"', 'xl'],
	]) {
		const { root } = await render(context, attributes)
		assert.ok(classes(root).includes(`ui-section--padding-${step}`), attributes)
		const rules = await sheetRules('components/public/Section/style.css')
		assert.ok(underApp(rules))
		const values = rules.filter(({ selector }) => selector === `.ui-section--padding-${step}`).map(({ media, declarations }) => [media, declarations['--ui-section-padding']])
		assert.deepEqual(values, [
			[undefined, `var(--ui-section-padding-${step}-phone)`],
			['(min-width: 48rem)', `var(--ui-section-padding-${step}-tablet)`],
			['(min-width: 75rem)', `var(--ui-section-padding-${step}-desktop)`],
		])
		const band = styleOf(rules, '.ui-section')
		assert.deepEqual([band['padding-block'], band.width], ['var(--ui-section-padding)', '100%'], 'the band is as wide as its parent')
	}
	const { root } = await render(context, 'padding="none"')
	assert.ok(classes(root).includes('ui-section--padding-none'))
	const rules = await sheetRules('components/public/Section/style.css')
	assert.equal(rules.filter(({ selector }) => selector === '.ui-section--padding-none').length, 1, 'no step grows with the screen')
})

test('UISection: width and gutter reach the container with the classes of <UIContainer>', async (context) => {
	const defaults = (await render(context)).container
	assert.deepEqual(classes(defaults), ['ui-container', 'ui-container--width-xl', 'ui-container--gutter-md', 'ui-section__container'])
	for (const [attributes, size, gutter] of [
		['width="2xl"', '2xl', 'md'],
		['width="sm" gutter="lg"', 'sm', 'lg'],
		['gutter="none"', 'xl', 'none'],
	]) {
		const { root, container } = await render(context, attributes)
		assert.ok(classes(container).includes(`ui-container--width-${size}`) && classes(container).includes(`ui-container--gutter-${gutter}`), attributes)
		assert.ok(!classes(root).some((value) => value.startsWith('ui-container')), 'the band has no width or side margin')
	}
})

test('UISection: variant paints the band, and surface takes over with its own source', async (context) => {
	for (const [attributes, present, absent] of [
		['', [], ['ui-surface-neutral', 'ui-tone-primary', 'ui-surface-solid', 'ui-surface']],
		['variant="muted"', ['ui-surface-neutral'], ['ui-surface-solid', 'ui-surface']],
		['variant="accent"', ['ui-tone-primary', 'ui-surface-solid'], ['ui-surface-neutral', 'ui-surface']],
		['variant="inverse"', ['ui-surface', 'ui-section--variant-inverse'], ['ui-surface-neutral', 'ui-surface-solid']],
		['variant="muted" surface="#0f172a"', ['ui-surface'], ['ui-surface-solid']],
		['variant="accent" surface="oklch(0.4 0.1 250)"', ['ui-surface'], ['ui-surface-solid', 'ui-tone-primary']],
	]) {
		const { root } = await render(context, attributes)
		for (const value of present) assert.ok(classes(root).includes(value), `${attributes}: ${value}`)
		for (const value of absent) assert.ok(!classes(root).includes(value), `${attributes}: no ${value}`)
	}
	const rules = await sheetRules('components/public/Section/style.css')
	assert.equal(styleOf(rules, '.ui-section--variant-inverse')['--ui-surface-source'], 'var(--ui-color-text)')
	assert.equal(styleOf(rules, '.ui-section.ui-surface')['background-color'], 'var(--ui-surface)')
	assert.equal(attribute((await render(context, 'surface="#0f172a"')).root, 'style'), '--ui-surface-source: #0f172a')
	assert.equal(attribute((await render(context, 'variant="muted"')).root, 'style'), undefined)
})

test('UISection: headingId names the band with aria-labelledby, and an explicit aria-labelledby wins', async (context) => {
	assert.equal(attribute((await render(context, 'headingId="plans-title"')).root, 'aria-labelledby'), 'plans-title')
	assert.equal(attribute((await render(context, 'headingId="plans-title" aria-labelledby="other"')).root, 'aria-labelledby'), 'other')
	assert.equal(attribute((await render(context)).root, 'aria-labelledby'), undefined)
})

test('UISection: divided draws the top border', async (context) => {
	assert.ok(!classes((await render(context)).root).includes('ui-section--divided'))
	assert.ok(classes((await render(context, 'divided')).root).includes('ui-section--divided'))
	const rules = await sheetRules('components/public/Section/style.css')
	assert.equal(styleOf(rules, '.ui-section--divided')['border-top'], 'var(--ui-border-width) solid var(--ui-border)')
})

test('UISection: offsetHeader adds the height of the header to the top space, also without padding', async (context) => {
	for (const attributes of ['offsetHeader', 'offsetHeader padding="none"']) assert.ok(classes((await render(context, attributes)).root).includes('ui-section--offset-header-true'), attributes)
	const rules = await sheetRules('components/public/Section/style.css')
	assert.equal(styleOf(rules, '.ui-section--offset-header-true')['padding-block-start'], 'calc(var(--ui-section-padding) + var(--ui-header-height))')
})

test('UISection: without offsetHeader the first band makes room for an overlay header by itself, and false never does', async (context) => {
	assert.ok(classes((await render(context)).root).includes('ui-section--offset-header-auto'))
	assert.ok(classes((await render(context, 'bind:offsetHeader="false"')).root).includes('ui-section--offset-header-false'))
	const rules = await sheetRules('components/public/Section/style.css')
	assert.equal(styleOf(rules, '.ui-section--offset-header-auto:first-child')['padding-block-start'], 'calc(var(--ui-section-padding) + var(--ui-header-offset, calc(var(--ui-space-1) * 0)))')
	assert.equal(styleOf(rules, '.ui-section__container')['--ui-header-offset'], 'calc(var(--ui-space-1) * 0)', 'a band inside it does not repeat the offset')
	assert.ok(!rules.some(({ selector }) => selector.includes('offset-header-false')))
})

test('UISection: class, ui and ui.defaults reach their slots, the instance last', async (context) => {
	const defaults = { section: { class: 'site-band', ui: { container: 'site-inner' } } }
	const { root, container } = await render(context, 'class="mine" bind:ui="{ container: \'my-inner\' }"', defaults)
	const band = classes(root)
	assert.ok(band.includes('site-band') && band.includes('mine') && band.indexOf('site-band') < band.indexOf('mine'))
	assert.ok(classes(container).includes('site-inner') && classes(container).includes('my-inner'))
	assert.ok(classes(container).includes('ui-section__container'))
})
