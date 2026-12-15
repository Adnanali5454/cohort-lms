#!/bin/bash
# Cohort LMS - EC2 Setup Script
# Run this on a fresh Ubuntu 24.04 EC2 instance
# Usage: bash setup.sh

set -e

echo "=== Cohort LMS Server Setup ==="

# Update system
echo "[1/4] Updating system..."
sudo apt-get update -y && sudo apt-get upgrade -y

# Install Docker
echo "[2/4] Installing Docker..."
sudo apt-get install -y ca-certificates curl
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "$VERSION_CODENAME") stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
sudo apt-get update -y
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-compose-plugin

# Add current user to docker group
sudo usermod -aG docker $USER

# Configure firewall
echo "[3/4] Configuring firewall..."
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw --force enable

echo "[4/4] Setup complete!"
echo ""
echo "=== NEXT STEPS ==="
echo "1. Log out and back in (for docker group to take effect):"
echo "   exit"
echo "   ssh -i your-key.pem ubuntu@your-ip"
echo ""
echo "2. Clone your repo:"
echo "   git clone <your-repo-url> cohort-lms"
echo "   cd cohort-lms"
echo ""
echo "3. Create .env.production (copy from the template below)"
echo ""
echo "4. Start everything:"
echo "   DOMAIN=yourdomain.com DB_PASSWORD=your-secure-password docker compose up -d --build"
echo ""
echo "5. Run database migrations:"
echo "   docker compose exec app npx prisma migrate deploy"
echo ""
echo "6. (Optional) Seed demo data:"
echo "   docker compose exec app npx prisma db seed"
