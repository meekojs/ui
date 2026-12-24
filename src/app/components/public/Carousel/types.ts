import type { ElementAttributes } from '@meekojs/meeko'

import type { UIPartProps } from '../../../types/theme'

/** Disposición de las diapositivas de un `UICarousel`: en fila o en columna. */
export type UICarouselOrientation = 'horizontal' | 'vertical'

/** Cuántas diapositivas caben a la vez en un `UICarousel` ancho: una, dos o tres. */
export type UICarouselPerView = 1 | 2 | 3

/**
 * Snippets de `<UICarousel>`: `item` pinta cada elemento de `items` dentro de su diapositiva, `default` es el
 * contenido de un carrusel sin `items`, donde cada hijo directo es una diapositiva, e `indicator` sustituye el punto
 * de cada indicador por contenido propio (una miniatura, un número).
 *
 * @since 1.15.0
 * @example
 * ```html
 * <UICarousel bind:items="photos">
 * 	<snippet name="item" params="photo, index"><img bind:src="photo.src" bind:alt="photo.alt" /></snippet>
 * </UICarousel>
 * ```
 */
export interface CarouselSnippets<Item = unknown> {
	/** Una diapositiva por elemento de `items`; recibe el elemento y su posición. */
	item?: [item: Item, index: number]
	/** Las diapositivas escritas a mano, un elemento por diapositiva. */
	default?: []
	/**
	 * El contenido de cada indicador, en lugar del punto: recibe el elemento de `items` (sin `items`, `undefined`), la
	 * posición de la diapositiva y si es la que se ve. El indicador sigue siendo un botón con su nombre accesible; el
	 * contenido es decorativo, así que una imagen lleva `alt=""`. Sólo se pinta con `indicators`.
	 *
	 * @since 2.2.0
	 */
	indicator?: [item: Item, index: number, active: boolean]
}

/**
 * Carrusel con el desplazamiento y el ajuste nativos del navegador (CSS scroll-snap): sin JavaScript se recorre con el
 * dedo, la rueda y la barra. Para elegir entre vistas de contenido usa `<UITabs>`.
 *
 * Las diapositivas son los `items` con el snippet `item` o, sin `items`, los hijos directos del snippet por defecto.
 * Los botones y los indicadores aparecen al hidratar, y no se pintan si no hay a dónde ir. No se reproduce solo.
 *
 * La diapositiva en la que está va en el modelo `index` (`model:index`, desde 0): al asignarlo se desplaza hasta ella,
 * y al desplazarse se actualiza. Un valor fuera de rango se queda en el extremo, y con varias diapositivas a la vista
 * las últimas comparten parada. Cuántas caben depende del ancho de la pantalla: con `perView` 2 o 3 hay una por debajo
 * de 40rem, y la tercera llega desde 48rem.
 *
 * **Accesibilidad.** Sigue el patrón de carrusel de WAI-ARIA: una región con nombre y diapositivas `role="group"`
 * llamadas «3 de 8». Con el foco en la zona que se desplaza, las flechas pasan de diapositiva (arriba y abajo en
 * vertical), e Inicio y Fin van a los extremos. Los botones se deshabilitan en los extremos, sin perder el foco, salvo
 * con `loop`. El indicador activo lleva `aria-current` y se ve también con colores forzados; con movimiento reducido el
 * salto es inmediato.
 *
 * Se ajusta con `--ui-carousel-gap`, `--ui-carousel-vertical-height` (la altura en vertical), `--ui-scroll-area-thumb`
 * y `--ui-scroll-area-track`.
 *
 * @since 1.15.0 `model:index` y el snippet `indicator`, desde 2.2.0.
 * @example `<UICarousel bind:items="photos" label="Fotos"><snippet name="item" params="photo"><img bind:src="photo" alt="" /></snippet></UICarousel>`
 * @example `<UICarousel bind:perView="3" indicators loop bind:items="products" label="Productos"><snippet name="item" params="product">{product.name}</snippet></UICarousel>`
 */
export type UICarouselProps<Item = unknown> = Omit<ElementAttributes<'div'>, 'class'> &
	UIPartProps<
		'base' | 'viewport' | 'slide' | 'controls' | 'button' | 'indicators' | 'indicator',
		{
			/** Los elementos del carrusel, uno por diapositiva, que pinta el snippet `item`. Sin ellos, los hijos son las diapositivas. */
			items?: readonly Item[]
			/**
			 * Qué hace de clave de cada diapositiva: el nombre de una propiedad del elemento (`"id"`) o una función que la
			 * devuelve. Con una clave, reordenar o quitar elementos mueve las diapositivas con su contenido (un campo escrito,
			 * un vídeo en marcha); sin ella, la clave es la posición y las diapositivas se reciclan por sitio. Un elemento sin
			 * esa propiedad usa su posición. Las claves deben ser únicas.
			 *
			 * @since 1.16.0
			 * @example `<UICarousel bind:items="products" by="id" label="Productos">…</UICarousel>`
			 */
			by?: string | ((item: Item, index: number) => string | number)
			/** Nombre accesible de la región (`aria-label`); por defecto, el mensaje `carousel.label`. */
			label?: string
			/** `aria-labelledby` de la región, si un título visible ya la nombra; sustituye a `label`. */
			labelledBy?: string
			/** Disposición: `horizontal` (por defecto) o `vertical`, con los botones al lado. */
			orientation?: UICarouselOrientation
			/** Los botones llevan de un extremo al otro: al final, el de siguiente vuelve a la primera diapositiva. Sin duplicar nodos. */
			loop?: boolean
			/** Dibuja un indicador por cada posición del carrusel, que lleva a ella; el activo lleva `aria-current`. */
			indicators?: boolean
			/** `false` quita los botones anterior y siguiente; `true` por defecto. */
			buttons?: boolean
			/** Clases adicionales del elemento raíz; equivale a `ui.base`. */
			class?: string
		}
	> & {
		/**
		 * Cuántas diapositivas caben a la vez: `1` (por defecto), `2` o `3`. Con `2` y `3`, una pantalla estrecha
		 * muestra una, y una media, dos.
		 *
		 * @since 2.2.0 también acepta la cadena (`perView="3"`).
		 */
		perView?: UICarouselPerView | `${UICarouselPerView}`
	}
