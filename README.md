# Squarespace Backend API

Production-ready Node.js backend for digital magazine and photo printing platform integration with Squarespace.

## Features

- **Heyzine FlipBook Integration**: Fetch and manage digital magazines with paid access control
- **Photo Upload & Lulu**: Upload photos and send orders to Lulu for printing
- **Cart & Order Management**: Full shopping cart and order processing system
- **Admin Dashboard**: JWT-protected admin panel with comprehensive management
- **Payment Processing**: Integration-ready payment webhooks
- **Security**: JWT authentication, rate limiting, CORS, helmet security

## Tech Stack

- Node.js + Express.js
- MongoDB with Mongoose
- JWT for authentication
- Multer for file uploads
- Axios for external API calls

## Installation

1. Install dependencies:
```bash
npm install
```

2. Create `.env` file (copy from `.env.example`):
```bash
cp .env.example .env
```

3. Configure environment variables in `.env`

4. Start MongoDB (if running locally)

5. Run the server:
```bash
# Development
npm run dev

# Production
npm start
```

## API Endpoints

### Flipbook

- `GET /api/flipbook/magazines` - Get all available magazines
- `GET /api/flipbook/magazines/:id` - Get single magazine
- `GET /api/flipbook/magazines/:id/embed` - Get embed URL (requires purchase for paid magazines)
- `POST /api/flipbook/magazines/:id/verify` - Verify access to magazine
- `POST /api/flipbook/sync` - Sync magazines from Flipbook API (Admin)

### Photos

- `POST /api/photos/upload` - Upload photo (multipart/form-data)
- `GET /api/photos` - Get uploaded photos (query: sessionId or userId)
- `GET /api/photos/:id` - Get photo details
- `GET /api/photos/:id/file` - Serve photo file
- `DELETE /api/photos/:id` - Delete photo

### Cart

- `GET /api/cart?sessionId=xxx` - Get cart
- `POST /api/cart/items` - Add item to cart
- `PUT /api/cart/items/:itemId` - Update item quantity
- `DELETE /api/cart/items/:itemId` - Remove item from cart
- `DELETE /api/cart?sessionId=xxx` - Clear cart

### Orders

- `GET /api/orders` - Get orders (query: sessionId or userId)
- `GET /api/orders/:id` - Get single order
- `POST /api/orders` - Create order from cart
- `POST /api/orders/:id/pay` - Process payment
- `POST /api/orders/webhook` - Payment webhook handler

### Authentication

- `POST /api/auth/register` - Register admin user
- `POST /api/auth/login` - Login admin
- `GET /api/auth/me` - Get current user (protected)

### Admin

- `GET /api/admin/dashboard` - Dashboard stats
- `GET /api/admin/orders` - All orders with filters
- `GET /api/admin/orders/:id` - Order details
- `GET /api/admin/photos` - All photos
- `GET /api/admin/magazines` - All magazines
- `POST /api/admin/orders/:id/sync-fulfillment` - Sync Lulu fulfillment
- `GET /api/admin/health` - API health status

## Squarespace Integration Examples

### 1. Fetch Magazines

```javascript
// In Squarespace Code Injection or Custom JS
async function loadMagazines() {
  try {
    const response = await fetch('https://your-api.com/api/flipbook/magazines');
    const data = await response.json();
    
    if (data.success) {
      // Display magazines in UI
      data.data.forEach(magazine => {
        console.log(magazine.title, magazine.price);
      });
    }
  } catch (error) {
    console.error('Error loading magazines:', error);
  }
}
```

### 2. Upload Photo

```javascript
async function uploadPhoto(file, sessionId) {
  const formData = new FormData();
  formData.append('photo', file);
  formData.append('sessionId', sessionId);
  
  try {
    const response = await fetch('https://your-api.com/api/photos/upload', {
      method: 'POST',
      body: formData,
    });
    
    const data = await response.json();
    return data.data; // { id, filename, url, ... }
  } catch (error) {
    console.error('Upload error:', error);
  }
}
```

