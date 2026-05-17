import { useEffect, useState } from "react";
import {
  subscribeToNewsletter,
  type NewsletterApiConfig,
} from "../services/newsletter-api";
import { SuccessModal } from "./newsletter-modal";

export interface NewsletterFormProps {
  /** Endpoint + API key del servicio. Inyectable para que el widget sea distribuible. */
  config: NewsletterApiConfig;
  /** Título mostrado sobre el formulario. */
  title?: string;
  /** Nombre de tema; se refleja como `data-theme` para personalización vía CSS. */
  theme?: string;
  /** Callback opcional tras una suscripción exitosa. */
  onSubscribed?: (email: string) => void;
}

/**
 * Estados de la UI:
 * - `idle`:        formulario listo para capturar el correo.
 * - `submitting`:  petición en vuelo (input y botón deshabilitados).
 * - `error`:       alerta roja visible dentro del widget (auto-oculta).
 * - `success`:     modal de éxito.
 */
type FormStatus = "idle" | "submitting" | "error" | "success";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ERROR_VISIBLE_MS = 3000;
const DEFAULT_TITLE = "Suscríbete a nuestro Newsletter";
const CONSENT_TEXT =
  "Al suscribirte, aceptas recibir información sobre nuestros productos y " +
  "ofertas especiales, podrás anular tu suscripción en cualquier momento.";

function MailIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2Zm0 4-8 5-8-5V6l8 5 8-5v2Z" />
    </svg>
  );
}

export function NewsletterForm({
  config,
  title = DEFAULT_TITLE,
  theme,
  onSubscribed,
}: NewsletterFormProps) {
  const [email, setEmail] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [status, setStatus] = useState<FormStatus>("idle");
  const [message, setMessage] = useState("");
  const [coupon, setCoupon] = useState("");

  // La alerta de error se auto-oculta y devuelve el control al formulario,
  // conservando el correo para que el usuario pueda corregirlo y reintentar.
  useEffect(() => {
    if (status !== "error") return;
    const timeoutId = setTimeout(() => setStatus("idle"), ERROR_VISIBLE_MS);
    return () => clearTimeout(timeoutId);
  }, [status]);

  const canSubmit = email.trim() !== "" && accepted && status !== "submitting";

  function showError(text: string) {
    setMessage(text);
    setStatus("error");
  }

  async function handleSubmit() {
    if (status === "submitting") return;

    const trimmedEmail = email.trim();

    // 1) Validación en cliente: evita un viaje al servidor por errores obvios.
    if (!EMAIL_RE.test(trimmedEmail)) {
      showError("Ingresa un correo electrónico válido.");
      return;
    }
    if (!accepted) {
      showError("Debes aceptar los términos para suscribirte.");
      return;
    }

    // 2) Llamada al servicio: nunca lanza, siempre resuelve a un resultado.
    setStatus("submitting");
    const result = await subscribeToNewsletter(trimmedEmail, config);

    // 3) Resolución de los tres escenarios posibles.
    if (result.status === "success") {
      setCoupon(result.coupon);
      setStatus("success");
      onSubscribed?.(trimmedEmail);
    } else {
      // "error" (rechazo del endpoint) y "network" (fallo de red) -> misma alerta.
      showError(result.message);
    }
  }

  function handleModalClose() {
    setStatus("idle");
    setEmail("");
    setAccepted(false);
    setMessage("");
    setCoupon("");
  }

  return (
    <section
      className="nl-widget"
      data-theme={theme}
      aria-label="Suscripción al Newsletter"
    >
      <h2 className="nl-title">{title}</h2>

      <form
        className="nl-form"
        onSubmit={(event) => {
          event.preventDefault();
          void handleSubmit();
        }}
        noValidate
      >
        {status === "error" ? (
          <div
            className="nl-alert"
            role="alert"
            title="Cerrar alerta"
            onClick={() => setStatus("idle")}
          >
            <MailIcon className="nl-alert__icon" />
            <span className="nl-alert__text">{message}</span>
          </div>
        ) : (
          <div className="nl-pill">
            <MailIcon className="nl-pill__icon" />
            <input
              type="email"
              className="nl-input"
              placeholder="Ingresa tu dirección de correo electrónico"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              disabled={status === "submitting"}
              aria-label="Correo electrónico"
            />
            <button type="submit" className="nl-button" disabled={!canSubmit}>
              {status === "submitting" ? "Enviando…" : "Suscribirme"}
            </button>
          </div>
        )}

        <label className="nl-consent">
          <input
            type="checkbox"
            className="nl-checkbox"
            checked={accepted}
            onChange={(event) => setAccepted(event.target.checked)}
          />
          <span>{CONSENT_TEXT}</span>
        </label>
      </form>

      {status === "success" && (
        <SuccessModal coupon={coupon} onClose={handleModalClose} />
      )}
    </section>
  );
}
