// src/components/TransactionTimeline.jsx
//
// PURPOSE: A dialog that shows the complete 2PC flow for one transaction.
// When a user clicks on a transaction row, this opens and shows:
//   - Which warehouses participated
//   - Each warehouse's vote (YES/NO)
//   - Final decision (COMMIT/ABORT)
//   - Timing information
//
// This is the most educational component — it makes the 2PC protocol
// visually obvious for your course presentation.

import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import Box from "@mui/material/Box";
import Divider from "@mui/material/Divider";
import Chip from "@mui/material/Chip";
import Grid from "@mui/material/Grid";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import CancelIcon from "@mui/icons-material/Cancel";
import ArrowDownwardIcon from "@mui/icons-material/ArrowDownward";
import StatusBadge from "./StatusBadge.jsx";

// A single step in the visual timeline
const TimelineStep = ({ label, sublabel, color = "text.secondary", isLast = false }) => (
  <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
    <Box
      sx={{
        width: 10,
        height: 10,
        borderRadius: "50%",
        backgroundColor: color,
        border: "2px solid",
        borderColor: color,
        flexShrink: 0,
      }}
    />
    <Typography variant="caption" sx={{ fontFamily: "'JetBrains Mono', monospace", color, fontSize: "0.65rem", textAlign: "center", mt: 0.5 }}>
      {label}
    </Typography>
    {sublabel && (
      <Typography variant="caption" sx={{ color: "text.secondary", fontSize: "0.6rem", textAlign: "center" }}>
        {sublabel}
      </Typography>
    )}
    {!isLast && <ArrowDownwardIcon sx={{ fontSize: 14, color: "text.secondary", my: 0.5 }} />}
  </Box>
);

