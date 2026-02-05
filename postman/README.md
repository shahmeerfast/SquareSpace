# Postman Collection – Metagrammag Backend API

## Import into Postman

1. Open Postman.
2. Click **Import** (top left).
3. Drag and drop `Metagrammag-API.postman_collection.json` or click **Upload Files** and select it.
4. The collection **Metagrammag Backend API** will appear in your sidebar.

## Quick Start

1. **Set base URL**  
   - Click the collection **Metagrammag Backend API** → **Variables**.  
   - Ensure `baseUrl` is `http://localhost:3000` (or your API URL).  
   - **Current Value** is used when you send requests.

2. **Get a token**  
   - Run **Auth → Login** (use the body email/password or your own).  
   - The Tests script saves the token to the collection variable `token`.  
   - Or copy the `token` from the response and paste it into the collection variable `token`.

3. **Test other endpoints**  
   - **Health → Health Check** – no auth.  
   - **Flipbook**, **Photos**, **Cart**, **Orders** – most work with `sessionId` (default: `sqs-test-123`).  
   - **Admin** – all require `Authorization: Bearer {{token}}`.

## Collection Variables

| Variable     | Default                 | Use |
|-------------|-------------------------|-----|
| `baseUrl`  | `http://localhost:3000` | API root (no `/api` in path). |
| `token`    | (empty)                 | JWT; set by Login or manually. |
| `sessionId`| `sqs-test-123`          | Session for cart/orders/photos. |
| `magazineId` | (empty)               | Set from Get All Magazines response. |
| `photoId`  | (empty)                 | Set from Upload/Get Photos response. |
| `orderId`  | (empty)                 | Set from Create Order response (or manually). |
| `cartItemId` | (empty)               | Set from Get Cart response (items[]._id). |

## Folders and main requests

- **Health** – Health Check.
- **Auth** – Register Admin, Login, Get Current User.
- **Flipbook** – Get All Magazines, Get Single Magazine, Get Embed URL, Verify Access, Sync Magazines (Admin).
- **Photos** – Upload Photo, Get Photos, Get Single Photo, Get Photo File, Delete Photo.
- **Cart** – Get Cart, Add to Cart (Magazine / Photo Print / Photo Book), Update Cart Item, Remove from Cart, Clear Cart.
- **Orders** – Create Order, Get Orders, Get Single Order, Process Payment, Payment Webhook, Update Fulfillment (Admin).
- **Admin** – Dashboard, All Orders, Order Details, All Photos, All Magazines, Sync Fulfillment, API Health.

## Tips

- **Upload Photo**: In **Photos → Upload Photo**, Body type is **form-data**. For `photo` choose **File** and select an image. Keep `sessionId` as **Text** with value `{{sessionId}}`.
- **IDs**: After Get All Magazines or Get Cart, copy an `_id` from the response into the matching collection variable so other requests (e.g. Get Single Magazine, Remove from Cart) work.
- **Admin**: Run **Auth → Login** first so `token` is set; all **Admin** requests use `Bearer {{token}}`.

## Suggested order to test

1. Health Check  
2. Register Admin (or Login if you already have a user)  
3. Login  
4. Get All Magazines → set `magazineId`  
5. Get Cart → Add to Cart (Magazine) → Get Cart again  
6. Create Order → set `orderId`  
7. Process Payment  
8. Admin → Dashboard, API Health  
