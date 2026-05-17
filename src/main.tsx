import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { NewsletterForm } from "./components/newsletter-form";
import "./styles/newsletter-form.css";
import "./styles/newsletter-modal.css";
import "./styles/main.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <NewsletterForm
      config={{
        // En dev apunta al proxy de Vite (ver vite.config.ts) para evitar CORS.
        // En producción sería la URL del proxy backend del integrador.
        endpoint: "/api/newsletter",
        apiKey:
          "6f897086c76602ede819e109eeeb0ff43f4b42212a80b4d48d3bf1fe6d6d8b40",
      }}
    />
  </StrictMode>,
);
