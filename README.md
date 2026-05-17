# Newsletter Widget

Widget de suscripción a newsletter **distribuible**: se integra en cualquier
sitio web —WordPress, Laravel/PHP, Astro, HTML plano u otros— con una sola
etiqueta `<script>` y un elemento HTML. No requiere que el sitio anfitrión
use React ni instale dependencias.

- Captura de correo + consentimiento, con validación en cliente y servidor.
- Errores visibles como alertas **dentro** del widget (red, endpoint y validación).
- Modal de éxito a pantalla completa con el cupón de descuento.
- **Aislado del CSS del sitio anfitrión** mediante Shadow DOM.
- Configurable por atributos HTML; emite eventos al sitio anfitrión.

---

## Tabla de contenido

1. [Requisitos](#requisitos)
2. [Instalación](#instalación)
3. [Configuración](#configuración)
4. [Ejemplos de integración](#ejemplos-de-integración)
5. [Comunicación con el sitio anfitrión](#comunicación-con-el-sitio-anfitrión)
6. [Arquitectura y decisiones técnicas](#arquitectura-y-decisiones-técnicas)
7. [Versionado](#versionado)
8. [Desarrollo local](#desarrollo-local)
9. [Estructura del proyecto](#estructura-del-proyecto)

---

## Requisitos

- **Para construir el widget:** Node.js `>= 20.19` (o `>= 22.12`).
- **Para usar el widget:** cualquier navegador moderno (Chrome, Firefox,
  Safari, Edge). Se apoya en Custom Elements y Shadow DOM, soportados de
  forma nativa por todos ellos.

---

## Instalación

El widget es **un único archivo JavaScript autocontenido** (incluye React y los
estilos). El integrador no construye nada ni instala dependencias.

### Opción A — CDN jsDelivr (recomendada)

jsDelivr sirve el bundle directamente desde el repositorio de GitHub: no
necesitas alojar nada, solo incluir el `<script>`.

```html
<script src="https://cdn.jsdelivr.net/gh/mister-ramoon/widget-newsletter@v1.0.0/dist-widget/newsletter-widget.js"></script>
```

La URL fija la versión con un tag de git (`@v1.0.0`), por lo que es
**inmutable**: nunca cambia sin aviso (ver [Versionado](#versionado)). Si además
publicas el paquete en npm, queda disponible también vía **unpkg**.

### Opción B — Construir y autoalojar

Si prefieres servir el bundle desde tu propia infraestructura:

```bash
git clone https://github.com/mister-ramoon/widget-newsletter.git
cd widget-newsletter
npm install
npm run build:widget        # genera dist-widget/newsletter-widget.js (~65 KB gzip)
```

Sube `dist-widget/newsletter-widget.js` a tu CDN o servidor estático y apunta
ahí el `<script>`.

### Integrar

En cualquiera de los dos casos: incluye el `<script>` y coloca el elemento
`<newsletter-widget>` donde quieras que aparezca (ver
[Ejemplos de integración](#ejemplos-de-integración)).

---

## Configuración

El widget se configura con **atributos HTML** sobre el elemento
`<newsletter-widget>`. Cada instancia es independiente: puedes tener varios
widgets en una misma página con configuración distinta.

| Atributo  | Requerido | Descripción |
|-----------|-----------|-------------|
| `api-url` | Sí        | URL del endpoint de suscripción. |
| `api-key` | Sí        | Clave enviada en el header `X-Newsletter-Api-Key`. |
| `source`  | No        | Origen del tráfico (p. ej. `wordpress-blog`). Se envía al backend para atribución y se incluye en el evento `newsletter:subscribed`. |
| `theme`   | No        | Nombre de tema; se refleja como `data-theme` para personalización vía CSS. |
| `heading` | No        | Título mostrado sobre el formulario. |

```html
<newsletter-widget
  api-url="https://neubox.com/newsletter"
  api-key="TU_API_KEY"
  source="landing-home"
  heading="Suscríbete a nuestro Newsletter">
</newsletter-widget>
```


---

## Ejemplos de integración

La integración es **idéntica en todos los entornos**: cargar el script y usar
el elemento. Lo único que cambia es cómo cada plataforma emite ese HTML.

### HTML plano

```html
<!doctype html>
<html lang="es">
  <body>
    <newsletter-widget
      api-url="https://neubox.com/newsletter"
      api-key="TU_API_KEY"
      source="sitio-html">
    </newsletter-widget>

    <script src="https://cdn.jsdelivr.net/gh/mister-ramoon/widget-newsletter@v1.0.0/dist-widget/newsletter-widget.js"></script>
  </body>
</html>
```

### WordPress

**Opción A — Bloque "HTML personalizado"** (sin tocar código): pega el mismo
snippet de HTML plano dentro de un bloque *HTML personalizado* en el editor.

**Opción B — `functions.php` + shortcode** (reutilizable en todo el sitio):

```php
// functions.php

// 1. Cargar el script del widget una sola vez.
add_action('wp_enqueue_scripts', function () {
    wp_enqueue_script(
        'newsletter-widget',
        'https://cdn.jsdelivr.net/gh/mister-ramoon/widget-newsletter@v1.0.0/dist-widget/newsletter-widget.js',
        array(),
        '1.0.0',
        true // cargar en el footer
    );
});

// 2. Shortcode [newsletter source="..."]
add_shortcode('newsletter', function ($atts) {
    $a = shortcode_atts(array(
        'source'  => 'wordpress',
        'heading' => 'Suscríbete a nuestro Newsletter',
    ), $atts);

    return sprintf(
        '<newsletter-widget api-url="%s" api-key="%s" source="%s" heading="%s"></newsletter-widget>',
        esc_attr(NEWSLETTER_API_URL),
        esc_attr(NEWSLETTER_API_KEY),
        esc_attr($a['source']),
        esc_attr($a['heading'])
    );
});
```

Uso en una entrada o página: `[newsletter source="blog"]`

### Laravel (Blade)

```blade
{{-- resources/views/components/newsletter.blade.php --}}
<newsletter-widget
    api-url="{{ config('services.newsletter.url') }}"
    api-key="{{ config('services.newsletter.key') }}"
    source="laravel-{{ request()->route()?->getName() ?? 'web' }}"
    heading="Suscríbete a nuestro Newsletter">
</newsletter-widget>

{{-- El script se carga una sola vez por página --}}
@once
    @push('scripts')
        <script src="https://cdn.jsdelivr.net/gh/mister-ramoon/widget-newsletter@v1.0.0/dist-widget/newsletter-widget.js"></script>
    @endpush
@endonce
```

Y en la vista: `<x-newsletter />`

### PHP plano

```php
<newsletter-widget
    api-url="<?= htmlspecialchars(NEWSLETTER_API_URL) ?>"
    api-key="<?= htmlspecialchars(NEWSLETTER_API_KEY) ?>"
    source="php-<?= htmlspecialchars($_SERVER['HTTP_HOST']) ?>">
</newsletter-widget>
<script src="https://cdn.jsdelivr.net/gh/mister-ramoon/widget-newsletter@v1.0.0/dist-widget/newsletter-widget.js"></script>
```

### Astro

```astro
---
// src/components/Newsletter.astro
---
<newsletter-widget
  api-url={import.meta.env.PUBLIC_NEWSLETTER_URL}
  api-key={import.meta.env.PUBLIC_NEWSLETTER_KEY}
  source="astro-site">
</newsletter-widget>
<script src="https://cdn.jsdelivr.net/gh/mister-ramoon/widget-newsletter@v1.0.0/dist-widget/newsletter-widget.js"></script>
```

> **Requisito de CORS.** El widget llama a `api-url` directamente desde el
> navegador. El endpoint debe responder con cabeceras CORS
> (`Access-Control-Allow-Origin`) que autoricen el dominio del sitio anfitrión.
> Si no, el navegador bloqueará la petición y el widget mostrará un error de
> red. Es una configuración del backend, no del widget.



Esto permite que el sitio anfitrión registre conversiones, dispare píxeles de
marketing o reaccione al alta **sin acoplarse al funcionamiento interno del
widget**. El `source` viaja tanto al backend (atribución) como en el evento.

---

## Arquitectura y decisiones técnicas

### Capas

```
Servicio (newsletter-api.ts)   ← agnóstico de framework: solo HTTP
        ↑
Componentes React              ← formulario + modal, UI y estados
        ↑
Web Component (widget.tsx)     ← frontera de distribución (Custom Element)
```

Cada capa es reutilizable de forma independiente y se puede probar aislada.

### Por qué un Web Component con Shadow DOM

El reto era que el widget funcione en WordPress, Laravel, Astro, HTML plano y
"otros". La opción elegida —un **Custom Element** (`<newsletter-widget>`)— es
HTML estándar: todas esas plataformas no son más que generadores de HTML, así
que **todas lo soportan sin adaptadores**. El integrador no necesita saber que
por dentro hay React.

El **Shadow DOM** resuelve el aislamiento (ver más abajo).

### Por qué React por dentro

El componente de Newsletter ya existía en React y el reto lo pide
explícitamente. React aporta un modelo de estados claro para los cuatro
estados de la UI (`idle`, `submitting`, `error`, `success`). React queda como
**detalle de implementación**: se empaqueta dentro del bundle y nunca se
expone al sitio anfitrión.

### Por qué un bundle IIFE

El widget se compila en un único archivo **IIFE autoejecutable** con React
incluido. Así el integrador solo añade un `<script>`: sin módulos ES, sin
`npm install`, sin dependencias que resolver. Un archivo, una etiqueta.

### Por qué no un iframe (y cómo el modal cubre toda la pantalla)

Un `iframe` ofrece el aislamiento de estilos más fuerte, pero tiene un problema
decisivo para este caso: **un modal dentro de un iframe queda recortado al
recuadro del iframe** y no puede cubrir la pantalla del sitio anfitrión.
Resolverlo obliga a una coreografía con `postMessage` —el iframe le pide al host
que lo agrande a pantalla completa, o el host dibuja su propio overlay—, lo que
**acopla el widget al sitio** y es frágil.

El Shadow DOM da un aislamiento casi tan fuerte como el del iframe **sin
encerrar al modal**: el modal se renderiza con `position: fixed`, relativo al
*viewport*, así que **cubre toda la pantalla** sin importar en qué parte del DOM
del sitio esté incrustado `<newsletter-widget>` y sin que el host tenga que
cooperar. Por eso se descartó el iframe.

### Cómo evita conflictos de estilos

Tres capas de defensa:

1. **Shadow DOM.** El widget se monta dentro de un *shadow root*. El CSS del
   sitio anfitrión **no entra** y el CSS del widget **no sale**: los selectores
   globales del sitio no pueden afectarlo.
2. **`:host { all: initial }`.** Algunas propiedades CSS *heredables* (color,
   `line-height`, `letter-spacing`, `font-style`...) sí atraviesan el Shadow
   DOM por herencia. `all: initial` en el host las reinicia a un valor neutro
   antes de que el widget aplique los suyos.
3. **Prefijo `nl-` en todas las clases.** Defensa extra y necesaria para el
   modo demo (sin Shadow DOM), donde el CSS sí es global.

Los estilos se inyectan **como string dentro del shadow root** (importados con
`?inline`), no en el `<head>` del documento.


### Manejo de errores y estados

El servicio `subscribeToNewsletter` **nunca lanza**: traduce cualquier fallo a
un resultado tipado con tres variantes —`success`, `error` (rechazo del
endpoint) y `network` (fallo de red, timeout o CORS)—. La UI los resuelve así:

- **Validación / error de endpoint / error de red** → alerta roja visible
  dentro del widget.
- **Éxito** → modal de éxito con el cupón.

El modal se renderiza con `position: fixed`, por lo que **cubre el viewport
correctamente** aunque el widget esté anidado en cualquier parte del DOM del
sitio —incluido dentro del Shadow DOM—.

---

## Versionado

El widget sigue **SemVer** (`MAJOR.MINOR.PATCH`). Como los integradores fijan la
URL del `<script>` en su HTML, **esa URL es el contrato público**.

### Distribución vía jsDelivr + GitHub

Cada versión es un **tag de git**. jsDelivr lo resuelve automáticamente:

| Forma de la URL | Resuelve a | Recomendado para |
|-----------------|-----------|------------------|
| `@v1.0.0` | exactamente esa versión, inmutable | producción |
| `@v1` | la última `1.x`, recibe fixes retrocompatibles | producción tolerante |
| `@latest` | la última versión publicada | pruebas |

```
https://cdn.jsdelivr.net/gh/mister-ramoon/widget-newsletter@v1.0.0/dist-widget/newsletter-widget.js
```

Publicar una versión nueva:

```bash
npm run build:widget                       # reconstruye el bundle
git add dist-widget/newsletter-widget.js
git commit -m "build: release v1.1.0"
git tag v1.1.0
git push origin main --tags
```

jsDelivr detecta el tag nuevo automáticamente; no hay que subir nada a ningún
panel. Las URLs `@v1.0.0` ya existentes siguen sirviendo su versión sin cambios.

### Qué incrementa cada número

| Cambio | Versión |
|--------|---------|
| Corrección de bug, sin cambios de API ni de atributos | **PATCH** |
| Nuevo atributo o evento opcional, retrocompatible | **MINOR** |
| Renombrar/eliminar atributos, cambiar el nombre del elemento o el contrato de eventos | **MAJOR** |

- El nombre del elemento `<newsletter-widget>` se mantiene **estable** entre
  versiones; se versiona por la URL del bundle, no por el nombre del tag.
- Un cambio **MAJOR** se publica bajo un tag nuevo (`v2.0.0`); las URLs `@v1`
  siguen vivas, así ningún sitio se rompe sin migrar.
- Recomendado mantener un `CHANGELOG.md` por release.

---

## Desarrollo local

```bash
npm run dev
```

Por la política de CORS, no se puede llamar al endpoint real desde el
navegador en local. `vite.config.ts` define un **proxy de desarrollo** que
reenvía `/api/newsletter` al endpoint real desde el servidor.

- **Probar el widget:** abre `http://localhost:5173/widget.html` — monta el
  Custom Element real (`src/widget.tsx`) usando el proxy.
- **Probar el componente React:** abre `http://localhost:5173/` — la página
  demo (`src/main.tsx`).

`examples/index.html` es la **referencia de integración para producción**: usa
el bundle compilado y la URL absoluta del API. No funciona abierto en local
(CORS); sí en un entorno donde el endpoint autorice el dominio.

### Scripts

| Script | Descripción |
|--------|-------------|
| `npm run dev` | Servidor de desarrollo con proxy. |
| `npm run build` | Compila la página demo. |
| `npm run build:widget` | Compila el **widget distribuible** en `dist-widget/`. |
| `npm run lint` | ESLint. |

---

## Estructura del proyecto

```
src/
  components/
    newsletter-form.tsx     Formulario: input, validación, estados
    newsletter-modal.tsx    Modal de éxito (cupón, focus trap, scroll lock)
  services/
    newsletter-api.ts       Capa HTTP, agnóstica de framework
  styles/
    newsletter-form.css     Estilos del formulario
    newsletter-modal.css    Estilos del modal
    main.css                Estilos de la página demo
  main.tsx                  Entry point de la demo (React directo)
  widget.tsx                Entry point distribuible (Custom Element)
examples/
  index.html                Referencia de integración para producción
widget.html                 Harness de prueba local del widget
vite.config.ts              Config de la demo (incluye proxy de dev)
vite.widget.config.ts       Config del build de librería (bundle IIFE)
```