### 3. Add to Cart

```javascript
async function addToCart(sessionId, productType, productId, photoIds = []) {
  try {
    const response = await fetch('https://your-api.com/api/cart/items', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        sessionId,
        productType, // 'magazine', 'photo_print', 'photo_book'
        productId,
        quantity: 1,
        photoIds,
      }),
    });
    
    const data = await response.json();
    return data.data;
  } catch (error) {
    console.error('Add to cart error:', error);
  }
}
```

### 4. Create Order & Process Payment

```javascript
async function checkout(sessionId, customerEmail, shippingAddress) {
  // 1. Create order
  const orderResponse = await fetch('https://your-api.com/api/orders', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      sessionId,
      customerEmail,
      shippingAddress,
    }),
  });
  
  const orderData = await orderResponse.json();
  const orderId = orderData.data._id;
  
  // 2. Process payment (integrate with your payment provider)
  // After payment confirmation:
  const paymentResponse = await fetch(`https://your-api.com/api/orders/${orderId}/pay`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      paymentIntentId: 'payment-intent-id-from-provider',
    }),
  });
  
  return await paymentResponse.json();
}
```

### 5. Get Magazine Embed URL (After Purchase)

```javascript
async function getMagazineEmbed(magazineId, sessionId) {
  try {
    const response = await fetch(
      `https://your-api.com/api/flipbook/magazines/${magazineId}/embed?sessionId=${sessionId}`
    );
    const data = await response.json();
    
    if (data.success) {
      // Embed the magazine
      const embedUrl = data.data.embedUrl;
      // Use Flipbook embed code with this URL
    }
  } catch (error) {
    console.error('Error getting embed URL:', error);
  }
}
```

## Session Management

For Squarespace integration, use a session ID (can be generated client-side):

```javascript
// Generate or retrieve session ID
function getSessionId() {
  let sessionId = localStorage.getItem('sessionId');
  if (!sessionId) {
    sessionId = 'session-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);
    localStorage.setItem('sessionId', sessionId);
  }
  return sessionId;
}
```

## Admin Dashboard

1. Register an admin user:
```bash
POST /api/auth/register
{
  "email": "admin@example.com",
  "password": "securepassword",
  "name": "Admin User"
}
```

2. Login to get JWT token:
```bash
POST /api/auth/login
{
  "email": "admin@example.com",
  "password": "securepassword"
}
```

3. Use token in Authorization header:
```bash
Authorization: Bearer <your-jwt-token>
```

## Environment Variables

See `.env.example` for all required environment variables:

- `MONGODB_URI` - MongoDB connection string
- `JWT_SECRET` - Secret for JWT tokens
- `FLIPBOOK_API_KEY` - Heyzine FlipBook API key
- `LULU_API_KEY` - Lulu API key
- `PAYMENT_API_KEY` - Payment provider API key
- `ALLOWED_ORIGINS` - CORS allowed origins (comma-separated)

## Project Structure

```
server/
├── app.js                 # Express app configuration
├── server.js              # Server entry point
├── config/
│   ├── database.js        # MongoDB connection
│   └── constants.js       # App constants
├── controllers/           # Route controllers
├── models/                # MongoDB models
├── routes/                # Express routes
├── services/              # External API services
├── middleware/            # Custom middleware
└── utils/                 # Utility functions
```

## Security Notes

- All admin routes require JWT authentication
- File uploads are validated (type and size)
- Rate limiting is enabled on all API routes
- CORS is configured for allowed origins only
- Helmet.js provides additional security headers
- Payment webhooks should verify signatures

## Deployment

1. Set `NODE_ENV=production`
2. Configure all environment variables
3. Ensure MongoDB is accessible
4. Set up proper CORS origins
5. Configure reverse proxy (nginx) if needed
6. Set up SSL/TLS certificates
7. Configure file upload directory permissions

## License

ISC
