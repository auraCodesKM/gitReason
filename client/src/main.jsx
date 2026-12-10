// Entry point: the first JavaScript file the browser runs (see client/index.html).
// React takes the empty <div id="root"> and draws the whole app inside it.
import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import App from "./App";
import "./styles/global.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  // StrictMode: extra checks while developing (it runs effects twice). No effect in production.
  <React.StrictMode>
    {/* BrowserRouter: lets every component inside use Link, Routes and the router hooks. */}
    <BrowserRouter>
      {/* AuthProvider: shares the signed-in user with every component inside (Context API). */}
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);
