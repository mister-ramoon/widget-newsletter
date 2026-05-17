import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { NewsletterForm } from "./components/newsletter-form";
import "./styles/main.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <NewsletterForm
      config={{
        endpoint: "https://neubox.com/newsletter",
        apiKey:
          "6f897086c76602ede819e109eeeb0ff43f4b42212a80b4d48d3bf1fe6d6d8b40",
      }}
    />
  </StrictMode>,
);
