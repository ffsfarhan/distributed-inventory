// src/components/PurchaseTransactionForm.jsx
//
// PURPOSE: The form that triggers a new distributed purchase transaction.
// On submit → calls coordinator POST /transaction/purchase → shows result.
//
// STATE FLOW:
//   idle → submitting → success/error → idle (after snackbar)

import { useState } from "react";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Typography from "@mui/material/Typography";
import TextField from "@mui/material/TextField";
import Button from "@mui/material/Button";
import Box from "@mui/material/Box";
import Alert from "@mui/material/Alert";
import CircularProgress from "@mui/material/CircularProgress";
import Divider from "@mui/material/Divider";
import Chip from "@mui/material/Chip";
import ShoppingCartIcon from "@mui/icons-material/ShoppingCart";
import RocketLaunchIcon from "@mui/icons-material/RocketLaunch";
import { submitPurchase } from "../api/client.js";

// Quick-select product buttons for easy demo testing
const DEMO_PRODUCTS = [
  { id: "PROD-001", name: "Headphones" },
  { id: "PROD-002", name: "Keyboard" },
  { id: "PROD-003", name: "USB-C Hub" },
  { id: "PROD-008", name: "Monitor Arm" },
];

const PurchaseTransactionForm = ({ onTransactionComplete }) => {
  const [productId, setProductId] = useState("PROD-001");
  const [quantity, setQuantity] = useState(5);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null); // Last transaction result
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!productId || !quantity || quantity < 1) return;

    setLoading(true);
    setResult(null);
    setError(null);

    try {
      const data = await submitPurchase({
        productId: productId.trim().toUpperCase(),
        quantity: parseInt(quantity),
      });
      setResult(data);
      // Pass result to Dashboard so it can refresh AND show correct snackbar
      onTransactionComplete?.(data);
    } catch (err) {
      setError(err.response?.data?.error || err.message || "Request failed");
    } finally {
      setLoading(false);
    }
  };

  const isCommitted = result?.decision === "COMMIT";

  return (
    <Card elevation={0}>
      <CardContent sx={{ p: 3 }}>
        {/* Header */}
        <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 2.5 }}>
          <ShoppingCartIcon sx={{ color: "primary.main", fontSize: 20 }} />
          <Typography variant="h6" sx={{ fontWeight: 700, fontSize: "0.95rem" }}>
            New Purchase Transaction
          </Typography>
        </Box>

        {/* Quick-select buttons */}
        <Typography variant="caption" color="text.secondary" sx={{ mb: 1, display: "block" }}>
          QUICK SELECT PRODUCT
        </Typography>
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.75, mb: 2.5 }}>
          {DEMO_PRODUCTS.map((p) => (
            <Chip
              key={p.id}
              label={`${p.id} · ${p.name}`}
              size="small"
              onClick={() => setProductId(p.id)}
              variant={productId === p.id ? "filled" : "outlined"}
              color={productId === p.id ? "primary" : "default"}
              sx={{ cursor: "pointer", fontSize: "0.68rem" }}
            />
          ))}
        </Box>

        {/* Form */}
        <Box component="form" onSubmit={handleSubmit} sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
          <TextField
            label="Product ID"
            value={productId}
            onChange={(e) => setProductId(e.target.value)}
            required
            size="small"
            fullWidth
            inputProps={{ style: { fontFamily: "'JetBrains Mono', monospace" } }}
            helperText="e.g. PROD-001"
          />
          <TextField
            label="Quantity"
            type="number"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            required
            size="small"
            fullWidth
            inputProps={{ min: 1, max: 10000 }}
            helperText="Units to purchase across all warehouses"
          />

          <Button
            type="submit"
            variant="contained"
            color="primary"
            fullWidth
            disabled={loading}
            startIcon={
              loading ? (
                <CircularProgress size={16} color="inherit" />
              ) : (
                <RocketLaunchIcon />
              )
            }
            sx={{ py: 1.25, mt: 0.5 }}
          >
            {loading ? "Running 2PC Protocol..." : "Execute Transaction"}
          </Button>
        </Box>

        {/* Result display */}
        {result && (
          <>
            <Divider sx={{ my: 2.5 }} />
            <Alert
              severity={isCommitted ? "success" : "error"}
              variant="outlined"
              sx={{ "& .MuiAlert-message": { width: "100%" } }}
            >
              <Typography variant="body2" sx={{ fontWeight: 700, mb: 0.5 }}>
                {isCommitted ? "✅ Transaction COMMITTED" : "❌ Transaction ABORTED"}
              </Typography>
              <Typography
                variant="caption"
                sx={{ fontFamily: "'JetBrains Mono', monospace", display: "block", wordBreak: "break-all" }}
              >
                ID: {result.transactionId}
              </Typography>
              {result.abortReason && (
                <Typography variant="caption" sx={{ display: "block", mt: 0.5, color: "error.light" }}>
                  Reason: {result.abortReason}
                </Typography>
              )}
              {/* Routing strategy badge */}
              {result.routingStrategy && (
                <Typography variant="caption" sx={{ display: "block", mt: 0.75, fontFamily: "'JetBrains Mono', monospace", color: "text.secondary" }}>
                  Strategy: {result.routingStrategy === "SINGLE" ? "Single warehouse fulfillment" : "Split across multiple warehouses"}
                </Typography>
              )}
              {/* Per-warehouse fulfillment breakdown for split orders */}
              {result.fulfillment && result.fulfillment.length > 1 && (
                <Box sx={{ mt: 0.75 }}>
                  {result.fulfillment.map((f, i) => (
                    <Typography key={i} variant="caption" sx={{ display: "block", fontFamily: "'JetBrains Mono', monospace", color: "success.light" }}>
                      {f.warehouseId}: {f.quantity} units
                    </Typography>
                  ))}
                </Box>
              )}
              {result.participants && (
                <Box sx={{ mt: 1, display: "flex", flexWrap: "wrap", gap: 0.5 }}>
                  {result.participants.map((p, i) => (
                    <Chip
                      key={i}
                      label={`${p.warehouseId?.split("/").pop() || `W${i + 1}`}: ${p.vote || "N/A"}${p.quantity ? " (" + p.quantity + " units)" : ""}`}
                      size="small"
                      color={p.vote === "YES" ? "success" : "error"}
                      variant="outlined"
                      sx={{ fontSize: "0.65rem" }}
                    />
                  ))}
                </Box>
              )}
            </Alert>
          </>
        )}

        {error && (
          <>
            <Divider sx={{ my: 2 }} />
            <Alert severity="error" variant="outlined">
              {error}
            </Alert>
          </>
        )}
      </CardContent>
    </Card>
  );
};

export default PurchaseTransactionForm;
