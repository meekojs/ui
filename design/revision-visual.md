# Revisión visual de los componentes

Hallazgos sobre la versión publicada (2.8.0), con los 121 componentes a 375 y 780 px, en claro y en oscuro, y los superpuestos abiertos. Las hojas de contactos se rehacen con `scripts/migration/contact-sheet.mjs`.

Se aplican **después** de migrar cada componente, en commits aparte: mientras se migra, el comparador tiene que dar cero diferencias.

## Fallos

| Componente                                   | Qué pasa                                                                                                                                    | Arreglo                                                           |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| `UIProse`                                    | Las listas salen sin viñetas ni números: la hoja base pone `list-style: none` y `prose.css` no lo repone (medido: `list-style-type: none`). | `disc` en `ul`, `decimal` en `ol`, y su variante en las anidadas. |
| `UIPostMeta`, `UIBlogArticle`, `UIBlogPosts` | A 375 px el separador `·` queda colgado al final de la línea cuando el siguiente dato salta.                                                | El separador va delante de su dato y se recorta al empezar línea. |

## Por comprobar y mejorar

| Componente                        | Qué se ve                                                                                                                             | Propuesta                                                      |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| `UIAccountSwitcher`               | En oscuro, el recuadro de la inicial tiene el color del menú y desaparece.                                                            | Un paso más de superficie dentro de un panel.                  |
| `UIConversations`, `UILayoutChat` | En la fila elegida, el círculo del avatar tiene el color de la fila y desaparece.                                                     | Superficie distinta para el avatar de la fila actual.          |
| `UIProgress` y sus usos           | El relleno acaba redondo en `UIProgress` y `UIBarList`, y recto en `UIAttachment` y `UIQuestionnaire`.                                | Un único acabado.                                              |
| `UIPopover`                       | El panel sale pegado al botón; `UIMenu` y `UIAccountSwitcher` dejan 4 px.                                                             | La misma separación en todos.                                  |
| `UIQuestionnaire`                 | Las opciones en fila dejan 8 px entre una y otra, los mismos que entre el círculo y su texto: no se ve a cuál pertenece cada círculo. | Más separación entre opciones que dentro de cada una.          |
| `UIMenu`, `UIContextMenu`         | El atajo es texto en uno y teclas en el otro.                                                                                         | Mirar si es de la demo; si no, unificar.                       |
| `UITableOfContents`               | La línea lateral se corta entre un enlace y el siguiente.                                                                             | Una línea continua.                                            |
| `UILocaleSuggestion`              | En móvil desaparece la frase y sólo quedan los dos botones.                                                                           | Confirmar si es a propósito y si conserva su nombre accesible. |
| `UICommandPalette`                | La línea bajo la búsqueda es mucho más oscura que las demás del panel.                                                                | El borde del panel.                                            |
| `UIDateRange`                     | La leyenda del grupo pesa igual que las etiquetas de sus campos.                                                                      | Distinguir la leyenda, como `UIFieldGroup`.                    |

## Falta mirar

- 1280 px o más, de derecha a izquierda y colores forzados.
- `UIHoverCard`, `UITooltip`, `UISelect`, `UICombobox`, `UIDatePicker` y `UINavigationMenu` abiertos.
- Superpuestos anidados: un menú o un selector dentro de un modal, un modal sobre otro y avisos sobre un modal.
- Textos largos, sin espacios, y listas vacías.
- Firefox y WebKit.
