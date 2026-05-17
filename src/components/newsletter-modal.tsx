import { useEffect, useRef, useState } from "react";

export interface SuccessModalProps {
  /** Código de cupón devuelto por el API (`coupon_text`). Es el único dato dinámico. */
  coupon: string;
  /** Cierra el modal (botón X, "Aceptar", Escape o clic en el fondo). */
  onClose: () => void;
}

const COPY_FEEDBACK_MS = 2000;

function CloseIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M6 6 18 18M18 6 6 18" />
    </svg>
  );
}

function CopyIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1Zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2Zm0 16H8V7h11v14Z" />
    </svg>
  );
}

/** Sello de descuento (ilustración decorativa). */
function DiscountBadge() {
  return (
    <svg className="nl-modal__badge" viewBox="0 0 96 96" aria-hidden="true">
      <rect x="18" y="18" width="60" height="60" rx="12" fill="#f5a623" />
      <rect
        x="18"
        y="18"
        width="60"
        height="60"
        rx="12"
        fill="#f5a623"
        transform="rotate(45 48 48)"
      />
      <circle
        cx="48"
        cy="48"
        r="25"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.5"
        strokeDasharray="3 4"
      />
      <text
        x="48"
        y="59"
        textAnchor="middle"
        fontSize="30"
        fontWeight="700"
        fill="#ffffff"
      >
        %
      </text>
    </svg>
  );
}

/**
 * Modal de éxito a pantalla completa.
 *
 * El cupón es dinámico (viene del API); el resto del contenido es copy de
 * marca. Usa `position: fixed` (sin React Portal) para cubrir el viewport
 * sin depender de su posición en el DOM — compatible con un Shadow DOM.
 */
export function SuccessModal({ coupon, onClose }: SuccessModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const acceptButtonRef = useRef<HTMLButtonElement>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    acceptButtonRef.current?.focus();

    // Bloquea el scroll del fondo mientras el modal está abierto.
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
        return;
      }
      if (event.key !== "Tab" || !dialogRef.current) return;

      // Focus trap: el tabulador no abandona el modal (accesibilidad).
      const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
        "button, [href], input, [tabindex]:not([tabindex='-1'])",
      );
      if (focusables.length === 0) return;

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      // En Shadow DOM el foco real vive en el shadow root, no en `document`.
      const rootNode = dialogRef.current.getRootNode() as Document | ShadowRoot;
      const focused = rootNode.activeElement;

      if (event.shiftKey && focused === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && focused === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  // El estado "copiado" se revierte solo tras unos segundos.
  useEffect(() => {
    if (!copied) return;
    const timeoutId = setTimeout(() => setCopied(false), COPY_FEEDBACK_MS);
    return () => clearTimeout(timeoutId);
  }, [copied]);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(coupon);
      setCopied(true);
    } catch {
      // Clipboard no disponible (contexto inseguro): no rompemos la UI.
    }
  }

  return (
    <div className="nl-modal-overlay" onClick={onClose}>
      <div
        ref={dialogRef}
        className="nl-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="nl-modal-title"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="nl-modal__header">
          <h3 id="nl-modal-title" className="nl-modal__title">
            ¡Gracias por suscribirte!
          </h3>
          <button
            type="button"
            className="nl-modal__close"
            aria-label="Cerrar"
            onClick={onClose}
          >
            <CloseIcon />
          </button>
        </header>

        <div className="nl-modal__body">
          <DiscountBadge />

          <p className="nl-modal__lead">
            Te damos la bienvenida a nuestra comunidad.
            <br />
            Como agradecimiento, disfruta de un <strong>15%</strong> al
            contratar nuestros <strong>Planes Hosting</strong> y{" "}
            <strong>Reseller</strong>.
          </p>

          <p className="nl-modal__cta">
            ¡Usa el código a continuación y aprovéchalo ya!
          </p>

          <div className="nl-modal__coupon">
            <span className="nl-modal__coupon-code">{coupon}</span>
            <button
              type="button"
              className="nl-modal__copy"
              onClick={handleCopy}
            >
              <CopyIcon />
              {copied ? "¡Copiado!" : "Copiar"}
            </button>
          </div>

          <button
            ref={acceptButtonRef}
            type="button"
            className="nl-modal__accept"
            onClick={onClose}
          >
            Aceptar
          </button>
        </div>

        <footer className="nl-modal__footer">
          <p className="nl-modal__terms">
            * El código de descuento es válido al contratar Planes Hosting:
            cPanel, DirectAdmin y Planes Reseller por 1 año.
          </p>
          <p className="nl-modal__terms">
            * El código es válido por un periodo de 30 días.
          </p>
        </footer>
      </div>
    </div>
  );
}
