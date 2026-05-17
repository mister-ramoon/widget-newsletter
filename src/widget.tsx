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

// `:host` da comportamiento de bloque al elemento; el resto del CSS queda
// encapsulado dentro del Shadow DOM.
const WIDGET_STYLES = `:host{display:block;}\n${formCss}\n${modalCss}`;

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

    this.root = createRoot(mountPoint);
    this.root.render(
      <NewsletterForm
        config={{
          endpoint: this.getAttribute("api-url") ?? "",
          apiKey: this.getAttribute("api-key") ?? "",
          source: this.getAttribute("source") ?? undefined,
        }}
        title={this.getAttribute("heading") ?? undefined}
        theme={this.getAttribute("theme") ?? undefined}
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
