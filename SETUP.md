# Setup Guide

## Quick Start

### 1. Install Dependencies

```bash
cd server
npm install
```

### 2. Environment Configuration

Create a `.env` file in the `server` directory:

```bash
# Copy the example (if available) or create manually
cp .env.example .env
```

Required environment variables:

```env
# Server
PORT=3000
NODE_ENV=development

# MongoDB
MONGODB_URI=mongodb://localhost:27017/squarespace-platform

# JWT
JWT_SECRET=your-super-secret-jwt-key-change-in-production
JWT_EXPIRE=7d

# Heyzine FlipBook API
FLIPBOOK_API_KEY=your-heyzine-api-key
FLIPBOOK_CLIENT_ID=your-heyzine-client-id
FLIPBOOK_API_URL=https://heyzine.com/api1

# Lulu API
LULU_API_KEY=your-lulu-api-key
LULU_API_URL=https://api.lulu.com

# Payment Gateway
PAYMENT_API_KEY=your-payment-api-key
PAYMENT_WEBHOOK_SECRET=your-webhook-secret
PAYMENT_API_URL=https://api.stripe.com/v1

# File Upload
UPLOAD_DIR=./uploads
MAX_FILE_SIZE=10485760

# CORS
ALLOWED_ORIGINS=https://your-squarespace-site.com,http://localhost:3000
```

### 3. MongoDB Setup

#### Option A: Local MongoDB

1. Install MongoDB locally
2. Start MongoDB service:
   ```bash
   mongod
   ```
3. Use connection string: `mongodb://localhost:27017/squarespace-platform`

#### Option B: MongoDB Atlas (Cloud)

1. Create account at [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. Create a cluster
3. Get connection string
4. Update `MONGODB_URI` in `.env`

### 4. Create Uploads Directory

The uploads directory will be created automatically, but you can create it manually:

```bash
mkdir uploads
```

### 5. Start the Server

```bash
# Development (with auto-reload)
npm run dev

# Production
npm start
```

The server will start on `http://localhost:3000` (or your configured PORT).

### 6. Create Admin User

Register your first admin user:

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@example.com",
    "password": "securepassword123",
    "name": "Admin User"
  }'
```

Or use Postman/Insomnia to make the request.

### 7. Sync Magazines from Heyzine FlipBook

After setting up Heyzine FlipBook API credentials:

```bash
# Login first to get JWT token
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@example.com",
    "password": "securepassword123"
  }'

# Use the token to sync magazines
curl -X POST http://localhost:3000/api/flipbook/sync \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

## Testing the API

### Health Check

```bash
curl http://localhost:3000/health
```

### Get Magazines

```bash
curl http://localhost:3000/api/flipbook/magazines
```

### Test Photo Upload

```bash
curl -X POST http://localhost:3000/api/photos/upload \
  -F "photo=@/path/to/your/image.jpg" \
  -F "sessionId=test-session-123"
```

## Squarespace Integration

1. Get your backend API URL (e.g., `https://api.yourdomain.com`)
2. Add the API URL to your Squarespace site
3. Use the examples in `SQUARESPACE_INTEGRATION.md` to integrate

## Production Deployment

### Checklist

- [ ] Set `NODE_ENV=production`
- [ ] Use strong `JWT_SECRET` (generate with: `openssl rand -base64 32`)
- [ ] Configure MongoDB connection (Atlas recommended)
- [ ] Set up SSL/TLS certificates
- [ ] Configure CORS with your Squarespace domain
- [ ] Set up reverse proxy (nginx) if needed
- [ ] Configure file upload directory permissions
- [ ] Set up process manager (PM2, systemd, etc.)
- [ ] Configure logging and monitoring
- [ ] Set up backup strategy for MongoDB
- [ ] Test all API endpoints
- [ ] Test payment webhooks
- [ ] Verify Lulu integration
- [ ] Verify Heyzine FlipBook integration

### PM2 Setup (Recommended)

```bash
npm install -g pm2
pm2 start server.js --name squarespace-backend
pm2 save
pm2 startup
```

### Nginx Configuration Example

```nginx
server {
    listen 80;
    server_name api.yourdomain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

## Troubleshooting

### MongoDB Connection Issues

- Verify MongoDB is running
- Check connection string format
- Verify network/firewall settings
- Check MongoDB logs

### File Upload Issues

- Verify `uploads` directory exists and has write permissions
- Check `MAX_FILE_SIZE` setting
- Verify file types are allowed

### CORS Issues

- Add your Squarespace domain to `ALLOWED_ORIGINS`
- Check browser console for CORS errors
- Verify backend URL is correct

### Authentication Issues

- Verify JWT_SECRET is set
- Check token expiration
- Verify Authorization header format: `Bearer <token>`

## Support

For issues or questions:
1. Check the README.md
2. Review SQUARESPACE_INTEGRATION.md
3. Check API endpoint documentation
4. Review error logs
