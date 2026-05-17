/**
 * Punto de entrada del widget distribuible.
 *
 * Envuelve el componente React en un Custom Element (`<newsletter-widget>`)
 * con Shadow DOM. Decisiones de arquitectura:
 *
 * - **Custom Element**: es HTML estándar, así que se integra igual en
 *   WordPress, Laravel Blade, Astro, HTML plano o cualquier framework —
 *   ninguno necesita saber que por dentro hay React.
 * - **Shadow DOM**: aísla el CSS del widget del sitio anfitrión en ambas
 *   direcciones; los estilos se injectan dentro del shadow root como string.
 * - **Bundle IIFE con React incluido**: un único `<script>` autoejecutable,
 *   sin dependencias que el integrador deba instalar.
 * - **Configuración por atributos HTML**: `api-url`, `api-key`, `source`,
 *   `theme`, `heading`.
 */
import { createRoot, type Root } from "react-dom/client";
import { NewsletterForm } from "./components/newsletter-form";
import formCss from "./styles/newsletter-form.css?inline";
import modalCss from "./styles/newsletter-modal.css?inline";

const TAG_NAME = "newsletter-widget";

// `:host` aísla el widget: `all:initial` corta la herencia de propiedades del
// sitio anfitrión (color, line-height, letter-spacing...) que sí atraviesan el
// Shadow DOM; `display:block` da comportamiento de bloque al custom element.
const WIDGET_STYLES = `:host{all:initial;display:block;}\n${formCss}\n${modalCss}`;

class NewsletterWidget extends HTMLElement {
  private root: Root | null = null;

  connectedCallback() {
    if (this.root) return;

    const shadow = this.shadowRoot ?? this.attachShadow({ mode: "open" });
    shadow.replaceChildren();

    const style = document.createElement("style");
    style.textContent = WIDGET_STYLES;
    shadow.appendChild(style);

    const mountPoint = document.createElement("div");
    shadow.appendChild(mountPoint);

    const apiUrl = this.getAttribute("api-url") ?? "";
    const apiKey = this.getAttribute("api-key") ?? "";
    const source = this.getAttribute("source") ?? undefined;
    if (!apiUrl || !apiKey) {
      console.warn(
        "[newsletter-widget] Faltan los atributos requeridos `api-url` y/o `api-key`.",
      );
    }

    this.root = createRoot(mountPoint);
    this.root.render(
      <NewsletterForm
        config={{ endpoint: apiUrl, apiKey, source }}
        title={this.getAttribute("heading") ?? undefined}
        theme={this.getAttribute("theme") ?? undefined}
        onSubscribed={(email) => {
          // Notifica el alta al sitio anfitrión (analítica, GTM, pixels...).
          // `composed: true` permite que el evento cruce el Shadow DOM.
          this.dispatchEvent(
            new CustomEvent("newsletter:subscribed", {
              detail: { email, source },
              bubbles: true,
              composed: true,
            }),
          );
        }}
      />,
    );
  }

  disconnectedCallback() {
    this.root?.unmount();
    this.root = null;
  }
}

// Guard: evita un error si el bundle se carga dos veces en la misma página.
if (!customElements.get(TAG_NAME)) {
  customElements.define(TAG_NAME, NewsletterWidget);
}