const TransactionTimeline = ({ transaction, open, onClose }) => {
  if (!transaction) return null;

  const isCommit = transaction.decision === "COMMIT";
  const decisionColor = isCommit ? "success.main" : "error.main";

  const formatTime = (iso) => {
    if (!iso) return "—";
    return new Date(iso).toLocaleTimeString();
  };

  const duration =
    transaction.completedAt && transaction.createdAt
      ? `${((new Date(transaction.completedAt) - new Date(transaction.createdAt)) / 1000).toFixed(2)}s`
      : "—";

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth PaperProps={{ sx: { bgcolor: "background.paper" } }}>
      <DialogTitle sx={{ pb: 1 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
          <Typography variant="h6" sx={{ fontWeight: 700, fontSize: "1rem" }}>
            Transaction Timeline
          </Typography>
          <StatusBadge status={transaction.state} />
          <Typography
            variant="caption"
            sx={{ ml: "auto", fontFamily: "'JetBrains Mono', monospace", color: "text.secondary", fontSize: "0.65rem" }}
          >
            ⏱ {duration}
          </Typography>
        </Box>
        <Typography
          variant="caption"
          sx={{ fontFamily: "'JetBrains Mono', monospace", color: "text.secondary", display: "block", mt: 0.5, wordBreak: "break-all" }}
        >
          {transaction.transactionId}
        </Typography>
      </DialogTitle>

      <Divider />

      <DialogContent sx={{ py: 3 }}>
        {/* Transaction details */}
        <Grid container spacing={2} sx={{ mb: 3 }}>
          {[
            { label: "Product", value: transaction.productId },
            { label: "Quantity", value: transaction.quantity },
            { label: "Decision", value: transaction.decision || "PENDING" },
            { label: "Duration", value: duration },
          ].map(({ label, value }) => (
            <Grid item xs={6} sm={3} key={label}>
              <Box sx={{ p: 1.5, borderRadius: 1, border: "1px solid", borderColor: "divider", textAlign: "center" }}>
                <Typography variant="caption" color="text.secondary" sx={{ fontFamily: "'JetBrains Mono', monospace", display: "block", mb: 0.5 }}>
                  {label}
                </Typography>
                <Typography variant="body2" sx={{ fontWeight: 700, fontFamily: "'JetBrains Mono', monospace", color: label === "Decision" ? decisionColor : "text.primary" }}>
                  {value}
                </Typography>
              </Box>
            </Grid>
          ))}
        </Grid>

        {/* 2PC Phase Visual */}
        <Typography variant="overline" color="text.secondary" sx={{ display: "block", mb: 2 }}>
          2PC Protocol Flow
        </Typography>

        {/* Phase 1: Prepare votes */}
        <Box
          sx={{
            p: 2,
            borderRadius: 1.5,
            border: "1px solid",
            borderColor: "rgba(248,250,252,0.1)",
            mb: 2,
            backgroundColor: "rgba(248,250,252,0.02)",
          }}
        >
          <Typography variant="caption" sx={{ fontFamily: "'JetBrains Mono', monospace", color: "text.secondary", display: "block", mb: 1.5 }}>
            PHASE 1 — PREPARE (votes collected)
          </Typography>
          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1.5 }}>
            {(transaction.participants || []).map((p, i) => {
              const id = p.warehouseId?.split("/").pop() || `participant-${i}`;
              const voted = p.vote;
              return (
                <Box
                  key={i}
                  sx={{
                    px: 1.75,
                    py: 1.25,
                    borderRadius: 1,
                    border: "1px solid",
                    borderColor: voted === "YES" ? "rgba(34,197,94,0.3)" : voted === "NO" ? "rgba(239,68,68,0.3)" : "divider",
                    backgroundColor: voted === "YES" ? "rgba(34,197,94,0.05)" : voted === "NO" ? "rgba(239,68,68,0.05)" : "transparent",
                    minWidth: 120,
                  }}
                >
                  <Typography variant="caption" sx={{ fontFamily: "'JetBrains Mono', monospace", color: "text.secondary", display: "block", fontSize: "0.62rem" }}>
                    {id}
                  </Typography>
                  <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, mt: 0.5 }}>
                    {voted === "YES" ? (
                      <CheckCircleIcon sx={{ fontSize: 14, color: "success.main" }} />
                    ) : voted === "NO" ? (
                      <CancelIcon sx={{ fontSize: 14, color: "error.main" }} />
                    ) : null}
                    <Typography
                      variant="body2"
                      sx={{
                        fontWeight: 700,
                        fontFamily: "'JetBrains Mono', monospace",
                        color: voted === "YES" ? "success.main" : voted === "NO" ? "error.main" : "text.secondary",
                      }}
                    >
                      {voted || "PENDING"}
                    </Typography>
                  </Box>
                  {p.reason && (
                    <Typography variant="caption" sx={{ color: "text.secondary", fontSize: "0.6rem", display: "block", mt: 0.5 }}>
                      {p.reason}
                    </Typography>
                  )}
                  <Chip
                    size="small"
                    label={p.acknowledged ? "ACK ✓" : "NO ACK"}
                    sx={{
                      mt: 0.75,
                      fontSize: "0.58rem",
                      height: 16,
                      color: p.acknowledged ? "success.main" : "text.secondary",
                      borderColor: p.acknowledged ? "success.main" : "divider",
                    }}
                    variant="outlined"
                  />
                </Box>
              );
            })}
          </Box>
        </Box>

        {/* Phase 2: Decision */}
        <Box
          sx={{
            p: 2,
            borderRadius: 1.5,
            border: "1px solid",
            borderColor: isCommit ? "rgba(34,197,94,0.25)" : "rgba(239,68,68,0.25)",
            backgroundColor: isCommit ? "rgba(34,197,94,0.05)" : "rgba(239,68,68,0.05)",
          }}
        >
          <Typography variant="caption" sx={{ fontFamily: "'JetBrains Mono', monospace", color: "text.secondary", display: "block", mb: 1 }}>
            PHASE 2 — {transaction.decision || "PENDING"}
          </Typography>
          {isCommit ? (
            <Typography variant="body2" sx={{ color: "success.main", fontWeight: 600 }}>
              ✅ All participants voted YES — inventory deducted across all warehouses
            </Typography>
          ) : transaction.decision === "ABORT" ? (
            <>
              <Typography variant="body2" sx={{ color: "error.main", fontWeight: 600 }}>
                ❌ One or more participants voted NO — all locks released, inventory unchanged
              </Typography>
              {transaction.abortReason && (
                <Typography variant="caption" sx={{ color: "error.light", display: "block", mt: 0.5, fontFamily: "'JetBrains Mono', monospace" }}>
                  {transaction.abortReason}
                </Typography>
              )}
            </>
          ) : (
            <Typography variant="body2" color="text.secondary">
              Awaiting decision...
            </Typography>
          )}
        </Box>

        {/* Timing */}
        <Box sx={{ mt: 2.5, display: "flex", flexWrap: "wrap", gap: 2 }}>
          {[
            { label: "Started", value: formatTime(transaction.createdAt) },
            { label: "Prepare sent", value: formatTime(transaction.prepareStartedAt) },
            { label: "Votes collected", value: formatTime(transaction.prepareFinishedAt) },
            { label: "Decision made", value: formatTime(transaction.decisionMadeAt) },
            { label: "Completed", value: formatTime(transaction.completedAt) },
          ].map(({ label, value }) => (
            <Box key={label}>
              <Typography variant="caption" color="text.secondary" sx={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "0.62rem", display: "block" }}>
                {label}
              </Typography>
              <Typography variant="caption" sx={{ fontFamily: "'JetBrains Mono', monospace", color: "text.primary" }}>
                {value}
              </Typography>
            </Box>
          ))}
        </Box>
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} variant="outlined" size="small">
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default TransactionTimeline;
