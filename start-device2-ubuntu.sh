#!/bin/bash
# ================================================
# DEVICE 2 — Ubuntu
# Logger, Coordinator, Warehouse C
# ================================================

# Colors for terminal output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

echo -e "${CYAN}================================================${NC}"
echo -e "${CYAN}  DEVICE 2 — Ubuntu${NC}"
echo -e "${CYAN}  Logger, Coordinator, Warehouse C${NC}"
echo -e "${CYAN}================================================${NC}"
echo ""

# ── SET DEVICE 1 IP HERE ─────────────────────────
# Run 'ipconfig' on Device 1 (Windows) to find its IPv4 address
DEVICE1_IP="192.168.1.10"
# ─────────────────────────────────────────────────

# Auto-detect Device 2's own IP on WiFi interface
DEVICE2_IP=$(ip route get 8.8.8.8 2>/dev/null | awk '{print $7; exit}')
if [ -z "$DEVICE2_IP" ]; then
  DEVICE2_IP=$(hostname -I | awk '{print $1}')
fi

echo -e "Device 2 IP: ${GREEN}$DEVICE2_IP${NC}"
echo -e "Device 1 IP: ${YELLOW}$DEVICE1_IP${NC}"
echo ""

# Get the directory where this script lives
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# ── Check Node.js ────────────────────────────────
echo "Checking Node.js..."
if ! command -v node &> /dev/null; then
  echo -e "${RED}ERROR: Node.js not found!${NC}"
  echo "Install with: sudo apt install nodejs npm"
  exit 1
fi
echo -e "  Node.js $(node -v) ${GREEN}OK${NC}"

# ── Check MongoDB ────────────────────────────────
echo "Checking MongoDB..."
if mongosh --eval "db.adminCommand('ping')" --quiet &>/dev/null; then
  echo -e "  MongoDB ${GREEN}OK${NC}"
else
  echo -e "${RED}ERROR: MongoDB is not running!${NC}"
  echo "Start with: sudo systemctl start mongod"
  echo "Or:         sudo service mongod start"
  exit 1
fi
echo ""

# ── Open firewall ports on Ubuntu ───────────────
echo "Opening firewall ports..."
sudo ufw allow 4000/tcp 2>/dev/null && echo "  Port 4000 (Logger) opened" || echo "  ufw not active, skipping"
sudo ufw allow 3001/tcp 2>/dev/null && echo "  Port 3001 (Coordinator) opened"
sudo ufw allow 5003/tcp 2>/dev/null && echo "  Port 5003 (Warehouse C) opened"
echo ""

# ── Start Logger ─────────────────────────────────
echo -e "${CYAN}[1/3] Starting Logger on port 4000...${NC}"
gnome-terminal --title="Logger :4000" -- bash -c "
  cd '$SCRIPT_DIR/logger'
  echo 'Logger Service Starting...'
  npm run dev
  exec bash
" 2>/dev/null || \
xterm -title "Logger :4000" -e "cd '$SCRIPT_DIR/logger' && npm run dev; bash" 2>/dev/null || \
bash -c "cd '$SCRIPT_DIR/logger' && npm run dev &"
sleep 2

# ── Start Warehouse C ────────────────────────────
echo -e "${CYAN}[2/3] Starting Warehouse C on port 5003...${NC}"
gnome-terminal --title="Warehouse-C :5003" -- bash -c "
  cd '$SCRIPT_DIR/warehouse'
  export PORT=5003
  export WAREHOUSE_ID=warehouse-c
  export MONGO_URI=mongodb://localhost:27017/warehouse_c
  export LOGGER_URL=http://localhost:4000
  export COORDINATOR_URL=http://localhost:3001
  export PREPARE_DELAY_MS=5000
  echo 'Warehouse C Starting...'
  npm run dev
  exec bash
