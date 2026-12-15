# AWS Deployment Guide for Cohort LMS

This guide provides step-by-step instructions to deploy the Cohort LMS application on AWS using a production-ready architecture.

## Architecture Overview

The deployment will use:
- **AWS Amplify** or **EC2 + Docker** for Next.js application hosting
- **Amazon RDS PostgreSQL** for the database
- **Amazon S3** for file storage (already configured)
- **Amazon CloudFront** (optional) for CDN
- **AWS Certificate Manager** for SSL/TLS
- **Route 53** for DNS management

## Prerequisites

- AWS Account with appropriate permissions
- AWS CLI installed locally
- Domain name (optional but recommended)
- Git repository (GitHub, GitLab, or Bitbucket)

---

## Option 1: Deploy with AWS Amplify (Recommended for Quick Setup)

### Step 1: Prepare Your Application

1. **Push code to Git repository**
   ```bash
   git add .
   git commit -m "Prepare for AWS deployment"
   git push origin main
   ```

2. **Create production environment variables file**
   - Create `.env.production` file with all required variables
   - Do NOT commit this file to Git

### Step 2: Set Up Amazon RDS PostgreSQL Database

1. **Go to AWS Console > RDS**
   - Click "Create database"
   - Choose "PostgreSQL"
   - Select "Production" template

2. **Configure Database Settings**
   ```
   DB Instance Identifier: cohort-lms-db
   Master Username: lmsadmin
   Master Password: <create-strong-password>
   DB Instance Class: db.t3.medium (adjust based on needs)
   Storage: 100 GB GP3 (auto-scaling enabled)
   ```

3. **Configure Connectivity**
   - VPC: Create new VPC or use default
   - Public access: No (for security)
   - VPC Security Group: Create new (cohort-lms-db-sg)
   - Availability Zone: No preference

4. **Additional Configuration**
   - Initial database name: `lms_tech`
   - Enable automated backups (retention: 7 days)
   - Enable encryption
   - Enable Enhanced monitoring

5. **Click "Create Database"**
   - Wait 5-10 minutes for database to be available
   - Note down the endpoint URL

