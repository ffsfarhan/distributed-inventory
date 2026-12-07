// src/main.jsx
// Entry point — wraps the app in MUI ThemeProvider and renders to the DOM

import React from "react";
import ReactDOM from "react-dom/client";
import { ThemeProvider, CssBaseline } from "@mui/material";
import theme from "./theme/theme.js";
import App from "./App.jsx";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <ThemeProvider theme={theme}>
      {/* CssBaseline applies MUI's CSS reset + dark background from theme */}
      <CssBaseline />
      <App />
    </ThemeProvider>
  </React.StrictMode>
);
