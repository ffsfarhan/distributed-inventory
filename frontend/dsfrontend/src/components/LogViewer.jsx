// src/components/LogViewer.jsx
//
// PURPOSE: Shows a live feed of log events from the Logger Service.
// Polls GET /api/logs every 5 seconds.
// Color-coded by eventType — you can instantly see the 2PC phases.

import { useState } from "react";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Typography from "@mui/material/Typography";
import Box from "@mui/material/Box";
import Divider from "@mui/material/Divider";
import Chip from "@mui/material/Chip";
import Select from "@mui/material/Select";
import MenuItem from "@mui/material/MenuItem";
import FormControl from "@mui/material/FormControl";
import Alert from "@mui/material/Alert";
import ArticleIcon from "@mui/icons-material/Article";
import usePolling from "../hooks/usePolling.js";
import { fetchLogs } from "../api/client.js";
import LoadingSpinner from "./LoadingSpinner.jsx";

// Maps eventType → color for instant visual scanning
const EVENT_COLORS = {
  TRANSACTION_STARTED:   "#38bdf8",  // Sky blue
  PREPARE_SENT:          "#a78bfa",  // Purple
  VOTE_YES:              "#22c55e",  // Green
  VOTE_NO:               "#ef4444",  // Red
  COMMIT_SENT:           "#22c55e",
  ABORT_SENT:            "#ef4444",
  COMMIT_ACK:            "#4ade80",
  ABORT_ACK:             "#f87171",
  TRANSACTION_COMMITTED: "#22c55e",
  TRANSACTION_ABORTED:   "#ef4444",
  ERROR:                 "#f97316",
};

const LogRow = ({ log }) => {
  const color = EVENT_COLORS[log.eventType] || "#94a3b8";

  return (
    <Box
      sx={{
        py: 0.9,
        px: 1.5,
        borderRadius: 1,
        display: "flex",
        alignItems: "flex-start",
        gap: 1.5,
        "&:hover": { backgroundColor: "rgba(248,250,252,0.03)" },
        borderLeft: "2px solid",
        borderLeftColor: color,
        mb: 0.5,
      }}
    >
      {/* Timestamp */}
      <Typography
        variant="caption"
        sx={{
          fontFamily: "'JetBrains Mono', monospace",
          color: "text.secondary",
          fontSize: "0.62rem",
          minWidth: 72,
          mt: 0.2,
          flexShrink: 0,
        }}
      >
        {new Date(log.createdAt).toLocaleTimeString()}
      </Typography>

      {/* Event type badge */}
      <Chip
        label={log.eventType}
        size="small"
        sx={{
          fontFamily: "'JetBrains Mono', monospace",
          fontSize: "0.6rem",
          height: 18,
          backgroundColor: `${color}1a`,
          color,
          border: `1px solid ${color}40`,
          borderRadius: "3px",
          flexShrink: 0,
        }}
      />

      {/* Service */}
      <Typography
        variant="caption"
        sx={{
          fontFamily: "'JetBrains Mono', monospace",
          color: "text.secondary",
          fontSize: "0.62rem",
          minWidth: 90,
          flexShrink: 0,
          mt: 0.2,
        }}
      >
        {log.serviceName}
      </Typography>

      {/* Message */}
      <Typography
        variant="caption"
        sx={{ color: "text.secondary", fontSize: "0.72rem", mt: 0.1, wordBreak: "break-word" }}
      >
        {log.message || "—"}
      </Typography>
    </Box>
  );
};

const LogViewer = () => {
  const [filter, setFilter] = useState("");

  const { data, loading, error } = usePolling(
    () => fetchLogs({ limit: 80 }),
    5000
  );

  const logs = data?.data || [];
  const filteredLogs = filter ? logs.filter((l) => l.eventType === filter) : logs;

  const uniqueEventTypes = [...new Set(logs.map((l) => l.eventType))];

  return (
    <Card elevation={0}>
      <CardContent sx={{ p: 0 }}>
        {/* Header */}
        <Box sx={{ display: "flex", alignItems: "center", gap: 1, p: 3, pb: 2 }}>
          <ArticleIcon sx={{ color: "primary.main", fontSize: 20 }} />
          <Typography variant="h6" sx={{ fontWeight: 700, fontSize: "0.95rem", flexGrow: 1 }}>
            Distributed Event Log
          </Typography>

          {/* Filter dropdown */}
          <FormControl size="small" sx={{ minWidth: 160 }}>
            <Select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              displayEmpty
              sx={{ fontSize: "0.72rem", fontFamily: "'JetBrains Mono', monospace" }}
            >
              <MenuItem value="">All events</MenuItem>
              {uniqueEventTypes.map((et) => (
                <MenuItem key={et} value={et} sx={{ fontSize: "0.72rem", fontFamily: "'JetBrains Mono', monospace" }}>
                  {et}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <Typography variant="caption" sx={{ fontFamily: "'JetBrains Mono', monospace", color: "text.secondary" }}>
            {filteredLogs.length} events
          </Typography>
        </Box>

        <Divider />

        {/* Log feed */}
        <Box
          sx={{
            maxHeight: 340,
            overflowY: "auto",
            p: 1.5,
            "&::-webkit-scrollbar": { width: "4px" },
            "&::-webkit-scrollbar-track": { background: "transparent" },
            "&::-webkit-scrollbar-thumb": { background: "rgba(248,250,252,0.1)", borderRadius: "2px" },
          }}
        >
          {loading && !logs.length ? (
            <LoadingSpinner message="Connecting to logger service..." />
          ) : error ? (
            <Alert severity="warning" variant="outlined" sx={{ m: 1 }}>
              Logger service unavailable — is it running on port 4000?
            </Alert>
          ) : filteredLogs.length === 0 ? (
            <Typography variant="caption" sx={{ color: "text.secondary", p: 1, fontFamily: "'JetBrains Mono', monospace" }}>
              No events yet — run a transaction to see logs appear
            </Typography>
          ) : (
            filteredLogs.map((log) => <LogRow key={log._id} log={log} />)
          )}
        </Box>
      </CardContent>
    </Card>
  );
};

export default LogViewer;
