# AWS Deployment Checklist

Use this checklist to ensure you complete all necessary steps for deploying Cohort LMS to AWS.

## Pre-Deployment Checklist

- [ ] **Code is ready**
  - [ ] All features tested locally
  - [ ] No console errors or warnings
  - [ ] Database migrations tested
  - [ ] All environment variables documented

- [ ] **Environment Setup**
  - [ ] `.env.production` file created (from `.env.production.example`)
  - [ ] All required API keys obtained:
    - [ ] NextAuth secret generated (`openssl rand -base64 32`)
    - [ ] Google OAuth credentials (optional)
    - [ ] OpenAI/Anthropic API keys (optional)
    - [ ] AWS credentials for S3
    - [ ] Resend API key for emails
    - [ ] Razorpay credentials for payments

- [ ] **Git Repository**
  - [ ] Code pushed to GitHub/GitLab/Bitbucket
  - [ ] Main branch is stable
  - [ ] `.env.production` is in `.gitignore` (never commit secrets!)

## AWS Account Setup

- [ ] **AWS Account**
  - [ ] AWS account created
  - [ ] Billing alerts configured
  - [ ] IAM user created with appropriate permissions
  - [ ] AWS CLI installed and configured locally

- [ ] **Domain & DNS (Optional but Recommended)**
  - [ ] Domain purchased
  - [ ] Domain transferred to Route 53 OR DNS configured

## Database Setup (RDS)

- [ ] **Create RDS PostgreSQL Database**
  - [ ] Database instance created
  - [ ] Master credentials saved securely
  - [ ] Security group configured
  - [ ] Endpoint URL noted
  - [ ] Initial database created (`lms_tech`)

- [ ] **Database Configuration**
  - [ ] Automated backups enabled
  - [ ] Encryption enabled
  - [ ] Multi-AZ deployment (for production)
  - [ ] Enhanced monitoring enabled

- [ ] **Database Connection**
  - [ ] Can connect to database from local machine (for migrations)
  - [ ] `DATABASE_URL` environment variable updated

- [ ] **Run Migrations**
  - [ ] `npm run db:generate` completed
  - [ ] `npm run db:push` or `npm run db:migrate` completed
  - [ ] `npm run db:seed` completed (optional, for demo data)
  - [ ] Database tables verified

## S3 Setup (File Storage)

- [ ] **Create S3 Bucket**
  - [ ] Bucket created with unique name
  - [ ] Region selected
  - [ ] Public access blocked (use presigned URLs)

- [ ] **Configure S3**
  - [ ] CORS policy configured
  - [ ] Versioning enabled (recommended)
  - [ ] Lifecycle policies configured (optional)

- [ ] **IAM for S3**
  - [ ] IAM user created for S3 access
  - [ ] Access key and secret key generated
  - [ ] S3 bucket policy configured

## Deployment Option: AWS Amplify

- [ ] **Amplify Setup**
  - [ ] Amplify app created
  - [ ] Git repository connected
  - [ ] Build settings configured
  - [ ] All environment variables added to Amplify

- [ ] **Database Connectivity**
  - [ ] RDS security group updated to allow Amplify
  - [ ] OR VPC configured for private access
  - [ ] Database connection tested

- [ ] **Custom Domain (Optional)**
  - [ ] Domain added to Amplify
  - [ ] DNS records configured
  - [ ] SSL certificate validated
  - [ ] Domain accessible

- [ ] **First Deployment**
  - [ ] Manual deployment triggered
  - [ ] Build logs reviewed (no errors)
  - [ ] Application accessible
  - [ ] Login tested
  - [ ] File upload tested

## Deployment Option: EC2 + Docker

- [ ] **EC2 Instance Setup**
  - [ ] EC2 instance launched
  - [ ] Instance type selected (t3.medium or larger)
  - [ ] Security groups configured (22, 80, 443, 3000)
  - [ ] Key pair downloaded and secured
  - [ ] Elastic IP assigned (optional)

- [ ] **Server Configuration**
  - [ ] SSH access verified
  - [ ] System updated (`sudo apt update && upgrade`)
  - [ ] Docker installed
  - [ ] Docker Compose installed
  - [ ] Git installed

- [ ] **Application Setup**
  - [ ] Repository cloned
  - [ ] `.env.production` file uploaded
  - [ ] `next.config.ts` updated with `output: 'standalone'`
  - [ ] Docker image built (`docker build -t cohort-lms .`)
  - [ ] Docker image tested locally

