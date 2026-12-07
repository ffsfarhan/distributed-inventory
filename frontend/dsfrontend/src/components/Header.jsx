// src/components/Header.jsx
//
// PURPOSE: Top navigation bar — branding, live clock, connection status.

import { useState, useEffect } from "react";
import AppBar from "@mui/material/AppBar";
import Toolbar from "@mui/material/Toolbar";
import Typography from "@mui/material/Typography";
import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import FiberManualRecordIcon from "@mui/icons-material/FiberManualRecord";
import StorageIcon from "@mui/icons-material/Storage";

const Header = ({ coordinatorOnline }) => {
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <AppBar position="sticky" elevation={0}>
      <Toolbar sx={{ gap: 2, minHeight: "56px !important" }}>
        {/* Brand */}
        <StorageIcon sx={{ color: "primary.main", fontSize: 22 }} />
        <Typography
          variant="h6"
          sx={{
            fontFamily: "'Syne', sans-serif",
            fontWeight: 800,
            letterSpacing: "-0.02em",
            color: "text.primary",
            flexGrow: 1,
          }}
        >
          Distributed
          <Box component="span" sx={{ color: "primary.main" }}>
            IMS
          </Box>
          <Box
            component="span"
            sx={{
              ml: 1.5,
              fontSize: "0.6rem",
              fontFamily: "'JetBrains Mono', monospace",
              color: "text.secondary",
              fontWeight: 400,
              letterSpacing: "0.1em",
              verticalAlign: "middle",
            }}
          >
            2PC DASHBOARD
          </Box>
        </Typography>

        {/* Coordinator Status */}
        <Chip
          size="small"
          icon={
            <FiberManualRecordIcon
              sx={{
                fontSize: "10px !important",
                color: coordinatorOnline ? "success.main" : "error.main",
                animation: coordinatorOnline ? "pulse 2s infinite" : "none",
                "@keyframes pulse": {
                  "0%, 100%": { opacity: 1 },
                  "50%": { opacity: 0.4 },
                },
              }}
            />
          }
          label={coordinatorOnline ? "COORDINATOR ONLINE" : "COORDINATOR OFFLINE"}
          variant="outlined"
          sx={{
            fontFamily: "'JetBrains Mono', monospace",
            fontSize: "0.65rem",
            borderColor: coordinatorOnline ? "success.main" : "error.main",
            color: coordinatorOnline ? "success.main" : "error.main",
          }}
        />

        {/* Live Clock */}
        <Typography
          sx={{
            fontFamily: "'JetBrains Mono', monospace",
            fontSize: "0.72rem",
            color: "text.secondary",
            minWidth: 80,
            textAlign: "right",
          }}
        >
          {time.toLocaleTimeString()}
        </Typography>
      </Toolbar>
    </AppBar>
  );
};

export default Header;
