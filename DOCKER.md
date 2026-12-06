# THE AREA BOYS - Docker Guide (Updated)

## Overview

This guide provides comprehensive instructions for deploying THE AREA BOYS platform using Docker. 
**This version uses Upstash Redis for data storage and Vercel Blob for file storage instead of PostgreSQL.**

## Prerequisites

- Docker installed on your system
- Docker Compose v2+ installed
- Domain name configured (for production)
- SSL certificates (for production)
- **Upstash Redis account** (for data storage)
- **Vercel Blob account** (for file storage)

## Quick Start

### 1. Clone Repository

```bash
git clone https://github.com/MwesigwaLewis/Area-Boys-Website.git
cd Area-Boys-Website
```

### 2. Set Up Storage Services

#### Upstash Redis
1. Go to [https://console.upstash.com/redis](https://console.upstash.com/redis)
2. Create a new Redis database
3. Copy the REST URL and REST Token

#### Vercel Blob
1. Go to [https://vercel.com/dashboard/storage](https://vercel.com/dashboard/storage)
2. Create a new Blob storage
3. Copy the Read/Write token

### 3. Configure Environment

Copy the example environment file:

```bash
cp .env.example .env
```

Edit `.env` with your configuration:

```env
# Upstash Redis (from https://console.upstash.com/redis)
UPSTASH_REDIS_REST_URL=https://your-instance-id.upstash.io
UPSTASH_REDIS_REST_TOKEN=your-rest-token-here

# Vercel Blob (from https://vercel.com/dashboard/storage)
BLOB_READ_WRITE_TOKEN=your-blob-token-here

# NextAuth
AUTH_SECRET=your-super-secret-key
NEXTAUTH_SECRET=your-super-secret-key
NEXTAUTH_URL=https://yourdomain.com

# Administrator login
ADMIN_USERNAME=admin
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=replace-with-a-strong-password

# Site Configuration
NEXT_PUBLIC_SITE_URL=https://yourdomain.com
NEXT_PUBLIC_API_URL=https://yourdomain.com/api
```

The configured administrator username or email and password can sign in
directly, without a matching Redis user record. Existing database accounts
continue to work. Keep these values private and restart the app after changing
them.

**Generate secrets:**
```bash
# Generate AUTH_SECRET and NEXTAUTH_SECRET
openssl rand -base64 32
```

### 4. Build and Start

```bash
# Build and start all services
docker-compose up -d --build

# View logs
docker-compose logs -f
```

### 5. Access Application

- **Application**: http://localhost:3000
- **Admin Panel**: http://localhost:3000/admin/login

## Docker Architecture

### Services

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                      Nginx (Ports 80/443)                                  │
│  ┌─────────────────────────────────────────────────────────────────────┐    │
│  │                     SSL Termination                                 │    │
│  └─────────────────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                    Next.js Application (Port 3000)                         │
│  ┌─────────────────────────────────────────────────────────────────────┐    │
│  │                   App Router Pages                                   │    │
│  │  Public: /, /story, /band, /music, /memories, /events               │    │
│  │  Admin: /admin/dashboard, /admin/members, /admin/media               │    │
│  │  API: /api/auth, /api/admin, /api/member                            │    │
│  └─────────────────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────────────────┘
                              │
              ┌───────────────────────┬───────────────────────┐
              ▼                       ▼                       ▼
┌─────────────────────┐ ┌─────────────────────┐ ┌─────────────────────┐
│  Upstash Redis       │ │  Vercel Blob         │ │  Local Uploads       │
│  (Data Storage)      │ │  (File Storage)      │ │  (Cache/Fallback)    │
└─────────────────────┘ └─────────────────────┘ └─────────────────────┘
```

### Docker Compose Services

- **nginx**: Reverse proxy with SSL termination
- **app**: Next.js application with Upstash Redis and Vercel Blob integration

## Configuration Files

### 1. Dockerfile

The `Dockerfile` is a multi-stage build:

**Stage 1 (builder)**: Installs dependencies and builds the Next.js application
**Stage 2 (production)**: Creates a lean production image with only necessary files

Key features:
- Uses Node.js 22 Alpine
- Multi-stage build to reduce final image size
- Production-optimized (no dev dependencies)
- Creates uploads directory for local caching

### 2. docker-compose.yml

Defines services:

- **app**: Next.js application with environment variables for Upstash and Vercel Blob
- **nginx**: Reverse proxy with SSL configuration

### 3. nginx.conf

Nginx configuration with:
- SSL termination (HTTPS)
- Gzip compression
- Proxy to Next.js application
- Static file caching
- Security headers
- Uploads caching

## Development Setup

### Using docker-compose.dev.yml

For development with hot-reloading:

```bash
# Start development services
docker-compose -f docker-compose.dev.yml up -d

# View logs
docker-compose -f docker-compose.dev.yml logs -f
```

Features:
- Hot-reloading for Next.js
- Upstash Redis REST integration
- Nginx with development configuration
- Bind-mounted source code for live updates

The development compose file requires Upstash Redis REST credentials. A plain
Redis container is not compatible with this app's REST client; use the local
mock services in `scripts/` for isolated integration testing instead.

## Production Deployment

### 1. Prepare Server

```bash
# Install Docker and Docker Compose
# Ubuntu/Debian:
sudo apt update
sudo apt install -y docker.io docker-compose-plugin

# Add user to docker group
sudo usermod -aG docker $USER
newgrp docker

# Verify installation
docker --version
docker compose version
```

### 2. Clone and Configure

```bash
# Clone repository
git clone https://github.com/MwesigwaLewis/Area-Boys-Website.git
cd Area-Boys-Website

# Configure environment
nano .env

# Create directories for certificates
mkdir -p certs
```

### 3. Configure SSL Certificates

#### Option A: Let's Encrypt with Certbot

```bash
# Install certbot
sudo apt install -y certbot

# Stop nginx temporarily
sudo docker-compose down

# Obtain certificates
sudo certbot certonly --standalone -d yourdomain.com -d www.yourdomain.com

# Copy certificates to project
sudo cp /etc/letsencrypt/live/yourdomain.com/fullchain.pem ./certs/
sudo cp /etc/letsencrypt/live/yourdomain.com/privkey.pem ./certs/
sudo cp /etc/letsencrypt/live/yourdomain.com/chain.pem ./certs/

# Set permissions
sudo chown -R $USER:$USER ./certs
sudo chmod -R 600 ./certs
```

#### Option B: Use Existing Certificates

Copy your SSL certificates to the `certs` directory:

```bash
cp /path/to/fullchain.pem ./certs/fullchain.pem
cp /path/to/privkey.pem ./certs/privkey.pem
cp /path/to/chain.pem ./certs/chain.pem
chmod 600 ./certs/*
```

### 4. Configure Domain

Edit `nginx.conf` and replace `theareaboyz.com` with your actual domain:

```nginx
server {
    listen 443 ssl http2;
    listen [::]:443 ssl http2;
    server_name yourdomain.com www.yourdomain.com;
    
    ssl_certificate /etc/nginx/certs/fullchain.pem;
    ssl_certificate_key /etc/nginx/certs/privkey.pem;
    
    # ... rest of configuration
}
```

### 5. Start Services

```bash
# Build and start
docker-compose up -d --build

# Wait for application to initialize
sleep 60
```

### 6. Configure DNS

Point your domain's DNS to your server's IP address:

```
A Record: yourdomain.com -> [SERVER_IP]
A Record: www.yourdomain.com -> [SERVER_IP]
```

### 7. Configure Initial Admin Access

Set `ADMIN_USERNAME` or `ADMIN_EMAIL`, together with a strong `ADMIN_PASSWORD`,
in the server environment before starting the application. This provides the
initial admin sign-in without requiring a pre-existing Redis user. There is no
public sign-up flow. After signing in, configure site settings and add initial
content from the admin workspace.

### 8. Verify Deployment

```bash
# Check services are running
docker-compose ps

# Check logs
docker-compose logs -f

# Test application
curl -I https://yourdomain.com
```

## Data Management

### Using Upstash Redis Console

Since we're using Upstash Redis for data storage:

1. Go to [https://console.upstash.com/redis](https://console.upstash.com/redis)
2. Select your database
3. Use the built-in console to:
   - View stored data
   - Run Redis commands
   - Monitor performance
   - View analytics

### Using Redis CLI (for local development)

```bash
# Connect to local Redis
redis-cli

# List all keys
KEYS *

# Get a specific key
GET user:username:admin

# Delete a key
DEL user:username:admin
```

## File Storage Management

### Using Vercel Blob Console

1. Go to [https://vercel.com/dashboard/storage](https://vercel.com/dashboard/storage)
2. Select your Blob storage
3. Use the console to:
   - Browse uploaded files
   - Delete files
   - View storage usage

### Using Vercel Blob API

You can also manage files programmatically:

```bash
# List files (using curl)
curl -X GET \
  "https://blob.vercel-storage.com/the-area-boys?mode=list" \
  -H "Authorization: Bearer ${BLOB_READ_WRITE_TOKEN}"

# Delete a file
curl -X DELETE \
  "https://blob.vercel-storage.com/the-area-boys/filename.jpg" \
  -H "Authorization: Bearer ${BLOB_READ_WRITE_TOKEN}"
```

## Monitoring and Maintenance

### View Logs

```bash
# View all logs
docker-compose logs -f

# View specific service logs
docker-compose logs -f app
docker-compose logs -f nginx
```

### Check Resource Usage

```bash
docker-compose stats
```

### Database Backups

Administrators can create an encrypted Redis snapshot from the dashboard and download the latest snapshot there. Encrypted snapshots are stored in the configured Vercel Blob store; encryption uses `AUTH_SECRET` (or `NEXTAUTH_SECRET`), so keep that secret available and unchanged to decrypt existing backups. Backups are manual and are not automatically rotated.

The dashboard's storage figure totals all blobs in the store, including backups. Its database-size figure measures serialized logical Redis keys and values, excluding provider memory overhead and derived RediSearch index metadata.

### Update Application

```bash
# Pull latest changes
git pull origin main

# Rebuild and restart
docker-compose down
docker-compose up -d --build
```

## Security Best Practices

### 1. Use Strong Tokens

- Upstash Redis token should be kept secret
- Vercel Blob token should be kept secret
- NEXTAUTH_SECRET should be a random 32-byte base64 string
- Never commit secrets to version control

### 2. Use .env File

- All sensitive configuration should be in `.env`
- `.env` is in `.gitignore` and won't be committed
- Use `.env.example` for documentation

### 3. Use HTTPS

- Always use HTTPS in production
- Use strong SSL certificates (Let's Encrypt or commercial)
- Configure proper SSL protocols and ciphers

## Performance Optimization

### 1. Redis Optimization

- Use appropriate data structures (hashes for objects, sets for lists)
- Set appropriate TTL for cached data
- Use pipelines for batch operations

### 2. Vercel Blob Optimization

- Use appropriate file sizes
- Enable compression where possible
- Use CDN caching

### 3. Docker Optimization

- Use Alpine-based images for smaller size
- Multi-stage builds to reduce final image size
- Clean up unused images and containers
- Use `.dockerignore` to exclude unnecessary files

## Scaling

### Current Architecture

The current setup uses:
- **Upstash Redis**: Serverless Redis that automatically scales
- **Vercel Blob**: Serverless file storage that automatically scales
- **Docker on single server**: Next.js application

### For Higher Traffic

1. **Multiple App Instances**: Run multiple Next.js containers behind a load balancer
2. **Load Balancer**: Use a dedicated load balancer (Nginx, HAProxy, AWS ALB)
3. **CDN**: Use a CDN for static assets (Vercel Blob already uses Vercel's CDN)

## Migration from PostgreSQL

If you're migrating from the PostgreSQL version:

1. **Export Data**: Export all data from PostgreSQL
2. **Transform Data**: Convert data to Redis-compatible format
3. **Import Data**: Use Redis CLI or a migration script to import data
4. **Update Configuration**: Ensure all environment variables are set
5. **Test**: Verify all functionality works with Redis/Blob storage

### Example Migration Script

```javascript
// migrate.js - Example migration script from PostgreSQL to Redis
// Note: This requires the old PostgreSQL database to be available
import { Redis } from '@upstash/redis';

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL,
  token: process.env.UPSTASH_REDIS_REST_TOKEN,
});

// Note: If migrating from PostgreSQL, you'll need to temporarily install @prisma/client
// and uncomment these lines:
// const { PrismaClient } = require('@prisma/client');
// const prisma = new PrismaClient();

async function migrate() {
  // This is a placeholder for migration from PostgreSQL to Redis
  // Since we've removed PostgreSQL, this would need to be adapted
  // to your specific migration needs
  
  console.log('Migration script - adapt for your PostgreSQL to Redis migration');
}

migrate().catch(console.error);
```

## Additional Resources

- [Upstash Redis Documentation](https://docs.upstash.com/redis)
- [Vercel Blob Documentation](https://vercel.com/docs/storage/vercel-blob)
- [Docker Documentation](https://docs.docker.com/)
- [Docker Compose Documentation](https://docs.docker.com/compose/)
- [Next.js Docker Guide](https://nextjs.org/docs/deployment#docker-image)
- [Let's Encrypt](https://letsencrypt.org/)
- [Certbot Documentation](https://certbot.eff.org/docs/)
