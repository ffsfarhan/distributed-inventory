// src/components/WarehouseHealthPanel.jsx

import { useState, useEffect, useRef } from "react";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Typography from "@mui/material/Typography";
import Box from "@mui/material/Box";
import Divider from "@mui/material/Divider";
import Tooltip from "@mui/material/Tooltip";
import IconButton from "@mui/material/IconButton";
import FiberManualRecordIcon from "@mui/icons-material/FiberManualRecord";
import WarehouseIcon from "@mui/icons-material/Warehouse";
import InventoryIcon from "@mui/icons-material/Inventory";
import RefreshIcon from "@mui/icons-material/Refresh";
import { fetchWarehouseHealth, fetchWarehouseInventory } from "../api/client.js";

const WAREHOUSE_URLS = [
  { url: "http://localhost:5001", label: "Warehouse A" },
  { url: "http://localhost:5002", label: "Warehouse B" },
  { url: "http://localhost:5003", label: "Warehouse C" },
];

// refreshKey — when this changes, re-fetch immediately instead of waiting 5s
const WarehouseNode = ({ url, label, refreshKey }) => {
  const [status, setStatus]           = useState("checking");
  const [inventory, setInventory]     = useState(null);
  const [warehouseId, setWarehouseId] = useState(label);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [changedIds, setChangedIds]   = useState(new Set());
  const prevInventoryRef              = useRef(null);

  const fetchData = async () => {
    try {
      const health = await fetchWarehouseHealth(url);
      setStatus("online");
      setWarehouseId(health.warehouseId || label);

      const inv = await fetchWarehouseInventory(url);
      const newInventory = inv.inventory || [];

      // Detect which products changed — flash them amber
      if (prevInventoryRef.current) {
        const changed = new Set();
        newInventory.forEach((item) => {
          const prev = prevInventoryRef.current.find((p) => p.productId === item.productId);
          if (prev && prev.availableQuantity !== item.availableQuantity) {
            changed.add(item.productId);
          }
        });
        if (changed.size > 0) {
          setChangedIds(changed);
          setTimeout(() => setChangedIds(new Set()), 2500);
        }
      }

      prevInventoryRef.current = newInventory;
      setInventory(newInventory);
      setLastUpdated(new Date());
    } catch {
      setStatus("offline");
      setInventory(null);
    }
  };

  // Re-fetch immediately when refreshKey changes (after every transaction)
  useEffect(() => {
    fetchData();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshKey]);

  // Also poll every 5 seconds
  useEffect(() => {
    const interval = setInterval(fetchData, 5000);
    return () => clearInterval(interval);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url]);

  const statusColor =
    status === "online"   ? "success.main" :
    status === "offline"  ? "error.main"   : "warning.main";

  const totalAvailable = inventory?.reduce((sum, i) => sum + i.availableQuantity, 0) ?? 0;
  const totalLocked    = inventory?.reduce((sum, i) => sum + i.lockedQuantity, 0) ?? 0;
  const totalStock     = inventory?.reduce((sum, i) => sum + i.quantity, 0) ?? 0;

  return (
    <Box
      sx={{
        p: 1.75,
        borderRadius: 1.5,
        border: "1px solid",
        borderColor: status === "online" ? "rgba(34,197,94,0.2)" : "rgba(239,68,68,0.2)",
        backgroundColor: status === "online" ? "rgba(34,197,94,0.03)" : "rgba(239,68,68,0.03)",
        transition: "all 0.3s ease",
      }}
    >
      {/* Header row */}
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 0.75 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
          <FiberManualRecordIcon
            sx={{
              fontSize: 10,
              color: statusColor,
              animation: status === "online" ? "pulse 2s infinite" : "none",
              "@keyframes pulse": {
                "0%, 100%": { opacity: 1 },
                "50%":       { opacity: 0.3 },
              },
            }}
          />
          <Typography variant="body2" sx={{ fontWeight: 700, fontSize: "0.82rem" }}>
            {warehouseId}
          </Typography>
        </Box>
        <Typography
          variant="caption"
          sx={{ fontFamily: "'JetBrains Mono', monospace", color: statusColor, fontSize: "0.62rem", fontWeight: 600 }}
        >
          {status.toUpperCase()}
        </Typography>
      </Box>

      {/* URL + last updated */}
      <Box sx={{ display: "flex", justifyContent: "space-between", mb: 1 }}>
        <Typography variant="caption" sx={{ fontFamily: "'JetBrains Mono', monospace", color: "text.secondary", fontSize: "0.6rem" }}>
          {url}
        </Typography>
        {lastUpdated && (
          <Typography variant="caption" sx={{ fontFamily: "'JetBrains Mono', monospace", color: "text.secondary", fontSize: "0.58rem" }}>
            {lastUpdated.toLocaleTimeString()}
          </Typography>
        )}
      </Box>

      {/* Stock summary — shows available, total, and locked */}
      {inventory && (
        <Box sx={{ display: "flex", gap: 1.5, mb: 1, flexWrap: "wrap" }}>
          <Tooltip title="Available units (stock minus locked)">
            <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
              <InventoryIcon sx={{ fontSize: 13, color: "text.secondary" }} />
              <Typography variant="caption" sx={{ fontFamily: "'JetBrains Mono', monospace", color: "text.secondary", fontSize: "0.65rem" }}>
                {totalAvailable} avail
              </Typography>
            </Box>
          </Tooltip>
          <Tooltip title="Total physical stock">
            <Typography variant="caption" sx={{ fontFamily: "'JetBrains Mono', monospace", color: "text.secondary", fontSize: "0.65rem" }}>
              / {totalStock} total
            </Typography>
          </Tooltip>
          {totalLocked > 0 && (
            <Tooltip title="Units locked by in-progress transactions">
              <Typography variant="caption" sx={{ fontFamily: "'JetBrains Mono', monospace", color: "warning.main", fontSize: "0.65rem", fontWeight: 700 }}>
                🔒 {totalLocked} locked
              </Typography>
            </Tooltip>
          )}
        </Box>
      )}

      {/* Per-product grid — all products, changed ones flash amber */}
      {inventory && inventory.length > 0 && (
        <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "3px 8px" }}>
          {inventory.map((item) => {
            const isChanged = changedIds.has(item.productId);
            const isZero    = item.availableQuantity === 0;
            const isLocked  = item.lockedQuantity > 0;
            return (
              <Box
                key={item.productId}
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  px: 0.5,
                  py: "1px",
                  borderRadius: 0.5,
                  backgroundColor: isChanged ? "rgba(245,158,11,0.15)" : isLocked ? "rgba(245,158,11,0.05)" : "transparent",
                  transition: "background-color 0.3s ease",
                }}
              >
                <Typography
                  variant="caption"
                  sx={{
                    fontFamily: "'JetBrains Mono', monospace",
                    color: "text.secondary",
                    fontSize: "0.6rem",
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    maxWidth: "62px",
                  }}
                >
                  {item.productId}
                </Typography>
                <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, flexShrink: 0 }}>
                  {isLocked && (
                    <Typography variant="caption" sx={{ fontSize: "0.55rem", color: "warning.main" }}>
                      🔒{item.lockedQuantity}
                    </Typography>
                  )}
                  <Typography
                    variant="caption"
                    sx={{
                      fontFamily: "'JetBrains Mono', monospace",
                      fontSize: "0.63rem",
                      fontWeight: 700,
                      color: isChanged ? "warning.main" : isZero ? "error.main" : "text.primary",
                      transition: "color 0.3s ease",
                    }}
                  >
                    {item.availableQuantity}
                  </Typography>
                </Box>
              </Box>
            );
          })}
        </Box>
      )}

      {status === "offline" && (
        <Typography variant="caption" sx={{ fontFamily: "'JetBrains Mono', monospace", color: "error.main", fontSize: "0.62rem", display: "block", mt: 1 }}>
          Cannot reach warehouse service
        </Typography>
      )}
    </Box>
  );
};

