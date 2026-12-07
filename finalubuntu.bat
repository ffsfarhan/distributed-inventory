#!/bin/bash
# ================================================
# DEVICE 1 — Ubuntu
# Warehouse A, B, C + Frontend
# ================================================

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
NC='\033[0m'

echo -e "${CYAN}================================================${NC}"
echo -e "${CYAN}  DEVICE 1 — Ubuntu${NC}"
echo -e "${CYAN}  Warehouse A :5001${NC}"
echo -e "${CYAN}  Warehouse B :5002${NC}"
echo -e "${CYAN}  Warehouse C :5003${NC}"
echo -e "${CYAN}  Frontend    :3000${NC}"
echo -e "${CYAN}================================================${NC}"
echo ""

# ── SET DEVICE 2 IP HERE ─────────────────────────
# Run ipconfig on Device 2 (Windows) to get this
DEVICE2_IP="192.168.1.20"
# ─────────────────────────────────────────────────

# Auto-detect Device 1's own IP
DEVICE1_IP=$(ip route get 8.8.8.8 2>/dev/null | awk '{print $7; exit}')
if [ -z "$DEVICE1_IP" ]; then
  DEVICE1_IP=$(hostname -I | awk '{print $1}')
fi

echo -e "Device 1 IP (Ubuntu): ${GREEN}$DEVICE1_IP${NC}"
echo -e "Device 2 IP (Windows): ${YELLOW}$DEVICE2_IP${NC}"
echo ""

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# ── Check Node.js ─────────────────────────────────
if ! command -v node &> /dev/null; then
  echo -e "${RED}ERROR: Node.js not found!${NC}"
  echo "Run: curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash - && sudo apt-get install -y nodejs"
  exit 1
fi
echo -e "Node.js $(node -v) ${GREEN}OK${NC}"

# ── Check MongoDB ─────────────────────────────────
if mongosh --eval "db.adminCommand('ping')" --quiet &>/dev/null; then
  echo -e "MongoDB ${GREEN}OK${NC}"
else
  echo "Starting MongoDB..."
  sudo systemctl start mongod
  sleep 2
  if ! mongosh --eval "db.adminCommand('ping')" --quiet &>/dev/null; then
    echo -e "${RED}ERROR: MongoDB failed to start!${NC}"
    echo "Try: sudo systemctl start mongod"
    exit 1
  fi
fi

# ── Check Device 2 reachable ─────────────────────
echo ""
echo "Checking Device 2 (Windows) is reachable..."
if curl -s --connect-timeout 3 http://$DEVICE2_IP:4000/health > /dev/null 2>&1; then
  echo -e "  Logger on Device 2 ${GREEN}OK${NC}"
else
  echo -e "${YELLOW}  WARNING: Cannot reach Logger at http://$DEVICE2_IP:4000${NC}"
  echo -e "${YELLOW}  Make sure Device 2 runs final-device2-windows.bat FIRST${NC}"
  echo ""
  read -p "Continue anyway? (y/n): " confirm
  if [ "$confirm" != "y" ]; then exit 1; fi
fi

if curl -s --connect-timeout 3 http://$DEVICE2_IP:3001/health > /dev/null 2>&1; then
  echo -e "  Coordinator on Device 2 ${GREEN}OK${NC}"
else
  echo -e "${YELLOW}  WARNING: Cannot reach Coordinator at http://$DEVICE2_IP:3001${NC}"
fi

echo ""

# ── Open firewall ports ───────────────────────────
sudo ufw allow 5001/tcp > /dev/null 2>&1
sudo ufw allow 5002/tcp > /dev/null 2>&1
sudo ufw allow 5003/tcp > /dev/null 2>&1
sudo ufw allow 3000/tcp > /dev/null 2>&1
echo -e "Firewall ports opened ${GREEN}OK${NC}"
echo ""

# ── Update frontend API URLs to point to Device 2 ─
echo "Updating frontend to point to Device 2..."
FRONTEND_CLIENT="$SCRIPT_DIR/frontend/dsfrontend/src/api/client.js"
if [ -f "$FRONTEND_CLIENT" ]; then
  sed -i "s|baseURL: \"http://localhost:3001\"|baseURL: \"http://$DEVICE2_IP:3001\"|g" "$FRONTEND_CLIENT"
  sed -i "s|baseURL: \"http://localhost:4000\"|baseURL: \"http://$DEVICE2_IP:4000\"|g" "$FRONTEND_CLIENT"
  echo -e "  Frontend API URLs updated ${GREEN}OK${NC}"
