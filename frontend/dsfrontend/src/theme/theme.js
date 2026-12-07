// src/theme/theme.js
//
// PURPOSE: Define the MUI theme for the entire app.
// One theme file = consistent colors, fonts, spacing everywhere.
// All components automatically use these values via MUI's ThemeProvider.
//
// AESTHETIC: Industrial dark — like a real operations dashboard.
// Deep navy background, amber accents, monospace data font.
// This looks like something running in a real data center.

import { createTheme } from "@mui/material/styles";

const theme = createTheme({
  palette: {
    mode: "dark",
    background: {
      default: "#080d14",    // Near-black navy
      paper: "#0f1923",      // Slightly lighter for cards
    },
    primary: {
      main: "#f59e0b",       // Amber — the action color
      light: "#fcd34d",
      dark: "#d97706",
    },
    secondary: {
      main: "#38bdf8",       // Sky blue — for info accents
    },
    success: {
      main: "#22c55e",       // Green for COMMITTED
      light: "#4ade80",
    },
    error: {
      main: "#ef4444",       // Red for ABORTED
      light: "#f87171",
    },
    warning: {
      main: "#f59e0b",       // Amber for PREPARING/PENDING
      light: "#fcd34d",
    },
    divider: "rgba(248,250,252,0.08)",
    text: {
      primary: "#f1f5f9",
      secondary: "#94a3b8",
    },
  },
  typography: {
    // Syne for headings — geometric, distinctive, not boring
    fontFamily: "'Syne', sans-serif",
    h1: { fontFamily: "'Syne', sans-serif", fontWeight: 800 },
    h2: { fontFamily: "'Syne', sans-serif", fontWeight: 700 },
    h3: { fontFamily: "'Syne', sans-serif", fontWeight: 700 },
    h4: { fontFamily: "'Syne', sans-serif", fontWeight: 700 },
    h5: { fontFamily: "'Syne', sans-serif", fontWeight: 600 },
    h6: { fontFamily: "'Syne', sans-serif", fontWeight: 600 },
    // JetBrains Mono for data/code — perfect for transaction IDs and logs
    body1: { fontFamily: "'Syne', sans-serif" },
    body2: { fontFamily: "'Syne', sans-serif" },
    caption: { fontFamily: "'JetBrains Mono', monospace", fontSize: "0.72rem" },
    overline: { fontFamily: "'JetBrains Mono', monospace" },
  },
  shape: { borderRadius: 6 },
  components: {
    MuiCard: {
      styleOverrides: {
        root: {
          backgroundImage: "none",
          border: "1px solid rgba(248,250,252,0.07)",
          backgroundColor: "#0f1923",
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: { backgroundImage: "none" },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          fontFamily: "'JetBrains Mono', monospace",
          fontSize: "0.72rem",
          fontWeight: 500,
          borderRadius: 4,
        },
      },
    },
    MuiTableHead: {
      styleOverrides: {
        root: {
          "& .MuiTableCell-head": {
            fontFamily: "'JetBrains Mono', monospace",
            fontSize: "0.7rem",
            fontWeight: 700,
            textTransform: "uppercase",
            letterSpacing: "0.08em",
            color: "#64748b",
            borderBottom: "1px solid rgba(248,250,252,0.1)",
          },
        },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        root: {
          borderBottom: "1px solid rgba(248,250,252,0.05)",
          padding: "10px 16px",
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          fontFamily: "'Syne', sans-serif",
          fontWeight: 700,
          letterSpacing: "0.03em",
          textTransform: "none",
        },
      },
    },
    MuiAppBar: {
      styleOverrides: {
        root: {
          backgroundImage: "none",
          backgroundColor: "#080d14",
          borderBottom: "1px solid rgba(248,250,252,0.08)",
        },
      },
    },
    MuiLinearProgress: {
      styleOverrides: {
        root: { borderRadius: 2 },
      },
    },
  },
});

export default theme;
