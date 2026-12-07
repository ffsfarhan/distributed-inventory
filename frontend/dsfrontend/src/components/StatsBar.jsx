// src/components/StatsBar.jsx
//
// PURPOSE: Top-of-dashboard summary metrics.
// Shows at a glance: total transactions, committed, aborted, success rate.

import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Typography from "@mui/material/Typography";
import Grid from "@mui/material/Grid";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import HighlightOffIcon from "@mui/icons-material/HighlightOff";
import PendingIcon from "@mui/icons-material/Pending";

const StatCard = ({ label, value, icon, color }) => (
  <Card elevation={0}>
    <CardContent sx={{ p: 2, "&:last-child": { pb: 2 } }}>
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <Box>
          <Typography
            variant="caption"
            sx={{ fontFamily: "'JetBrains Mono', monospace", color: "text.secondary", fontSize: "0.65rem", letterSpacing: "0.08em" }}
          >
            {label}
          </Typography>
          <Typography
            variant="h4"
            sx={{ fontWeight: 800, color, lineHeight: 1.2, mt: 0.25, fontFamily: "'Syne', sans-serif" }}
          >
            {value}
          </Typography>
        </Box>
        <Box sx={{ color, opacity: 0.4 }}>{icon}</Box>
      </Box>
    </CardContent>
  </Card>
);

const StatsBar = ({ transactions = [] }) => {
  const total = transactions.length;
  const committed = transactions.filter((t) => t.state === "COMMITTED").length;
  const aborted = transactions.filter((t) => t.state === "ABORTED").length;
  const inProgress = transactions.filter((t) => ["PREPARING", "COMMITTING", "ABORTING"].includes(t.state)).length;
  const successRate = total > 0 ? Math.round((committed / total) * 100) : 0;

  return (
    <Grid container spacing={2}>
      <Grid item xs={6} sm={3}>
        <StatCard label="TOTAL TRANSACTIONS" value={total} icon={<TrendingUpIcon sx={{ fontSize: 32 }} />} color="text.primary" />
      </Grid>
      <Grid item xs={6} sm={3}>
        <StatCard label="COMMITTED" value={committed} icon={<CheckCircleOutlineIcon sx={{ fontSize: 32 }} />} color="success.main" />
      </Grid>
      <Grid item xs={6} sm={3}>
        <StatCard label="ABORTED" value={aborted} icon={<HighlightOffIcon sx={{ fontSize: 32 }} />} color="error.main" />
      </Grid>
      <Grid item xs={6} sm={3}>
        <StatCard label="SUCCESS RATE" value={`${successRate}%`} icon={<PendingIcon sx={{ fontSize: 32 }} />} color="primary.main" />
      </Grid>
    </Grid>
  );
};

export default StatsBar;
