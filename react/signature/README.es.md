# react-hub-ui-signature

**Español** | [English](./README.md)

Campo de firma para formularios de React respaldado por SVG. Registra ratón, táctil y lápiz mediante Pointer Events (o flechas y Espacio, para firmar sin puntero), da su valor como un SVG escalable y puede exportar el lienzo a PNG.

Forma parte de [Hub UI](https://hubui.dev/es/?framework=react). Documentación y ejemplos en vivo: [hubui.dev/es/signature/overview/](https://hubui.dev/es/signature/overview/?framework=react). Incidencias, roadmap y guía para contribuir: [github.com/hub-env/hub-ui](https://github.com/hub-env/hub-ui).

## Instalación

```bash
npm install react-hub-ui-signature react-hub-ui-forms react-hub-ui-utils
```

Después carga las dos hojas de estilos una sola vez, en la entrada de la aplicación. La raíz del campo
es `class="hub-field hub-signature"`, y todo lo que rodea al lienzo (la fila de la etiqueta, el texto
de ayuda, los mensajes de validación y la interrogación que los abre) lo viste
`react-hub-ui-forms`, no la hoja de la firma. Sin la primera línea el lienzo se ve bien y lo demás
no: la ayuda y los errores salen sin estilo, y la interrogación es un botón vacío.

```tsx
import 'react-hub-ui-forms/styles.css';
import 'react-hub-ui-signature/styles.css';
```

Si usas `formTextType="tooltip"`, carga también los estilos del bocadillo, que se añade al `<body>`:

```scss
@use 'react-hub-ui-utils/styles/tooltip';
```

`react-hub-ui-signature/styles` no sustituye a ninguna: ese punto de entrada reexporta el mixin de
tematización que se describe más abajo.

## Uso

```tsx
import { useState } from 'react';
import { HubSignature } from 'react-hub-ui-signature';

export function ContractForm() {
	const [signature, setSignature] = useState('');
	return <HubSignature name="signature" label="Firma" value={signature} onValueChange={setSignature} />;
}
```

El valor es un string SVG. Sin `value`, el campo guarda el suyo y empieza en `defaultValue`; con
`name` viaja con su `<form>` y vuelve al principio al hacer reset. Desde una `ref` se llama a
`toDataUrl('image/png')` para obtener un bitmap, o a `clear()`, `undo()` y `redo()`.

## Props

| Prop                        | Tipo                                            | Por defecto      | Qué hace                                                                                                                   |
| --------------------------- | ----------------------------------------------- | ---------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `value`                     | `string`                                        | —                | La firma en SVG. Un valor nuevo se dibuja; sin él, el campo guarda el suyo.                                                |
| `defaultValue`              | `string`                                        | `''`             | Firma con la que empieza, y a la que vuelve un reset.                                                                      |
| `name`                      | `string`                                        | —                | Nombre del campo en su `<form>`.                                                                                           |
| `label`                     | `string`                                        | —                | Etiqueta visible, y nombre accesible de la superficie. Ver [Cómo se nombra el campo](#cómo-se-nombra-el-campo).            |
| `labelType`                 | `HubLabelType`                                  | `'stacked'`      | `'horizontal'` pone la etiqueta en una primera columna junto a la superficie. `'floating'` cae a apilada.                  |
| `formText`                  | `ReactNode`                                     | —                | Texto de ayuda.                                                                                                            |
| `formTextType`              | `'bottom' \| 'tooltip'`                         | `'bottom'`       | Dónde va la ayuda: bajo la superficie, o tras una `?` al final de la fila de la etiqueta. En el bocadillo solo cabe texto. |
| `height`                    | `number`                                        | `160`            | Altura lógica de la superficie en píxeles CSS. El bitmap y el `viewBox` del valor la siguen.                               |
| `strokeColor`               | `string`                                        | `'currentColor'` | Tinta que se guarda en los trazos nuevos, resuelta a un color concreto antes de capturarlos.                               |
| `strokeWidth`               | `number`                                        | `2`              | Grosor base que se guarda en los trazos nuevos.                                                                            |
| `readonly`                  | `boolean`                                       | `false`          | Mantiene la firma legible y enfocable, y rechaza trazos nuevos.                                                            |
| `controls`                  | `boolean`                                       | `true`           | Muestra la fila integrada de borrar / deshacer / rehacer.                                                                  |
| `ariaLabel`                 | `string`                                        | `''`             | Nombre accesible de una superficie **sin** `label` visible; se ignora si la hay.                                           |
| `labels`                    | `Partial<HubSignatureLabels>`                   | `{}`             | Sobrescritura por campo de los textos traducidos.                                                                          |
| `classlist`                 | `string`                                        | —                | Clases extra en el elemento raíz, `<hub-signature>`, no en el lienzo.                                                      |
| `required`                  | `boolean \| null`                               | `false`          | Muestra el asterisco. Sin `errors` ni `invalid`, el campo da el error `required` mientras está vacío.                      |
| `disabled`                  | `boolean`                                       | `false`          | Rechaza trazos y desactiva los botones.                                                                                    |
| `errors`                    | `HubFieldErrors \| null`                        | —                | Errores del campo por clave.                                                                                               |
| `invalid`                   | `boolean`                                       | —                | Si el valor está mal. Por defecto, cuando hay `errors`.                                                                    |
| `touched`                   | `boolean`                                       | —                | Si el campo se ha usado. Los errores esperan a que lo esté. `defaultTouched` fija el inicio.                               |
| `showValid`                 | `boolean`                                       | `false`          | Estado de éxito opcional; por defecto toma el `showValid` de `HubFormsProvider`.                                           |
| `validFeedback`             | `string \| null`                                | —                | Mensaje de éxito, visible solo con `showValid` activo y el campo tocado y válido.                                          |
| `invalidFeedbackTemplateFn` | `((key: string, value: any) => string) \| null` | —                | Sobrescritura por campo del constructor de mensajes de error.                                                              |
| `renderErrors`              | `HubErrorRenderers`                             | —                | Pinta algunos errores a tu manera, por clave.                                                                              |

El resto de props (`className`, `style`, `id`, `data-*`, eventos) va al elemento raíz. El `id` del
lienzo lo pone el campo.

## Preguntar qué contiene el campo

La `ref` responde sin analizar el SVG.

```tsx
import { useRef } from 'react';
import { HubSignature, type HubSignatureHandle } from 'react-hub-ui-signature';

export function CopiaFirma() {
	const signature = useRef<HubSignatureHandle>(null);
	const other = useRef<HubSignatureHandle>(null);

	const copy = () => {
		// Validar sin analizar el valor serializado.
		if (signature.current!.isEmpty()) return;

		// La geometría en sí, que el SVG no transporta entera.
		const strokes = signature.current!.toStrokes(); // HubSignatureStroke[]
		other.current!.fromStrokes(strokes); // repinta; no llama a onValueChange
	};

	return (
		<>
			<HubSignature ref={signature} />
			<HubSignature ref={other} />
			<button type="button" onClick={copy}>
				Copiar
			</button>
		</>
	);
}
```

La `ref` tiene además `toSvg()`, `toDataUrl(type?)`, `clear()`, `undo()`, `redo()`, `resizeCanvas()`,
`startStroke()`, `moveStroke()`, `finishStroke()`, `cancelStroke()`, `show()`, `hide()`, `toggle()` y
`element`. Lo que dibuja `fromStrokes()` no forma parte de `value` hasta que la persona cambia la
firma.

## Reaccionar mientras se dibuja

| Callback          | Argumento               | Se llama                                                 |
| ----------------- | ----------------------- | -------------------------------------------------------- |
| `onValueChange`   | `string`                | Tras un cambio del usuario, con el SVG                   |
| `onDrawStart`     | `HubSignatureDrawEvent` | Al empezar un trazo                                      |
| `onDrawEnd`       | `HubSignatureDrawEvent` | Al terminar y consolidar un trazo                        |
| `onTouchedChange` | `boolean`               | Cuando el campo pasa a tocado, o un reset lo deshace     |
| `onBlur`          | `FocusEvent`            | Cuando el foco sale del campo o pasa de una parte a otra |

`onDrawStart` y `onDrawEnd` permiten reaccionar a la actividad de dibujo (pausar un autoguardado,
armar un botón de envío) sin sondear el valor. Solo se llaman con el dibujo de la persona, así que un
valor puesto por código nunca parece uno, y un trazo cancelado en vez de terminado no llama a
`onDrawEnd`.

`HubSignatureDrawEvent` es el `PointerEvent | KeyboardEvent` del DOM, porque un trazo puede
escribirse de las dos formas. Usa `instanceof` para estrechar el tipo cuando importe el dispositivo.

## Firmar con el teclado

El campo se puede usar sin puntero. Con la superficie enfocada:

| Teclas          | Efecto                                                                    |
| --------------- | ------------------------------------------------------------------------- |
| Flechas         | Mueven el lápiz; con Shift, a paso más largo                              |
| Espacio o Enter | Bajan el lápiz, y al pulsarlas de nuevo lo levantan y consolidan el trazo |
| Escape          | Descarta el trazo en curso                                                |

El trazo resultante es uno normal: mismo `HubSignatureStroke`, mismo SVG, mismo valor, mismos
`onDrawStart` / `onDrawEnd`. Respeta `readonly` y `disabled` igual que la ruta de puntero, y las
instrucciones se anuncian a los lectores de pantalla mediante `aria-describedby`. Tradúcelas bajo
`HUBUI.SIGNATURE.KEYBOARD_HINT`.

El lienzo lleva `role="application"` para que los lectores de pantalla le entreguen las flechas en
lugar de usarlas para navegar por el documento. Una firma hecha con el teclado es una polilínea, no
escritura manual; decide si eso sirve para aquello de lo que la firma es prueba.

## Cómo se nombra el campo

`label` es el nombre accesible. La superficie de dibujo se enlaza a él con `aria-labelledby`, así que
el texto que lee una persona vidente y el que anuncia un lector de pantalla son el mismo nodo.
Traducir `label` traduce el anuncio. Al hacer clic en la etiqueta se enfoca la superficie.

```tsx
<HubSignature label={t('consent.signature')} />
```

`ariaLabel` nombra una superficie **sin** etiqueta visible, como un recuadro dentro de una
maquetación que lo etiqueta de otro modo. En un campo que tiene `label` no se consulta. Vacío, se
resuelve como los textos de los botones: `labels` o `HubSignatureProvider`, luego
`HUBUI.SIGNATURE.ARIA_LABEL`, y por último `Signature`, en inglés.

```tsx
<HubSignature controls={false} ariaLabel={t('consent.signature')} />
```

No se usa `<label for>`: `for` solo asocia con elementos etiquetables, y un `<canvas>` no lo es.

## Acciones traducibles

El componente funciona con cualquier biblioteca de traducción. Conecta la tuya una vez con el
adaptador compartido de Hub UI, que da el mismo diccionario a todos los paquetes de Hub UI. La fuente
es cualquier objeto con `subscribe` que envíe el diccionario cada vez que cambie el idioma.

```tsx
import { HubTranslationAdapterProvider } from 'react-hub-ui-utils';

<HubTranslationAdapterProvider source={{ dictionary: hubuiDictionary$, namespace: 'HUBUI' }}>
	<App />
</HubTranslationAdapterProvider>;
```

Añade `HUBUI.SIGNATURE.ACTION.CLEAR`, `HUBUI.SIGNATURE.ACTION.UNDO` y `HUBUI.SIGNATURE.ACTION.REDO` a
los archivos de idioma de la aplicación. La raíz `HUBUI` evita colisiones con tus claves. Todos los
campos de firma siguen un cambio de idioma, y `overrides` lleva una sola acción a otro stream.

`HubSignatureProvider` fija textos para los campos que tiene dentro, y `labels`, para un campo. Los
dos admiten cadenas o streams:

```tsx
<HubSignature labels={{ clear: 'Borrar definitivamente' }} />
```

## Personalización

Cada superficie del campo se personaliza con variables `--hub-signature-*`. Los valores por defecto
siguen el contrato de campo de `react-hub-ui-forms` (la superficie de dibujo lee los tokens
`--hub-input-*`, la etiqueta lee `--hub-label-*` y el estado deshabilitado lee
`--hub-form-disabled-opacity`), así que dar tema a un formulario se lo da también a su campo de
firma.

```scss
@use 'react-hub-ui-signature/styles/index' as hub;

.contract-form {
	@include hub.hub-signature-theme($border-radius: 0.75rem);
}
```

Los estados inválido y válido colorean la superficie de dibujo desde `--hub-form-invalid-*` y
`--hub-form-valid-*`, así que la firma se pone en rojo junto a los campos que la rodean.

**Poner las variables en un contenedor no hace nada.** Las variables se declaran en el propio
elemento del campo, y una custom property declarada en un elemento gana a la heredada de un ancestro.
Apunta al campo, que es lo que hace el mixin:

```scss
/* No hace nada: el campo lo sobrescribe sobre sí mismo. */
.contract-form {
	--hub-signature-bg: #0f172a;
}

/* Funciona, y es lo que emite @include hub-signature-theme(). */
.contract-form .hub-signature {
	--hub-signature-bg: #0f172a;
}
```

## Soporte comercial

Mantengo estas librerías yo mismo: soy [Carlos Morcillo Fernández](https://www.carlosmorcillo.com), arquitecto frontend autónomo, y trabajo con equipos que construyen y mantienen aplicaciones frontend.

Si tu equipo depende de Hub-UI y necesita más de lo que se resuelve en un hilo de incidencias, eso es a lo que me dedico: auditorías de arquitectura, sistemas de diseño, migraciones de Angular y mentoría de equipos. Cuando el proyecto pide además diseño y un equipo completo, lo llevo por [Frog Hub](https://froghub.es), mi estudio de desarrollo.

Aquí están [los servicios](https://www.carlosmorcillo.com/servicios/) y aquí puedes [contarme tu proyecto](https://www.carlosmorcillo.com/contacto/).

## Licencia

Este proyecto está licenciado bajo la licencia MIT.