- [ ] **Nginx Configuration**
  - [ ] `nginx.conf` configured
  - [ ] SSL certificate obtained (Let's Encrypt)
  - [ ] SSL auto-renewal configured
  - [ ] Nginx container started

- [ ] **Start Application**
  - [ ] `docker-compose up -d` executed
  - [ ] Logs reviewed (`docker-compose logs -f`)
  - [ ] Application accessible on HTTP
  - [ ] Application accessible on HTTPS

- [ ] **Process Management**
  - [ ] Systemd service created (optional)
  - [ ] Service enabled to start on boot
  - [ ] Auto-restart configured

## Deployment Option: ECS Fargate

- [ ] **ECR Repository**
  - [ ] ECR repository created
  - [ ] Docker image built
  - [ ] Image tagged and pushed to ECR

- [ ] **ECS Cluster**
  - [ ] ECS cluster created (Fargate)
  - [ ] VPC configured

- [ ] **Task Definition**
  - [ ] Task definition created
  - [ ] Container configuration set
  - [ ] Environment variables added
  - [ ] CPU and memory allocated

- [ ] **ECS Service**
  - [ ] Service created
  - [ ] Number of tasks set (2+ for HA)
  - [ ] Load balancer configured
  - [ ] Auto-scaling configured

- [ ] **Load Balancer**
  - [ ] Application Load Balancer created
  - [ ] Target group configured
  - [ ] Health checks configured
  - [ ] SSL certificate attached (ACM)

## Post-Deployment

- [ ] **Testing**
  - [ ] Application accessible via domain/IP
  - [ ] HTTPS working (no certificate errors)
  - [ ] All user roles can login
  - [ ] File uploads working (S3)
  - [ ] Email notifications working (Resend)
  - [ ] Database queries working
  - [ ] AI features working (if enabled)
  - [ ] Payment flow working (if enabled)

- [ ] **Security**
  - [ ] Security groups reviewed and minimized
  - [ ] SSL/TLS enabled
  - [ ] Database not publicly accessible
  - [ ] Secrets stored securely (not in code)
  - [ ] AWS WAF configured (optional)
  - [ ] CloudTrail enabled

- [ ] **Monitoring**
  - [ ] CloudWatch alarms configured
  - [ ] Container Insights enabled (ECS)
  - [ ] Log groups created and monitored
  - [ ] Billing alerts configured
  - [ ] Uptime monitoring (optional: UptimeRobot, Pingdom)

- [ ] **Backups**
  - [ ] RDS automated backups verified
  - [ ] Manual RDS snapshot created
  - [ ] S3 versioning enabled
  - [ ] Backup retention policy configured

- [ ] **CI/CD Pipeline**
  - [ ] GitHub Actions workflow created
  - [ ] AWS credentials added to GitHub Secrets
  - [ ] Pipeline tested with a commit
  - [ ] Auto-deployment verified

- [ ] **Documentation**
  - [ ] Deployment documented
  - [ ] Credentials stored securely (password manager)
  - [ ] Team members have access
  - [ ] Runbook created for common issues

## Ongoing Maintenance

- [ ] **Weekly**
  - [ ] Review CloudWatch metrics
  - [ ] Check application logs for errors
  - [ ] Monitor costs in AWS Billing

- [ ] **Monthly**
  - [ ] Review and optimize AWS costs
  - [ ] Update dependencies (`npm update`)
  - [ ] Review security advisories
  - [ ] Test backup restoration

- [ ] **Quarterly**
  - [ ] Update Node.js version (if needed)
  - [ ] Review and update SSL certificates
  - [ ] Performance audit
  - [ ] Security audit

## Rollback Plan

In case of deployment failure:

1. **Amplify**: Redeploy previous version from console
2. **EC2**:
   ```bash
   docker-compose down
   git checkout <previous-commit>
   docker-compose build
   docker-compose up -d
   ```
3. **ECS**: Update service to use previous task definition revision
4. **Database**: Restore from RDS snapshot if needed

## Support Contacts

- AWS Support: https://console.aws.amazon.com/support
- Next.js: https://nextjs.org/docs
- Prisma: https://www.prisma.io/docs

---

## Quick Commands Reference

```bash
# Build Docker image
docker build -t cohort-lms .

# Test locally
docker run -p 3000:3000 --env-file .env.production cohort-lms

# Push to ECR
aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin <account>.dkr.ecr.us-east-1.amazonaws.com
docker tag cohort-lms:latest <account>.dkr.ecr.us-east-1.amazonaws.com/cohort-lms:latest
docker push <account>.dkr.ecr.us-east-1.amazonaws.com/cohort-lms:latest

# Deploy to EC2
ssh -i key.pem ubuntu@<ec2-ip>
cd cohort-lms
git pull
docker-compose down && docker-compose up -d --build

# Run migrations
npx prisma migrate deploy

# Check logs
docker-compose logs -f app
aws logs tail /ecs/cohort-lms --follow
```

---

**Note**: This checklist is comprehensive but may need adjustment based on your specific requirements. Always test in a staging environment before deploying to production!
