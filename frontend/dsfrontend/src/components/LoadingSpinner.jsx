// src/components/LoadingSpinner.jsx

import Box from "@mui/material/Box";
import CircularProgress from "@mui/material/CircularProgress";
import Typography from "@mui/material/Typography";

const LoadingSpinner = ({ message = "Loading..." }) => (
  <Box
    sx={{
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      gap: 2,
      py: 6,
    }}
  >
    <CircularProgress color="primary" size={36} thickness={3} />
    <Typography variant="body2" color="text.secondary" sx={{ fontFamily: "'JetBrains Mono', monospace" }}>
      {message}
    </Typography>
  </Box>
);

export default LoadingSpinner;
