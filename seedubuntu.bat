#!/bin/bash
# Seed all 3 warehouses on Device 1 (Ubuntu)

GREEN='\033[0;32m'
NC='\033[0m'

echo "Seeding all warehouses..."

curl -s -X POST http://localhost:5001/inventory/seed > /dev/null && \
  echo -e "  Warehouse A ${GREEN}seeded OK${NC}" || echo "  Warehouse A FAILED"

curl -s -X POST http://localhost:5002/inventory/seed > /dev/null && \
  echo -e "  Warehouse B ${GREEN}seeded OK${NC}" || echo "  Warehouse B FAILED"

curl -s -X POST http://localhost:5003/inventory/seed > /dev/null && \
  echo -e "  Warehouse C ${GREEN}seeded OK${NC}" || echo "  Warehouse C FAILED"

echo ""
echo -e "${GREEN}All warehouses seeded!${NC}"
echo "Open dashboard: http://localhost:3000"