// Panel accepts refreshKey and passes it to each node
const WarehouseHealthPanel = ({ refreshKey = 0 }) => {
  const [localKey, setLocalKey] = useState(0);
  const combinedKey = refreshKey + localKey;

  return (
    <Card elevation={0}>
      <CardContent sx={{ p: 3 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 2.5 }}>
          <WarehouseIcon sx={{ color: "primary.main", fontSize: 20 }} />
          <Typography variant="h6" sx={{ fontWeight: 700, fontSize: "0.95rem" }}>
            Warehouse Nodes
          </Typography>
          <Typography variant="caption" sx={{ ml: "auto", fontFamily: "'JetBrains Mono', monospace", color: "text.secondary" }}>
            auto-refresh every 5s
          </Typography>
          <Tooltip title="Refresh now">
            <IconButton size="small" onClick={() => setLocalKey((k) => k + 1)}>
              <RefreshIcon sx={{ fontSize: 16, color: "text.secondary" }} />
            </IconButton>
          </Tooltip>
        </Box>
        <Divider sx={{ mb: 2 }} />
        <Box sx={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 1.5 }}>
          {WAREHOUSE_URLS.map((w) => (
            <WarehouseNode key={w.url} url={w.url} label={w.label} refreshKey={combinedKey} />
          ))}
        </Box>
      </CardContent>
    </Card>
  );
};

export default WarehouseHealthPanel;
