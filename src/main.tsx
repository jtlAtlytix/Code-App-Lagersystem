import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

createRoot(document.getElementById("root")!).render(<App />);
function signalReady() {
  try {
    window.parent?.postMessage({ type: "codeapps-app-ready" }, "*");
  } catch {}
}

requestAnimationFrame(signalReady);
setTimeout(signalReady, 2000); // ekstra sikkerhed, hvis første ping tabes
