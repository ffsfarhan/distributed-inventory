// src/components/StatusBadge.jsx
//
// PURPOSE: A reusable colored chip showing transaction or vote state.
// One component, used everywhere — table rows, timeline, detail dialogs.
//
// DESIGN CHOICE: Color mapping is defined once here.
// Never hardcode colors in other components — always use StatusBadge.

import Chip from "@mui/material/Chip";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import CancelIcon from "@mui/icons-material/Cancel";
import HourglassEmptyIcon from "@mui/icons-material/HourglassEmpty";
import SyncIcon from "@mui/icons-material/Sync";

// Maps each state to { color, icon, label }
const STATE_CONFIG = {
  COMMITTED:  { color: "success", icon: <CheckCircleIcon sx={{ fontSize: 14 }} />, label: "COMMITTED" },
  ABORTED:    { color: "error",   icon: <CancelIcon sx={{ fontSize: 14 }} />,       label: "ABORTED" },
  COMMITTING: { color: "success", icon: <SyncIcon sx={{ fontSize: 14 }} />,          label: "COMMITTING" },
  ABORTING:   { color: "error",   icon: <SyncIcon sx={{ fontSize: 14 }} />,           label: "ABORTING" },
  PREPARING:  { color: "warning", icon: <HourglassEmptyIcon sx={{ fontSize: 14 }} />, label: "PREPARING" },
  PENDING:    { color: "warning", icon: <HourglassEmptyIcon sx={{ fontSize: 14 }} />, label: "PENDING" },
  YES:        { color: "success", icon: <CheckCircleIcon sx={{ fontSize: 14 }} />,   label: "YES" },
  NO:         { color: "error",   icon: <CancelIcon sx={{ fontSize: 14 }} />,         label: "NO" },
  SUCCESS:    { color: "success", icon: <CheckCircleIcon sx={{ fontSize: 14 }} />,   label: "SUCCESS" },
  FAILURE:    { color: "error",   icon: <CancelIcon sx={{ fontSize: 14 }} />,         label: "FAILURE" },
  ERROR:      { color: "error",   icon: <CancelIcon sx={{ fontSize: 14 }} />,         label: "ERROR" },
};

const StatusBadge = ({ status, size = "small" }) => {
  const config = STATE_CONFIG[status?.toUpperCase()] || {
    color: "default",
    icon: null,
    label: status || "UNKNOWN",
  };

  return (
    <Chip
      size={size}
      label={config.label}
      color={config.color}
      icon={config.icon}
      variant="outlined"
      sx={{ fontWeight: 600 }}
    />
  );
};

export default StatusBadge;
