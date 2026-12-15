# Quick Deploy Guide - TL;DR

If you're experienced with AWS and want the fastest path to production, follow this guide.

## Fastest Option: AWS Amplify (10 minutes)

### 1. Create RDS Database
```bash
# Via AWS Console
- Service: RDS > Create Database
- Engine: PostgreSQL 15
- Template: Production
- Instance: db.t3.medium
- Storage: 100GB
- Public access: No
- Database name: lms_tech
```

### 2. Deploy to Amplify
```bash
# Push code to GitHub
git add .
git commit -m "Ready for deployment"
git push origin main

# Via AWS Console
- Service: Amplify > New App
- Connect GitHub repo
- Add environment variables (see below)
- Deploy
```

### 3. Environment Variables for Amplify
```
DATABASE_URL=postgresql://user:pass@rds-endpoint:5432/lms_tech
NEXTAUTH_URL=https://yourdomain.com
NEXTAUTH_SECRET=<openssl rand -base64 32>
AWS_ACCESS_KEY_ID=your_key
AWS_SECRET_ACCESS_KEY=your_secret
AWS_REGION=us-east-1
AWS_S3_BUCKET=your-bucket
```

### 4. Run Migrations
```bash
# From local machine
export DATABASE_URL="postgresql://user:pass@rds-endpoint:5432/lms_tech"
npx prisma migrate deploy
npm run db:seed
```

**Done!** Your app is live at `https://yourapp.amplifyapp.com`

---

## EC2 Option (30 minutes)

### 1. Launch EC2 + RDS
```bash
# EC2: Ubuntu 22.04, t3.medium, 30GB
# RDS: Same as Amplify option above
```

### 2. Setup Server
```bash
# SSH to EC2
ssh -i key.pem ubuntu@<ec2-ip>

# Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh
sudo usermod -aG docker ubuntu

# Install Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose

# Clone repo
git clone <your-repo> cohort-lms
cd cohort-lms
```

### 3. Configure & Deploy
```bash
# Create .env.production
nano .env.production
# (paste environment variables)

# Deploy
docker-compose build
docker-compose up -d

# Setup SSL (Let's Encrypt)
sudo apt install certbot -y
sudo certbot certonly --standalone -d yourdomain.com
# Update nginx.conf with SSL paths
docker-compose restart nginx
```

### 4. Run Migrations
```bash
docker-compose exec app npx prisma migrate deploy
docker-compose exec app npm run db:seed
```

**Done!** Access at `https://yourdomain.com`

---

## One-Command Deploy (Using Helper Script)

```bash
# Make script executable
chmod +x deploy.sh

# Run deployment wizard
./deploy.sh
# Select option 7: Full deployment

# Or manual steps
./deploy.sh  # Select 1: Check env file
./deploy.sh  # Select 2: Build Docker
./deploy.sh  # Select 3: Test locally
./deploy.sh  # Select 4: Push to ECR
./deploy.sh  # Select 5: Run migrations
./deploy.sh  # Select 6: Deploy to EC2
```

---

## Cost Estimates

| Service | Monthly Cost | Notes |
|---------|--------------|-------|
| **Amplify** | $15-50 | Easiest, auto-scaling |
| **EC2 t3.medium** | $30-40 | More control |
| **RDS db.t3.medium** | $60-80 | Both options |
| **S3** | $5-20 | File storage |
| **Total** | **$90-200** | Varies by traffic |

---

## Troubleshooting

### App won't start
```bash
# Check logs
docker-compose logs -f app  # EC2
# Or check Amplify build logs in console

# Common issue: Database connection
# Fix: Update RDS security group to allow app IP
```

### Database connection failed
```bash
# Test connection
psql "postgresql://user:pass@rds-endpoint:5432/lms_tech"

# Fix security group
# RDS SG > Inbound rules > Add PostgreSQL (5432) from app IP/SG
```

### SSL certificate errors
```bash
# Renew Let's Encrypt
sudo certbot renew

# Check expiry
sudo certbot certificates
```

---

## Essential AWS Resources

1. **RDS Database** - PostgreSQL 15
2. **S3 Bucket** - File storage (already configured if you have AWS credentials)
3. **Amplify/EC2** - Application hosting
4. **Route 53** - DNS (optional)
5. **ACM** - SSL certificate (auto with Amplify)

---

## After Deployment

✅ **Test everything:**
- Login with demo credentials
- Upload a file
- Create a course
- Send a notification

✅ **Set up monitoring:**
- CloudWatch alarms
- Billing alerts

✅ **Enable backups:**
- RDS auto-backups (enabled by default)
- S3 versioning

---

## Need Help?

- 📘 Full guide: `AWS_DEPLOYMENT_GUIDE.md`
- ✅ Detailed checklist: `DEPLOYMENT_CHECKLIST.md`
- 📝 Project docs: `CLAUDE.md` and `README.md`

---

**Pro Tip:** Start with Amplify for fastest deployment, migrate to EC2/ECS later if you need more control.
