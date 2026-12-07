// src/pages/Dashboard.jsx

import { useState, useCallback } from "react";
import Box from "@mui/material/Box";
import Grid from "@mui/material/Grid";
import Container from "@mui/material/Container";
import Snackbar from "@mui/material/Snackbar";
import Alert from "@mui/material/Alert";
import Typography from "@mui/material/Typography";
import Header from "../components/Header.jsx";
import StatsBar from "../components/StatsBar.jsx";
import PurchaseTransactionForm from "../components/PurchaseTransactionForm.jsx";
import WarehouseHealthPanel from "../components/WarehouseHealthPanel.jsx";
import TransactionTable from "../components/TransactionTable.jsx";
import LogViewer from "../components/LogViewer.jsx";
import usePolling from "../hooks/usePolling.js";
import { fetchTransactions, fetchCoordinatorHealth } from "../api/client.js";

const Dashboard = () => {
  const [snackbar, setSnackbar] = useState({ open: false, message: "", severity: "success" });

  // Incremented after every transaction to trigger instant warehouse refresh
  const [warehouseRefreshKey, setWarehouseRefreshKey] = useState(0);

  const { data: healthData } = usePolling(() => fetchCoordinatorHealth(), 8000);
  const coordinatorOnline = Boolean(healthData?.status === "ok");

  const {
    data: txData,
    loading: txLoading,
    error: txError,
    refetch: refetchTx,
  } = usePolling(() => fetchTransactions(), 5000);

  const transactions = txData?.transactions || [];

  const handleTransactionComplete = useCallback(async (result) => {
    // Refresh transaction table immediately
    await refetchTx();
    // Increment key so WarehouseHealthPanel re-fetches right now
    setWarehouseRefreshKey((k) => k + 1);

    const msg = result?.decision === "COMMIT"
      ? "Transaction COMMITTED - inventory updated across all warehouses"
      : "Transaction ABORTED - inventory unchanged";
    const severity = result?.decision === "COMMIT" ? "success" : "error";
    setSnackbar({ open: true, message: msg, severity });
  }, [refetchTx]);

  return (
    <Box sx={{ minHeight: "100vh", backgroundColor: "background.default" }}>
      <Header coordinatorOnline={coordinatorOnline} />

      <Container maxWidth="xl" sx={{ py: 3, px: { xs: 2, sm: 3 } }}>

        <Typography
          variant="caption"
          sx={{
            fontFamily: "'JetBrains Mono', monospace",
            color: "text.secondary",
            letterSpacing: "0.1em",
            display: "block",
            mb: 2,
          }}
        >
          SYSTEM OVERVIEW
        </Typography>

        {/* Row 1: Stats */}
        <Box sx={{ mb: 3 }}>
          <StatsBar transactions={transactions} />
        </Box>

        {/* Row 2: Purchase Form (left) | Transaction Table (right) */}
        <Grid container spacing={3} sx={{ mb: 3 }}>
          <Grid item xs={12} md={4} lg={3}>
            <PurchaseTransactionForm onTransactionComplete={handleTransactionComplete} />
          </Grid>
          <Grid item xs={12} md={8} lg={9}>
            <TransactionTable
              transactions={transactions}
              loading={txLoading}
              error={txError}
              onRefresh={refetchTx}
            />
          </Grid>
        </Grid>

        {/* Row 3: Warehouse Health - full width, refreshKey triggers instant update */}
        <Box sx={{ mb: 3 }}>
          <WarehouseHealthPanel refreshKey={warehouseRefreshKey} />
        </Box>

        {/* Row 4: Log Viewer */}
        <LogViewer />

        <Box sx={{ mt: 4, textAlign: "center" }}>
          <Typography
            variant="caption"
            sx={{ fontFamily: "'JetBrains Mono', monospace", color: "text.secondary", fontSize: "0.62rem" }}
          >
            Distributed Inventory Management System - Two-Phase Commit Protocol - Node.js + MongoDB + React
          </Typography>
        </Box>
      </Container>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar((s) => ({ ...s, open: false }))}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
      >
        <Alert severity={snackbar.severity} variant="filled" onClose={() => setSnackbar((s) => ({ ...s, open: false }))}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default Dashboard;