6. **Configure Security Group**
   - Go to EC2 > Security Groups
   - Find `cohort-lms-db-sg`
   - Add inbound rule:
     - Type: PostgreSQL
     - Port: 5432
     - Source: Custom (we'll update this after creating Amplify app)

### Step 3: Set Up AWS Amplify

1. **Go to AWS Console > AWS Amplify**
   - Click "Get Started" under "Amplify Hosting"
   - Choose your Git provider (GitHub/GitLab/Bitbucket)
   - Authorize AWS Amplify to access your repository

2. **Select Repository and Branch**
   - Repository: cohort-lms
   - Branch: main
   - Click "Next"

3. **Configure Build Settings**

   Amplify will auto-detect Next.js. Update the build settings:

   ```yaml
   version: 1
   frontend:
     phases:
       preBuild:
         commands:
           - npm ci
       build:
         commands:
           - npm run build
     artifacts:
       baseDirectory: .next
       files:
         - '**/*'
     cache:
       paths:
         - node_modules/**/*
         - .next/cache/**/*
   ```

4. **Configure Environment Variables**

   Click "Advanced settings" and add these environment variables:

   ```
   DATABASE_URL=postgresql://lmsadmin:<password>@<rds-endpoint>:5432/lms_tech
   NEXTAUTH_URL=https://<your-app>.amplifyapp.com
   NEXTAUTH_SECRET=<generate-with-openssl-rand-base64-32>

   # Optional but recommended
   GOOGLE_CLIENT_ID=<your-google-client-id>
   GOOGLE_CLIENT_SECRET=<your-google-client-secret>
   OPENAI_API_KEY=<your-openai-key>
   ANTHROPIC_API_KEY=<your-anthropic-key>

   # AWS S3 (already configured in .env)
   AWS_ACCESS_KEY_ID=<your-access-key>
   AWS_SECRET_ACCESS_KEY=<your-secret-key>
   AWS_REGION=<your-region>
   AWS_S3_BUCKET=<your-bucket-name>

   # Email (Resend)
   RESEND_API_KEY=<your-resend-key>

   # Payment (Razorpay)
   RAZORPAY_KEY_ID=<your-razorpay-key-id>
   RAZORPAY_KEY_SECRET=<your-razorpay-secret>
   ```

5. **Review and Deploy**
   - Review settings
   - Click "Save and Deploy"
   - Wait for deployment (5-10 minutes)

### Step 4: Update Database Security Group

1. **Get Amplify App IP Range**
   - Amplify uses dynamic IPs, so we need to allow CIDR range or use NAT Gateway

2. **Option A: Use AWS PrivateLink (Recommended)**
   - This requires VPC setup and is more complex but more secure
   - Follow AWS documentation for RDS with Amplify

3. **Option B: Allow Amplify IP Range (Less Secure)**
   - Find Amplify IP ranges for your region
   - Update RDS security group inbound rules
   - Add CIDR blocks for Amplify in your region

4. **Option C: Make RDS Publicly Accessible (NOT Recommended for Production)**
   - Only for testing purposes
   - Modify DB instance > Connectivity > Public access: Yes
   - Update security group to allow your IP only

### Step 5: Run Database Migrations

1. **From Local Machine with Database Access**
   ```bash
   # Set production database URL
   export DATABASE_URL="postgresql://lmsadmin:<password>@<rds-endpoint>:5432/lms_tech"

   # Generate Prisma client
   npm run db:generate

   # Push schema to database
   npm run db:push

   # Or run migrations
   npm run db:migrate

   # Seed initial data (optional)
   npm run db:seed
   ```

2. **Verify Database**
   ```bash
   # Connect to RDS via psql
   psql "postgresql://lmsadmin:<password>@<rds-endpoint>:5432/lms_tech"

   # List tables
   \dt
   ```

### Step 6: Configure Custom Domain (Optional)

1. **In Amplify Console**
   - Go to "Domain management"
   - Click "Add domain"
   - Enter your domain name (e.g., example.com)

2. **Configure DNS**
   - If using Route 53: Amplify auto-configures
   - If using other DNS: Add CNAME records as shown

3. **Wait for SSL Certificate**
   - AWS Certificate Manager automatically provisions SSL
   - Wait for DNS validation (few minutes to hours)

### Step 7: Test Your Application

1. **Access Application**
   - Go to `https://<your-app>.amplifyapp.com`
   - Or your custom domain

2. **Verify Functionality**
   - Test login with seeded credentials
   - Upload a file (test S3 integration)
   - Create a test user
   - Check email notifications

---

## Option 2: Deploy with EC2 + Docker (More Control)

### Step 1: Set Up RDS Database

Follow the same RDS setup steps from Option 1, Step 2.

### Step 2: Create EC2 Instance

1. **Go to AWS Console > EC2**
   - Click "Launch Instance"

2. **Configure Instance**
   ```
   Name: cohort-lms-app
   AMI: Ubuntu Server 22.04 LTS
   Instance Type: t3.medium (or larger for production)
   Key pair: Create new or select existing
   ```

3. **Network Settings**
   - VPC: Same VPC as RDS
   - Auto-assign public IP: Enable
   - Security Group: Create new
     - SSH (22): Your IP
     - HTTP (80): 0.0.0.0/0
     - HTTPS (443): 0.0.0.0/0
     - Custom TCP (3000): 0.0.0.0/0 (temporary, we'll use Nginx)

4. **Storage**
   - 30 GB GP3 or more

5. **Launch Instance**

### Step 3: Install Docker and Docker Compose

1. **Connect to EC2**
   ```bash
   ssh -i your-key.pem ubuntu@<ec2-public-ip>
   ```

2. **Update System**
   ```bash
   sudo apt update && sudo apt upgrade -y
   ```

3. **Install Docker**
   ```bash
   # Install Docker
   curl -fsSL https://get.docker.com -o get-docker.sh
   sudo sh get-docker.sh

   # Add user to docker group
   sudo usermod -aG docker ubuntu

   # Log out and back in for group changes
   exit
   ssh -i your-key.pem ubuntu@<ec2-public-ip>
   ```

4. **Install Docker Compose**
   ```bash
   sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
   sudo chmod +x /usr/local/bin/docker-compose
   ```

5. **Verify Installation**
   ```bash
   docker --version
   docker-compose --version
   ```

### Step 4: Set Up Application

1. **Clone Repository**
   ```bash
   git clone <your-repo-url> cohort-lms
   cd cohort-lms
   ```

2. **Create Environment File**
   ```bash
   nano .env.production
   ```

   Add all environment variables (see Option 1, Step 3, #4 for list)

3. **Create Dockerfile**
   ```bash
   nano Dockerfile
   ```

   ```dockerfile
   # Dockerfile
   FROM node:18-alpine AS base

   # Install dependencies only when needed
   FROM base AS deps
   RUN apk add --no-cache libc6-compat
   WORKDIR /app

   # Install dependencies based on the preferred package manager
   COPY package.json package-lock.json* ./
   RUN npm ci

   # Rebuild the source code only when needed
   FROM base AS builder
   WORKDIR /app
   COPY --from=deps /app/node_modules ./node_modules
   COPY . .

   # Generate Prisma Client
   RUN npx prisma generate

   # Build Next.js
   ENV NEXT_TELEMETRY_DISABLED 1
   RUN npm run build

   # Production image, copy all the files and run next
   FROM base AS runner
   WORKDIR /app

   ENV NODE_ENV production
   ENV NEXT_TELEMETRY_DISABLED 1

   RUN addgroup --system --gid 1001 nodejs
   RUN adduser --system --uid 1001 nextjs

   COPY --from=builder /app/public ./public

   # Set the correct permission for prerender cache
   RUN mkdir .next
   RUN chown nextjs:nodejs .next

   # Automatically leverage output traces to reduce image size
   COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
   COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

   USER nextjs

   EXPOSE 3000

   ENV PORT 3000
   ENV HOSTNAME "0.0.0.0"

   CMD ["node", "server.js"]
   ```

4. **Update next.config.ts**
   ```bash
   nano next.config.ts
   ```

   Add `output: 'standalone'` to the config:
   ```typescript
   const nextConfig: NextConfig = {
     output: 'standalone',
     // ... other config
   };
   ```

5. **Create docker-compose.yml**
   ```bash
   nano docker-compose.yml
   ```

   ```yaml
   version: '3.8'

   services:
     app:
       build: .
       ports:
         - "3000:3000"
       env_file:
         - .env.production
       restart: unless-stopped
       depends_on:
         - db-check
       networks:
         - lms-network

     # Optional: Nginx reverse proxy
     nginx:
       image: nginx:alpine
       ports:
         - "80:80"
         - "443:443"
       volumes:
         - ./nginx.conf:/etc/nginx/nginx.conf
         - ./ssl:/etc/nginx/ssl
       depends_on:
         - app
       restart: unless-stopped
       networks:
         - lms-network

     # Database connection check
     db-check:
       image: postgres:15
       command: pg_isready -h <rds-endpoint> -p 5432 -U lmsadmin
       environment:
         - PGPASSWORD=<your-db-password>
       networks:
         - lms-network

   networks:
     lms-network:
       driver: bridge
   ```

6. **Create Nginx Configuration**
   ```bash
   nano nginx.conf
   ```

   ```nginx
   events {
       worker_connections 1024;
   }

   http {
       upstream app {
           server app:3000;
       }

       server {
           listen 80;
           server_name <your-domain-or-ip>;

           location / {
               proxy_pass http://app;
               proxy_http_version 1.1;
               proxy_set_header Upgrade $http_upgrade;
               proxy_set_header Connection 'upgrade';
               proxy_set_header Host $host;
               proxy_cache_bypass $http_upgrade;
               proxy_set_header X-Real-IP $remote_addr;
               proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
               proxy_set_header X-Forwarded-Proto $scheme;
           }
       }
   }
   ```

### Step 5: Build and Run

1. **Build Docker Image**
   ```bash
   docker-compose build
   ```

2. **Run Database Migrations**
   ```bash
   # First, make sure .env.production has correct DATABASE_URL
   docker-compose run --rm app npx prisma migrate deploy
   ```

3. **Start Application**
   ```bash
   docker-compose up -d
   ```

4. **Check Logs**
   ```bash
   docker-compose logs -f app
   ```

5. **Seed Database (Optional)**
   ```bash
   docker-compose run --rm app npm run db:seed
   ```

### Step 6: Set Up SSL with Let's Encrypt

1. **Install Certbot**
   ```bash
   sudo apt install certbot python3-certbot-nginx -y
   ```

2. **Stop Nginx Container**
   ```bash
   docker-compose stop nginx
   ```

3. **Get SSL Certificate**
   ```bash
   sudo certbot certonly --standalone -d yourdomain.com -d www.yourdomain.com
   ```

4. **Update Nginx Config**
   ```bash
   nano nginx.conf
   ```

   Add SSL configuration:
   ```nginx
   server {
       listen 443 ssl;
       server_name yourdomain.com;

       ssl_certificate /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
       ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;

       location / {
           proxy_pass http://app;
           # ... same proxy settings
       }
   }

   server {
       listen 80;
       server_name yourdomain.com;
       return 301 https://$server_name$request_uri;
   }
   ```

5. **Update docker-compose.yml to mount SSL certs**
   ```yaml
   nginx:
     volumes:
       - /etc/letsencrypt:/etc/letsencrypt:ro
   ```

6. **Restart Services**
   ```bash
   docker-compose up -d
   ```

### Step 7: Set Up Auto-Renewal for SSL

1. **Test Renewal**
   ```bash
   sudo certbot renew --dry-run
   ```

2. **Create Renewal Hook**
   ```bash
   sudo nano /etc/letsencrypt/renewal-hooks/deploy/reload-nginx.sh
   ```

   ```bash
   #!/bin/bash
   cd /home/ubuntu/cohort-lms
   docker-compose restart nginx
   ```

   ```bash
   sudo chmod +x /etc/letsencrypt/renewal-hooks/deploy/reload-nginx.sh
   ```

### Step 8: Set Up Process Manager (PM2 Alternative)

For better process management, create a systemd service:

```bash
sudo nano /etc/systemd/system/cohort-lms.service
```

```ini
[Unit]
Description=Cohort LMS Application
Requires=docker.service
After=docker.service

[Service]
Type=oneshot
RemainAfterExit=yes
WorkingDirectory=/home/ubuntu/cohort-lms
ExecStart=/usr/local/bin/docker-compose up -d
ExecStop=/usr/local/bin/docker-compose down
User=ubuntu

[Install]
WantedBy=multi-user.target
```

Enable and start:
```bash
sudo systemctl enable cohort-lms
sudo systemctl start cohort-lms
```

---

## Option 3: Deploy with AWS ECS (Container Service)

### Step 1: Prepare Docker Image

1. **Create ECR Repository**
   ```bash
   aws ecr create-repository --repository-name cohort-lms
   ```

2. **Build and Push Image**
   ```bash
   # Login to ECR
   aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin <account-id>.dkr.ecr.us-east-1.amazonaws.com

   # Build image
   docker build -t cohort-lms .

   # Tag image
   docker tag cohort-lms:latest <account-id>.dkr.ecr.us-east-1.amazonaws.com/cohort-lms:latest

   # Push image
   docker push <account-id>.dkr.ecr.us-east-1.amazonaws.com/cohort-lms:latest
   ```

### Step 2: Set Up ECS Cluster

1. **Go to AWS Console > ECS**
   - Click "Create Cluster"
   - Cluster name: cohort-lms-cluster
   - Infrastructure: AWS Fargate
   - Click "Create"

### Step 3: Create Task Definition

1. **Create Task Definition**
   - Family: cohort-lms-task
   - Launch type: Fargate
   - CPU: 1 vCPU
   - Memory: 2 GB

2. **Add Container**
   ```
   Container name: cohort-lms-app
   Image URI: <account-id>.dkr.ecr.us-east-1.amazonaws.com/cohort-lms:latest
   Port mappings: 3000 TCP
   Environment variables: Add all from .env
   ```

3. **Create Task Definition**

### Step 4: Create ECS Service

1. **Create Service**
   - Cluster: cohort-lms-cluster
   - Launch type: Fargate
   - Task Definition: cohort-lms-task
   - Service name: cohort-lms-service
   - Number of tasks: 2 (for high availability)

2. **Configure Networking**
   - VPC: Same as RDS
   - Subnets: Select 2+ subnets
   - Security group: Allow port 3000

3. **Load Balancer**
   - Type: Application Load Balancer
   - Create new ALB
   - Target group: Create new
   - Health check path: /api/auth/session

4. **Create Service**

### Step 5: Configure Auto Scaling

1. **In ECS Service**
   - Go to "Auto Scaling"
   - Minimum tasks: 2
   - Maximum tasks: 10
   - Target tracking: CPU utilization 70%

---

## Post-Deployment Tasks

### 1. Set Up CloudWatch Monitoring

1. **Enable Container Insights (for ECS)**
   ```bash
   aws ecs update-cluster-settings --cluster cohort-lms-cluster --settings name=containerInsights,value=enabled
   ```

2. **Create CloudWatch Alarms**
   - High CPU usage
   - High memory usage
   - Error rate
   - Database connections

### 2. Set Up Backups

1. **RDS Automated Backups**
   - Already configured in RDS setup
   - Retention: 7-30 days

2. **S3 Versioning**
   ```bash
   aws s3api put-bucket-versioning --bucket your-bucket-name --versioning-configuration Status=Enabled
   ```

3. **Database Manual Backup**
   ```bash
   # Create snapshot
   aws rds create-db-snapshot --db-instance-identifier cohort-lms-db --db-snapshot-identifier cohort-lms-backup-$(date +%Y%m%d)
   ```

### 3. Set Up CI/CD Pipeline

**Option A: GitHub Actions with Amplify**

Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy to AWS Amplify

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: 18
      - run: npm ci
      - run: npm run build
      - run: npm test
      # Amplify auto-deploys on git push
```

**Option B: GitHub Actions with ECR/ECS**

```yaml
name: Deploy to AWS ECS

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3

      - name: Configure AWS credentials
        uses: aws-actions/configure-aws-credentials@v1
        with:
          aws-access-key-id: ${{ secrets.AWS_ACCESS_KEY_ID }}
          aws-secret-access-key: ${{ secrets.AWS_SECRET_ACCESS_KEY }}
          aws-region: us-east-1

      - name: Login to Amazon ECR
        id: login-ecr
        uses: aws-actions/amazon-ecr-login@v1

      - name: Build and push image
        env:
          ECR_REGISTRY: ${{ steps.login-ecr.outputs.registry }}
          ECR_REPOSITORY: cohort-lms
          IMAGE_TAG: ${{ github.sha }}
        run: |
          docker build -t $ECR_REGISTRY/$ECR_REPOSITORY:$IMAGE_TAG .
          docker push $ECR_REGISTRY/$ECR_REPOSITORY:$IMAGE_TAG

      - name: Deploy to ECS
        run: |
          aws ecs update-service --cluster cohort-lms-cluster --service cohort-lms-service --force-new-deployment
```

### 4. Security Hardening

1. **Enable AWS WAF** (for ECS/ALB)
   - Protect against SQL injection
   - Rate limiting
   - Geographic restrictions

2. **Enable AWS Secrets Manager**
   - Store sensitive credentials
   - Rotate secrets automatically

3. **Update Security Groups**
   - Minimize open ports
   - Use VPC for RDS
   - Enable VPN for SSH access

4. **Enable CloudTrail**
   - Audit all AWS API calls
   - Store logs in S3

### 5. Performance Optimization

1. **Enable CloudFront CDN**
   ```bash
   # Create CloudFront distribution
   aws cloudfront create-distribution --distribution-config file://cloudfront-config.json
   ```

2. **Configure Next.js Image Optimization**
   - Use Next.js Image component
   - Configure S3 as image source

3. **Database Optimization**
   - Enable read replicas for read-heavy workloads
   - Use connection pooling (Prisma already configured)
   - Monitor slow queries

---

## Cost Estimation (Monthly)

### Option 1: AWS Amplify
- Amplify Hosting: $15-50 (based on traffic)
- RDS db.t3.medium: $60-80
- S3 Storage: $5-20
- Data Transfer: $10-50
- **Total: ~$90-200/month**

### Option 2: EC2 + Docker
- EC2 t3.medium: $30-40
- RDS db.t3.medium: $60-80
- S3 Storage: $5-20
- Elastic IP: $3.60
- Data Transfer: $10-50
- **Total: ~$110-190/month**

### Option 3: ECS Fargate
- ECS Fargate (2 tasks): $60-100
- ALB: $20
- RDS db.t3.medium: $60-80
- S3 Storage: $5-20
- Data Transfer: $10-50
- **Total: ~$155-270/month**

---

## Troubleshooting

### Database Connection Issues
```bash
# Test connection from EC2/local
psql "postgresql://lmsadmin:password@<rds-endpoint>:5432/lms_tech"

# Check security groups
aws ec2 describe-security-groups --group-ids <sg-id>
```

### Application Not Starting
```bash
# Check logs (EC2)
docker-compose logs -f app

# Check logs (ECS)
aws ecs describe-tasks --cluster cohort-lms-cluster --tasks <task-id>

# Check logs (Amplify)
# View in Amplify Console > App > Build logs
```

### High Memory Usage
```bash
# Increase EC2/ECS task memory
# Or optimize Next.js build
# Check for memory leaks
```

### SSL Certificate Issues
```bash
# Renew certificate
sudo certbot renew

# Check certificate expiry
sudo certbot certificates
```

---

## Maintenance

### Regular Tasks
1. **Weekly**: Check CloudWatch metrics
2. **Monthly**: Review and optimize costs
3. **Quarterly**: Update dependencies
4. **Yearly**: Renew SSL certificates (auto-renewal should handle this)

### Updates
```bash
# Pull latest code
git pull origin main

# Rebuild and restart (EC2)
docker-compose down
docker-compose build
docker-compose up -d

# For ECS: Push new image and update service
# For Amplify: Automatic on git push
```

---

## Additional Resources

- [AWS Amplify Documentation](https://docs.amplify.aws/)
- [AWS ECS Documentation](https://docs.aws.amazon.com/ecs/)
- [Next.js Deployment](https://nextjs.org/docs/deployment)
- [Prisma Production Best Practices](https://www.prisma.io/docs/guides/performance-and-optimization/connection-management)
- [AWS Well-Architected Framework](https://aws.amazon.com/architecture/well-architected/)

---

## Support

For issues specific to:
- Cohort LMS application: Check CLAUDE.md and README.md
- AWS services: AWS Support or AWS Documentation
- Next.js: Next.js Documentation
- Prisma: Prisma Documentation
