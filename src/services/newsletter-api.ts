/**
 * Capa de servicio del widget de Newsletter.
 *
 * Es agnóstica de React: solo conoce el contrato HTTP del endpoint.
 * Esto permite reutilizarla desde cualquier UI (React, Vue, vanilla...)
 * y testearla de forma aislada.
 */

/** Configuración inyectable. No se hardcodea para que el widget sea distribuible. */
export interface NewsletterApiConfig {
  /** URL absoluta del endpoint, ej. "https://neubox.com/newsletter". */
  endpoint: string;
  /** Valor del header `X-Newsletter-Api-Key`. */
  apiKey: string;
  /** Timeout de la petición en ms. Por defecto 10s. */
  timeoutMs?: number;
  /** Origen del tráfico: sitio que incrusta el widget. Se envía al backend para atribución. */
  source?: string;
}

/** Forma cruda de la respuesta del backend. */
interface NewsletterApiResponse {
  error: boolean;
  message: string;
  /** Cupón de descuento. Presente solo en respuestas de éxito. */
  coupon_text?: string;
}

/**
 * Resultado normalizado de una suscripción.
 *
 * `status` distingue tres escenarios que la UI trata distinto:
 * - `success`: el backend confirmó la alta -> modal de éxito.
 * - `error`:   el backend rechazó la petición (ej. correo inválido) -> mensaje inline.
 * - `network`: la petición no llegó o no se pudo parsear -> mensaje genérico de reintento.
 */
export type SubscribeResult =
  | { status: "success"; message: string; coupon: string }
  | { status: "error"; message: string }
  | { status: "network"; message: string };

const DEFAULT_TIMEOUT_MS = 10_000;

const GENERIC_NETWORK_MESSAGE =
  "No pudimos completar la suscripción. Revisa tu conexión e inténtalo de nuevo.";

/**
 * Suscribe un correo al Newsletter.
 *
 * Nunca lanza: cualquier fallo se traduce a un `SubscribeResult`,
 * de modo que el llamador siempre maneja un solo tipo de retorno.
 */
export async function subscribeToNewsletter(
  email: string,
  config: NewsletterApiConfig,
): Promise<SubscribeResult> {
  const { endpoint, apiKey, source, timeoutMs = DEFAULT_TIMEOUT_MS } = config;

  // `URLSearchParams` codifica el body como application/x-www-form-urlencoded
  // (correo%40mail.com, etc.) sin armar el string a mano.
  const body = new URLSearchParams({
    newsletter_user_email: email,
    checkbox_accept: "on",
    checkbox_accept_mb: "on",
  });
  // Atribución de origen: el backend puede registrar desde qué sitio llegó la alta.
  if (source) body.set("source", source);

  // AbortController para no dejar la promesa colgada si el backend no responde.
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json",
        "X-Newsletter-Api-Key": apiKey,
      },
      body,
      signal: controller.signal,
    });
  } catch {
    // Fallo de red, CORS o abort por timeout.
    return { status: "network", message: GENERIC_NETWORK_MESSAGE };
  } finally {
    clearTimeout(timeoutId);
  }

  let data: unknown;
  try {
    data = await response.json();
  } catch {
    // Respuesta no-JSON (ej. error 500 con HTML).
    return { status: "network", message: GENERIC_NETWORK_MESSAGE };
  }

  // El contrato del API es `{ error: boolean, message: string }`. Si la
  // respuesta no lo cumple, la tratamos como fallo en vez de asumir éxito.
  if (
    typeof data !== "object" ||
    data === null ||
    typeof (data as NewsletterApiResponse).error !== "boolean"
  ) {
    return { status: "network", message: GENERIC_NETWORK_MESSAGE };
  }
  const result = data as NewsletterApiResponse;

  if (result.error) {
    return {
      status: "error",
      message: result.message || "No se pudo completar la suscripción.",
    };
  }

  return {
    status: "success",
    message: result.message ?? "",
    coupon: result.coupon_text ?? "",
  };
}
