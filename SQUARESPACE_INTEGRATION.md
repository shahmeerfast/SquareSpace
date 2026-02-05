# Squarespace Integration Guide

This guide provides detailed examples for integrating the backend API with Squarespace.

## Setup

1. Add your backend API URL to Squarespace Code Injection (Settings > Advanced > Code Injection)
2. Generate a session ID for each visitor (store in localStorage)
3. Use fetch() API to communicate with backend

## Complete Integration Examples

### Session Management

```javascript
// Generate unique session ID for each visitor
function getSessionId() {
  let sessionId = localStorage.getItem('sessionId');
  if (!sessionId) {
    sessionId = 'sqs-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);
    localStorage.setItem('sessionId', sessionId);
  }
  return sessionId;
}

// API base URL (configure in Squarespace)
const API_BASE_URL = 'https://your-backend-api.com/api';
```

### 1. Display Magazines

```javascript
async function displayMagazines() {
  try {
    const response = await fetch(`${API_BASE_URL}/flipbook/magazines`);
    const data = await response.json();
    
    if (data.success) {
      const container = document.getElementById('magazines-container');
      container.innerHTML = '';
      
      data.data.forEach(magazine => {
        const card = document.createElement('div');
        card.className = 'magazine-card';
        card.innerHTML = `
          <img src="${magazine.coverImage}" alt="${magazine.title}">
          <h3>${magazine.title}</h3>
          <p>${magazine.description || ''}</p>
          <p class="price">$${magazine.price.toFixed(2)}</p>
          <button onclick="addMagazineToCart('${magazine._id}')">Add to Cart</button>
        `;
        container.appendChild(card);
      });
    }
  } catch (error) {
    console.error('Error loading magazines:', error);
  }
}
```

### 2. Photo Upload with Preview

```javascript
async function handlePhotoUpload(input) {
  const files = Array.from(input.files);
  const sessionId = getSessionId();
  const previewContainer = document.getElementById('photo-preview');
  
  for (const file of files) {
    // Show preview immediately
    const reader = new FileReader();
    reader.onload = (e) => {
      const preview = document.createElement('div');
      preview.className = 'photo-preview-item';
      preview.innerHTML = `
        <img src="${e.target.result}" alt="Preview">
        <span class="upload-status">Uploading...</span>
      `;
      previewContainer.appendChild(preview);
    };
    reader.readAsDataURL(file);
    
    // Upload to backend
    try {
      const formData = new FormData();
      formData.append('photo', file);
      formData.append('sessionId', sessionId);
      
      const response = await fetch(`${API_BASE_URL}/photos/upload`, {
        method: 'POST',
        body: formData,
      });
      
      const data = await response.json();
      if (data.success) {
        // Update preview with uploaded photo info
        const previewItem = previewContainer.lastElementChild;
        previewItem.dataset.photoId = data.data.id;
        previewItem.querySelector('.upload-status').textContent = 'Uploaded';
        previewItem.querySelector('.upload-status').classList.add('success');
      }
    } catch (error) {
      console.error('Upload error:', error);
    }
  }
}
```

### 3. Add Photo Product to Cart

```javascript
async function addPhotoPrintToCart(photoIds, productType = 'photo_print') {
  const sessionId = getSessionId();
  
  try {
    const response = await fetch(`${API_BASE_URL}/cart/items`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        sessionId,
        productType, // 'photo_print' or 'photo_book'
        productId: 'photo-product-id', // Can be a fixed ID for photo products
        quantity: 1,
        photoIds: photoIds, // Array of photo IDs
      }),
    });
    
    const data = await response.json();
    if (data.success) {
      updateCartUI(data.data);
      showNotification('Added to cart!');
    }
  } catch (error) {
    console.error('Add to cart error:', error);
  }
}
```

### 4. Shopping Cart Management

```javascript
async function loadCart() {
  const sessionId = getSessionId();
  
  try {
    const response = await fetch(`${API_BASE_URL}/cart?sessionId=${sessionId}`);
    const data = await response.json();
    
    if (data.success) {
      displayCart(data.data);
    }
  } catch (error) {
    console.error('Error loading cart:', error);
  }
}

function displayCart(cart) {
  const cartContainer = document.getElementById('cart-items');
  const totalElement = document.getElementById('cart-total');
  
  cartContainer.innerHTML = '';
  
  cart.items.forEach(item => {
    const itemElement = document.createElement('div');
    itemElement.className = 'cart-item';
    
    if (item.productType === 'magazine') {
      itemElement.innerHTML = `
        <h4>${item.magazineId.title}</h4>
        <p>$${item.price.toFixed(2)} x ${item.quantity}</p>
        <button onclick="removeFromCart('${item._id}')">Remove</button>
      `;
    } else {
      itemElement.innerHTML = `
        <h4>${item.productType === 'photo_print' ? 'Photo Print' : 'Photo Book'}</h4>
        <p>${item.photoIds.length} photos</p>
        <p>$${item.price.toFixed(2)} x ${item.quantity}</p>
        <button onclick="removeFromCart('${item._id}')">Remove</button>
      `;
    }
    
    cartContainer.appendChild(itemElement);
  });
  
  totalElement.textContent = `Total: $${cart.total.toFixed(2)}`;
}

async function removeFromCart(itemId) {
  const sessionId = getSessionId();
  
  try {
    const response = await fetch(`${API_BASE_URL}/cart/items/${itemId}?sessionId=${sessionId}`, {
      method: 'DELETE',
    });
    
    const data = await response.json();
    if (data.success) {
      loadCart(); // Reload cart
    }
  } catch (error) {
    console.error('Remove from cart error:', error);
  }
}
```

