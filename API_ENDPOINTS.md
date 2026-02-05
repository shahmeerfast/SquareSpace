# API Endpoints Reference

Base URL: `https://your-api.com/api`

## Authentication

### Register Admin
- **POST** `/auth/register`
- Body: `{ email, password, name }`
- Returns: JWT token

### Login Admin
- **POST** `/auth/login`
- Body: `{ email, password }`
- Returns: JWT token

### Get Current User
- **GET** `/auth/me`
- Headers: `Authorization: Bearer <token>`
- Returns: User data

---

## Flipbook

### Get All Magazines
- **GET** `/flipbook/magazines`
- Returns: Array of magazines

### Get Single Magazine
- **GET** `/flipbook/magazines/:id`
- Returns: Magazine details

### Get Embed URL
- **GET** `/flipbook/magazines/:id/embed?sessionId=xxx&userId=xxx`
- Returns: `{ embedUrl }`
- Note: Requires purchase for paid magazines

### Verify Access
- **POST** `/flipbook/magazines/:id/verify`
- Body: `{ sessionId, userId }`
- Returns: `{ hasAccess: boolean }`

### Sync Magazines (Admin)
- **POST** `/flipbook/sync`
- Headers: `Authorization: Bearer <token>`
- Returns: Synced magazines

---

## Photos

### Upload Photo
- **POST** `/photos/upload`
- Content-Type: `multipart/form-data`
- Body: `photo` (file), `sessionId` or `userId`
- Returns: Photo data with URL

### Get Photos
- **GET** `/photos?sessionId=xxx` or `?userId=xxx`
- Returns: Array of photos

### Get Single Photo
- **GET** `/photos/:id`
- Returns: Photo details

### Get Photo File
- **GET** `/photos/:id/file`
- Returns: Image file

### Delete Photo
- **DELETE** `/photos/:id`
- Returns: Success confirmation

---

## Cart

### Get Cart
- **GET** `/cart?sessionId=xxx`
- Returns: Cart with items

### Add to Cart
- **POST** `/cart/items`
- Body: `{ sessionId, productType, productId, quantity, photoIds }`
- Returns: Updated cart

### Update Cart Item
- **PUT** `/cart/items/:itemId?sessionId=xxx`
- Body: `{ quantity }`
- Returns: Updated cart

### Remove from Cart
- **DELETE** `/cart/items/:itemId?sessionId=xxx`
- Returns: Updated cart

### Clear Cart
- **DELETE** `/cart?sessionId=xxx`
- Returns: Empty cart

---

## Orders

### Create Order
- **POST** `/orders`
- Body: `{ sessionId, userId?, customerEmail, shippingAddress }`
- Returns: Created order

### Get Orders
- **GET** `/orders?sessionId=xxx` or `?userId=xxx`
- Returns: Array of orders

### Get Single Order
- **GET** `/orders/:id`
- Returns: Order details

### Process Payment
- **POST** `/orders/:id/pay`
- Body: `{ paymentIntentId, paymentMethodId? }`
- Returns: Updated order with payment status

### Payment Webhook
- **POST** `/orders/webhook`
- Headers: `x-signature` or `stripe-signature`
- Body: Payment event data
- Returns: `{ received: true }`

### Update Fulfillment (Admin)
- **PUT** `/orders/:id/fulfillment`
- Headers: `Authorization: Bearer <token>`
- Body: `{ fulfillmentStatus, luluOrderId? }`
- Returns: Updated order

---

## Admin

### Dashboard
- **GET** `/admin/dashboard`
- Headers: `Authorization: Bearer <token>`
- Returns: Stats and recent orders

### All Orders
- **GET** `/admin/orders?status=xxx&paymentStatus=xxx&page=1&limit=20`
- Headers: `Authorization: Bearer <token>`
- Returns: Paginated orders

### Order Details
- **GET** `/admin/orders/:id`
- Headers: `Authorization: Bearer <token>`
- Returns: Full order details

### All Photos
- **GET** `/admin/photos?status=xxx&page=1&limit=50`
- Headers: `Authorization: Bearer <token>`
- Returns: Paginated photos

### All Magazines
- **GET** `/admin/magazines`
- Headers: `Authorization: Bearer <token>`
- Returns: All magazines

### Sync Fulfillment
- **POST** `/admin/orders/:id/sync-fulfillment`
- Headers: `Authorization: Bearer <token>`
- Returns: Updated order and fulfillment status

### API Health
- **GET** `/admin/health`
- Headers: `Authorization: Bearer <token>`
- Returns: Health status of all services

---

## Response Format

### Success Response
```json
{
  "success": true,
  "data": { ... },
  "count": 10  // Optional, for arrays
}
```

### Error Response
```json
{
  "success": false,
  "error": "Error message"
}
```

---

## Status Codes

- `200` - Success
- `201` - Created
- `400` - Bad Request
- `401` - Unauthorized
- `403` - Forbidden
- `404` - Not Found
- `500` - Server Error

---

## Product Types

- `magazine` - Digital magazine
- `photo_print` - Photo print product
- `photo_book` - Photo book product

---

## Order Statuses

- `pending` - Order created, payment pending
- `paid` - Payment completed
- `processing` - Order being processed
- `fulfilled` - Order fulfilled
- `shipped` - Order shipped
- `cancelled` - Order cancelled

---

## Payment Statuses

- `pending` - Payment pending
- `completed` - Payment completed
- `failed` - Payment failed
- `refunded` - Payment refunded

---

## Fulfillment Statuses

- `pending` - Fulfillment pending
- `sent_to_printer` - Sent to Lulu
- `in_production` - In production
- `shipped` - Shipped
- `delivered` - Delivered
