#!/bin/bash

# Cohort LMS - AWS Deployment Helper Script
# This script helps automate common deployment tasks

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Functions
print_success() {
    echo -e "${GREEN}✓ $1${NC}"
}

print_error() {
    echo -e "${RED}✗ $1${NC}"
}

print_info() {
    echo -e "${YELLOW}ℹ $1${NC}"
}

# Check if .env.production exists
check_env_file() {
    if [ ! -f .env.production ]; then
        print_error ".env.production file not found!"
        print_info "Copy .env.production.example to .env.production and fill in the values"
        exit 1
    fi
    print_success ".env.production file found"
}

# Build Docker image
build_docker() {
    print_info "Building Docker image..."
    docker build -t cohort-lms:latest .
    print_success "Docker image built successfully"
}

# Test Docker image locally
test_docker() {
    print_info "Testing Docker image locally..."
    docker run -p 3000:3000 --env-file .env.production cohort-lms:latest &
    DOCKER_PID=$!

    sleep 10

    if curl -f http://localhost:3000/api/auth/session > /dev/null 2>&1; then
        print_success "Docker container is running and responding"
        docker stop $DOCKER_PID
    else
        print_error "Docker container is not responding"
        docker stop $DOCKER_PID
        exit 1
    fi
}

# Push to ECR
push_to_ecr() {
    print_info "Pushing to AWS ECR..."

    read -p "Enter your AWS Account ID: " AWS_ACCOUNT_ID
    read -p "Enter your AWS Region (default: us-east-1): " AWS_REGION
    AWS_REGION=${AWS_REGION:-us-east-1}

    # Login to ECR
    aws ecr get-login-password --region $AWS_REGION | docker login --username AWS --password-stdin $AWS_ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com

    # Tag image
    docker tag cohort-lms:latest $AWS_ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com/cohort-lms:latest
    docker tag cohort-lms:latest $AWS_ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com/cohort-lms:$(git rev-parse --short HEAD)

    # Push image
    docker push $AWS_ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com/cohort-lms:latest
    docker push $AWS_ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com/cohort-lms:$(git rev-parse --short HEAD)

    print_success "Image pushed to ECR"
}

# Run database migrations
run_migrations() {
    print_info "Running database migrations..."

    if [ -f .env.production ]; then
        source .env.production
        npx prisma migrate deploy
        print_success "Migrations completed"
    else
        print_error ".env.production not found"
        exit 1
    fi
}

# Deploy to EC2
deploy_to_ec2() {
    print_info "Deploying to EC2..."

    read -p "Enter EC2 instance IP or hostname: " EC2_HOST
    read -p "Enter path to SSH key: " SSH_KEY

    # Copy files to EC2
    scp -i $SSH_KEY .env.production ubuntu@$EC2_HOST:~/cohort-lms/.env.production
    scp -i $SSH_KEY docker-compose.yml ubuntu@$EC2_HOST:~/cohort-lms/docker-compose.yml

    # SSH and deploy
    ssh -i $SSH_KEY ubuntu@$EC2_HOST << 'EOF'
        cd ~/cohort-lms
        git pull origin main
        docker-compose down
        docker-compose build
        docker-compose up -d
        docker-compose logs -f
EOF

    print_success "Deployed to EC2"
}

# Main menu
show_menu() {
    echo ""
    echo "====================================="
    echo "   Cohort LMS - Deployment Helper"
    echo "====================================="
    echo "1. Check environment file"
    echo "2. Build Docker image"
    echo "3. Test Docker image locally"
    echo "4. Push to AWS ECR"
    echo "5. Run database migrations"
    echo "6. Deploy to EC2"
    echo "7. Full deployment (build + push + deploy)"
    echo "0. Exit"
    echo "====================================="
    read -p "Select an option: " choice

    case $choice in
        1) check_env_file ;;
        2) build_docker ;;
        3) test_docker ;;
        4) push_to_ecr ;;
        5) run_migrations ;;
        6) deploy_to_ec2 ;;
        7)
            check_env_file
            build_docker
            test_docker
            push_to_ecr
            run_migrations
            deploy_to_ec2
            ;;
        0) exit 0 ;;
        *) print_error "Invalid option" ;;
    esac

    show_menu
}

# Start the script
clear
show_menu