### 5. Checkout Flow

```javascript
async function checkout() {
  const sessionId = getSessionId();
  
  // Collect customer information
  const customerEmail = document.getElementById('customer-email').value;
  const shippingAddress = {
    name: document.getElementById('shipping-name').value,
    street: document.getElementById('shipping-street').value,
    city: document.getElementById('shipping-city').value,
    state: document.getElementById('shipping-state').value,
    zip: document.getElementById('shipping-zip').value,
    country: document.getElementById('shipping-country').value || 'US',
  };
  
  try {
    // Step 1: Create order
    const orderResponse = await fetch(`${API_BASE_URL}/orders`, {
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
    if (!orderData.success) {
      throw new Error('Failed to create order');
    }
    
    const order = orderData.data;
    
    // Step 2: Process payment (integrate with your payment provider)
    // Example with Stripe:
    const stripe = Stripe('your-stripe-key');
    const { error, paymentIntent } = await stripe.confirmCardPayment(
      clientSecret, // From your payment provider
      {
        payment_method: {
          card: cardElement, // Stripe card element
        },
      }
    );
    
    if (error) {
      throw error;
    }
    
    // Step 3: Confirm payment with backend
    const paymentResponse = await fetch(`${API_BASE_URL}/orders/${order._id}/pay`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        paymentIntentId: paymentIntent.id,
      }),
    });
    
    const paymentData = await paymentResponse.json();
    if (paymentData.success) {
      // Redirect to success page
      window.location.href = `/order-confirmation?orderId=${order.orderNumber}`;
    }
  } catch (error) {
    console.error('Checkout error:', error);
    showError('Checkout failed. Please try again.');
  }
}
```

### 6. Display Purchased Magazine

```javascript
async function loadPurchasedMagazine(magazineId) {
  const sessionId = getSessionId();
  
  try {
    // First verify access
    const verifyResponse = await fetch(`${API_BASE_URL}/flipbook/magazines/${magazineId}/verify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ sessionId }),
    });
    
    const verifyData = await verifyResponse.json();
    
    if (!verifyData.data.hasAccess) {
      showMessage('Please purchase this magazine to view it.');
      return;
    }
    
    // Get embed URL
    const embedResponse = await fetch(
      `${API_BASE_URL}/flipbook/magazines/${magazineId}/embed?sessionId=${sessionId}`
    );
    const embedData = await embedResponse.json();
    
    if (embedData.success) {
      // Embed Flipbook viewer
      const embedUrl = embedData.data.embedUrl;
      const container = document.getElementById('magazine-viewer');
      
      // Use Flipbook embed code with the secure URL
      container.innerHTML = `
        <iframe 
          src="${embedUrl}" 
          width="100%" 
          height="800px" 
          frameborder="0"
          allowfullscreen>
        </iframe>
      `;
    }
  } catch (error) {
    console.error('Error loading magazine:', error);
  }
}
```

### 7. Order History

```javascript
async function loadOrderHistory() {
  const sessionId = getSessionId();
  
  try {
    const response = await fetch(`${API_BASE_URL}/orders?sessionId=${sessionId}`);
    const data = await response.json();
    
    if (data.success) {
      displayOrders(data.data);
    }
  } catch (error) {
    console.error('Error loading orders:', error);
  }
}

function displayOrders(orders) {
  const container = document.getElementById('orders-container');
  container.innerHTML = '';
  
  orders.forEach(order => {
    const orderElement = document.createElement('div');
    orderElement.className = 'order-item';
    orderElement.innerHTML = `
      <h4>Order #${order.orderNumber}</h4>
      <p>Date: ${new Date(order.createdAt).toLocaleDateString()}</p>
      <p>Status: ${order.status}</p>
      <p>Total: $${order.total.toFixed(2)}</p>
      <button onclick="viewOrder('${order._id}')">View Details</button>
    `;
    container.appendChild(orderElement);
  });
}
```

## Mobile UI Support

The backend API returns JSON responses that work seamlessly with mobile interfaces. Example mobile-friendly response handling:

```javascript
// Mobile-optimized cart display
function displayCartMobile(cart) {
  const items = cart.items.map(item => ({
    id: item._id,
    name: item.productType === 'magazine' 
      ? item.magazineId.title 
      : `${item.productType} (${item.photoIds.length} photos)`,
    price: item.price,
    quantity: item.quantity,
    total: item.price * item.quantity,
  }));
  
  // Use with your mobile UI framework
  // Supports 3D bubbled tabs, color-coded navigation, etc.
  return {
    items,
    subtotal: cart.total,
    total: cart.total,
  };
}
```

## Error Handling

```javascript
async function apiCall(url, options = {}) {
  try {
    const response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });
    
    const data = await response.json();
    
    if (!response.ok || !data.success) {
      throw new Error(data.error || 'API request failed');
    }
    
    return data;
  } catch (error) {
    console.error('API Error:', error);
    showError(error.message);
    throw error;
  }
}
```

## Best Practices

1. **Session Management**: Always use the same sessionId throughout a user's visit
2. **Error Handling**: Wrap all API calls in try-catch blocks
3. **Loading States**: Show loading indicators during API calls
4. **Caching**: Cache magazine list and cart data when appropriate
5. **Security**: Never expose API keys in client-side code
6. **Rate Limiting**: Be aware of rate limits and handle 429 responses gracefully
