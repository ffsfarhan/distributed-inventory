// src/components/TransactionTable.jsx
//
// PURPOSE: Shows all past transactions in a data table.
// Header is sticky, body is scrollable — 4 rows visible at a time (~168px).
// Each row is clickable → opens TransactionTimeline dialog.

import { useState } from "react";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Typography from "@mui/material/Typography";
import Box from "@mui/material/Box";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Tooltip from "@mui/material/Tooltip";
import IconButton from "@mui/material/IconButton";
import Alert from "@mui/material/Alert";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";
import RefreshIcon from "@mui/icons-material/Refresh";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import StatusBadge from "./StatusBadge.jsx";
import TransactionTimeline from "./TransactionTimeline.jsx";
import LoadingSpinner from "./LoadingSpinner.jsx";

const TransactionTable = ({ transactions, loading, error, onRefresh }) => {
  const [selectedTx, setSelectedTx] = useState(null);

  const shortId = (id) => id?.slice(0, 8) + "..." || "—";

  const formatTime = (iso) => {
    if (!iso) return "—";
    return new Date(iso).toLocaleTimeString();
  };

  return (
    <>
      <Card elevation={0}>
        <CardContent sx={{ p: 0 }}>

          {/* Header */}
          <Box sx={{ display: "flex", alignItems: "center", gap: 1, p: 3, pb: 2 }}>
            <ReceiptLongIcon sx={{ color: "primary.main", fontSize: 20 }} />
            <Typography variant="h6" sx={{ fontWeight: 700, fontSize: "0.95rem", flexGrow: 1 }}>
              Transaction History
            </Typography>
            {transactions?.length > 0 && (
              <Typography variant="caption" sx={{ fontFamily: "'JetBrains Mono', monospace", color: "text.secondary" }}>
                {transactions.length} records
              </Typography>
            )}
            <Tooltip title="Refresh">
              <IconButton size="small" onClick={onRefresh} disabled={loading}>
                <RefreshIcon fontSize="small" sx={{ color: "text.secondary" }} />
              </IconButton>
            </Tooltip>
          </Box>

          {/* States: loading / error / empty / data */}
          {loading && !transactions ? (
            <LoadingSpinner message="Fetching transactions..." />
          ) : error ? (
            <Box sx={{ px: 3, pb: 3 }}>
              <Alert severity="error" variant="outlined">
                {error} — Is the coordinator running on port 3001?
              </Alert>
            </Box>
          ) : !transactions?.length ? (
            <Box sx={{ px: 3, pb: 4, textAlign: "center" }}>
              <Typography variant="body2" color="text.secondary" sx={{ fontFamily: "'JetBrains Mono', monospace" }}>
                No transactions yet — submit one using the form
              </Typography>
            </Box>
          ) : (
            <>
              {/* Sticky header — sits above the scrollable body */}
              <TableContainer>
                <Table size="small" stickyHeader>
                  <TableHead>
                    <TableRow>
                      <TableCell>Transaction ID</TableCell>
                      <TableCell>Product</TableCell>
                      <TableCell align="center">Qty</TableCell>
                      <TableCell align="center">Decision</TableCell>
                      <TableCell>Participants</TableCell>
                      <TableCell>Time</TableCell>
                      <TableCell align="center">Detail</TableCell>
                    </TableRow>
                  </TableHead>
                </Table>
              </TableContainer>

              {/* Scrollable body — 5 rows x ~42px each = 210px */}
              <Box
                sx={{
                  maxHeight: 210,
                  overflowY: "auto",
                  "&::-webkit-scrollbar": { width: "4px" },
                  "&::-webkit-scrollbar-track": { background: "transparent" },
                  "&::-webkit-scrollbar-thumb": {
                    background: "rgba(248,250,252,0.12)",
                    borderRadius: "2px",
                    "&:hover": { background: "rgba(248,250,252,0.25)" },
                  },
                }}
              >
                <Table size="small">
                  <TableBody>
                    {transactions.map((tx) => (
                      <TableRow
                        key={tx.transactionId}
                        hover
                        sx={{
                          cursor: "pointer",
                          "&:hover": { backgroundColor: "rgba(245,158,11,0.04)" },
                          borderLeft: "2px solid",
                          borderLeftColor:
                            tx.decision === "COMMIT"
                              ? "success.main"
                              : tx.decision === "ABORT"
                              ? "error.main"
                              : "warning.main",
                        }}
                        onClick={() => setSelectedTx(tx)}
                      >
                        {/* Transaction ID */}
                        <TableCell>
                          <Tooltip title={tx.transactionId}>
                            <Typography
                              variant="caption"
                              sx={{ fontFamily: "'JetBrains Mono', monospace", color: "text.secondary" }}
                            >
                              {shortId(tx.transactionId)}
                            </Typography>
                          </Tooltip>
                        </TableCell>

                        {/* Product */}
                        <TableCell>
                          <Typography variant="caption" sx={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: 600 }}>
                            {tx.productId}
                          </Typography>
                        </TableCell>

                        {/* Quantity */}
                        <TableCell align="center">
                          <Typography variant="caption" sx={{ fontFamily: "'JetBrains Mono', monospace" }}>
                            {tx.quantity}
                          </Typography>
                        </TableCell>

                        {/* Decision */}
                        <TableCell align="center">
                          <StatusBadge status={tx.state} />
                        </TableCell>

                        {/* Participant vote dots */}
                        <TableCell>
                          <Box sx={{ display: "flex", gap: 0.5 }}>
                            {(tx.participants || []).map((p, i) => (
                              <Tooltip
                                key={i}
                                title={`${p.warehouseId}: ${p.vote || "pending"}${p.reason ? ` — ${p.reason}` : ""}`}
                              >
                                <Box
                                  sx={{
                                    width: 8,
                                    height: 8,
                                    borderRadius: "50%",
                                    flexShrink: 0,
                                    backgroundColor:
                                      p.vote === "YES"
                                        ? "success.main"
                                        : p.vote === "NO"
                                        ? "error.main"
                                        : "warning.main",
                                  }}
                                />
                              </Tooltip>
                            ))}
                          </Box>
                        </TableCell>

                        {/* Time */}
                        <TableCell>
                          <Typography variant="caption" sx={{ fontFamily: "'JetBrains Mono', monospace", color: "text.secondary" }}>
                            {formatTime(tx.createdAt)}
                          </Typography>
                        </TableCell>

                        {/* Open detail */}
                        <TableCell align="center">
                          <IconButton
                            size="small"
                            onClick={(e) => { e.stopPropagation(); setSelectedTx(tx); }}
                          >
                            <OpenInNewIcon sx={{ fontSize: 14, color: "text.secondary" }} />
                          </IconButton>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Box>

              {/* Footer hint when there are more than 4 records */}
              {transactions.length > 5 && (
                <Box sx={{ px: 3, py: 1, borderTop: "1px solid", borderColor: "divider" }}>
                  <Typography
                    variant="caption"
                    sx={{ fontFamily: "'JetBrains Mono', monospace", color: "text.secondary", fontSize: "0.62rem" }}
                  >
                    Showing {transactions.length} records — scroll to see older transactions
                  </Typography>
                </Box>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* Timeline dialog */}
      <TransactionTimeline
        transaction={selectedTx}
        open={Boolean(selectedTx)}
        onClose={() => setSelectedTx(null)}
      />
    </>
  );
};

export default TransactionTable;