" 2>/dev/null || \
xterm -title "Warehouse-C :5003" -e "
  cd '$SCRIPT_DIR/warehouse' &&
  PORT=5003 WAREHOUSE_ID=warehouse-c \
  MONGO_URI=mongodb://localhost:27017/warehouse_c \
  LOGGER_URL=http://localhost:4000 \
  COORDINATOR_URL=http://localhost:3001 \
  PREPARE_DELAY_MS=5000 npm run dev; bash" 2>/dev/null || \
bash -c "cd '$SCRIPT_DIR/warehouse' && PORT=5003 WAREHOUSE_ID=warehouse-c MONGO_URI=mongodb://localhost:27017/warehouse_c LOGGER_URL=http://localhost:4000 COORDINATOR_URL=http://localhost:3001 PREPARE_DELAY_MS=5000 npm run dev &"
sleep 2

# ── Start Coordinator ────────────────────────────
echo -e "${CYAN}[3/3] Starting Coordinator on port 3001...${NC}"
gnome-terminal --title="Coordinator :3001" -- bash -c "
  cd '$SCRIPT_DIR/coordinator'
  export PORT=3001
  export MONGO_URI=mongodb://localhost:27017/coordinator
  export LOGGER_URL=http://localhost:4000
  export PREPARE_TIMEOUT_MS=15000
  export COMMIT_TIMEOUT_MS=15000
  export WAREHOUSE_URLS=http://$DEVICE1_IP:5001,http://$DEVICE1_IP:5002,http://localhost:5003
  echo 'Coordinator Starting...'
  npm run dev
  exec bash
" 2>/dev/null || \
xterm -title "Coordinator :3001" -e "
  cd '$SCRIPT_DIR/coordinator' &&
  PORT=3001 MONGO_URI=mongodb://localhost:27017/coordinator \
  LOGGER_URL=http://localhost:4000 \
  PREPARE_TIMEOUT_MS=15000 COMMIT_TIMEOUT_MS=15000 \
  WAREHOUSE_URLS=http://$DEVICE1_IP:5001,http://$DEVICE1_IP:5002,http://localhost:5003 \
  npm run dev; bash" 2>/dev/null || \
bash -c "cd '$SCRIPT_DIR/coordinator' && PORT=3001 MONGO_URI=mongodb://localhost:27017/coordinator LOGGER_URL=http://localhost:4000 PREPARE_TIMEOUT_MS=15000 COMMIT_TIMEOUT_MS=15000 WAREHOUSE_URLS=http://$DEVICE1_IP:5001,http://$DEVICE1_IP:5002,http://localhost:5003 npm run dev &"

echo ""
echo -e "${GREEN}================================================${NC}"
echo -e "${GREEN}  Device 2 services started!${NC}"
echo -e "${GREEN}  Logger      → http://$DEVICE2_IP:4000/health${NC}"
echo -e "${GREEN}  Coordinator → http://$DEVICE2_IP:3001/health${NC}"
echo -e "${GREEN}  Warehouse C → http://$DEVICE2_IP:5003/health${NC}"
echo ""
echo -e "${YELLOW}  Coordinator knows about:${NC}"
echo -e "${YELLOW}  Warehouse A → http://$DEVICE1_IP:5001 (Device 1)${NC}"
echo -e "${YELLOW}  Warehouse B → http://$DEVICE1_IP:5002 (Device 1)${NC}"
echo -e "${YELLOW}  Warehouse C → http://localhost:5003   (Device 2)${NC}"
echo ""
echo -e "${CYAN}  NOW update Device 1:${NC}"
echo -e "${CYAN}  1. Edit start-device1.bat → set DEVICE2_IP=$DEVICE2_IP${NC}"
echo -e "${CYAN}  2. Edit update-frontend-ip.bat → set DEVICE2_IP=$DEVICE2_IP${NC}"
echo -e "${CYAN}  3. Run update-frontend-ip.bat${NC}"
echo -e "${CYAN}  4. Run start-device1.bat${NC}"
echo ""
echo -e "${CYAN}  SEED Warehouse C:${NC}"
echo -e "${CYAN}  curl -X POST http://localhost:5003/inventory/seed${NC}"
echo -e "${GREEN}================================================${NC}"