else
  echo -e "${YELLOW}  WARNING: client.js not found at $FRONTEND_CLIENT${NC}"
  echo -e "${YELLOW}  Manually update baseURLs in src/api/client.js${NC}"
fi
echo ""

# ── Helper: open terminal ────────────────────────
open_terminal() {
  local title=$1
  local cmd=$2
  if command -v gnome-terminal &>/dev/null; then
    gnome-terminal --title="$title" -- bash -c "$cmd; exec bash" &
  elif command -v xterm &>/dev/null; then
    xterm -title "$title" -e "$cmd; bash" &
  else
    bash -c "$cmd" &
  fi
  sleep 2
}

# ── Start Warehouse A ─────────────────────────────
echo -e "${CYAN}[1/4] Starting Warehouse A on port 5001...${NC}"
open_terminal "Warehouse-A :5001" \
  "cd '$SCRIPT_DIR/warehouse' && \
  PORT=5001 \
  WAREHOUSE_ID=warehouse-a \
  MONGO_URI=mongodb://localhost:27017/warehouse_a \
  LOGGER_URL=http://$DEVICE2_IP:4000 \
  COORDINATOR_URL=http://$DEVICE2_IP:3001 \
  PREPARE_DELAY_MS=5000 \
  npm run dev"

# ── Start Warehouse B ─────────────────────────────
echo -e "${CYAN}[2/4] Starting Warehouse B on port 5002...${NC}"
open_terminal "Warehouse-B :5002" \
  "cd '$SCRIPT_DIR/warehouse' && \
  PORT=5002 \
  WAREHOUSE_ID=warehouse-b \
  MONGO_URI=mongodb://localhost:27017/warehouse_b \
  LOGGER_URL=http://$DEVICE2_IP:4000 \
  COORDINATOR_URL=http://$DEVICE2_IP:3001 \
  PREPARE_DELAY_MS=5000 \
  npm run dev"

# ── Start Warehouse C ─────────────────────────────
echo -e "${CYAN}[3/4] Starting Warehouse C on port 5003...${NC}"
open_terminal "Warehouse-C :5003" \
  "cd '$SCRIPT_DIR/warehouse' && \
  PORT=5003 \
  WAREHOUSE_ID=warehouse-c \
  MONGO_URI=mongodb://localhost:27017/warehouse_c \
  LOGGER_URL=http://$DEVICE2_IP:4000 \
  COORDINATOR_URL=http://$DEVICE2_IP:3001 \
  PREPARE_DELAY_MS=5000 \
  npm run dev"

# ── Start Frontend ────────────────────────────────
echo -e "${CYAN}[4/4] Starting Frontend on port 3000...${NC}"
echo "Waiting 5s for warehouses to initialize..."
sleep 5
open_terminal "Frontend :3000" \
  "cd '$SCRIPT_DIR/frontend/dsfrontend' && npm run dev"

sleep 8
# Open browser
xdg-open http://localhost:3000 2>/dev/null || \
  echo "Open browser manually: http://localhost:3000"

echo ""
echo -e "${GREEN}================================================${NC}"
echo -e "${GREEN}  Device 1 (Ubuntu) services running:${NC}"
echo -e "${GREEN}  Warehouse A → http://$DEVICE1_IP:5001/health${NC}"
echo -e "${GREEN}  Warehouse B → http://$DEVICE1_IP:5002/health${NC}"
echo -e "${GREEN}  Warehouse C → http://$DEVICE1_IP:5003/health${NC}"
echo -e "${GREEN}  Frontend    → http://localhost:3000${NC}"
echo ""
echo -e "${YELLOW}  Connected to Device 2 (Windows):${NC}"
echo -e "${YELLOW}  Logger      → http://$DEVICE2_IP:4000${NC}"
echo -e "${YELLOW}  Coordinator → http://$DEVICE2_IP:3001${NC}"
echo ""
echo -e "${CYAN}  SEED all warehouses:${NC}"
echo -e "${CYAN}  curl -X POST http://localhost:5001/inventory/seed${NC}"
echo -e "${CYAN}  curl -X POST http://localhost:5002/inventory/seed${NC}"
echo -e "${CYAN}  curl -X POST http://localhost:5003/inventory/seed${NC}"
echo -e "${GREEN}================================================${NC}"