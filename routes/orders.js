const express = require('express');
const router = express.Router();

// Helper function to validate email format
function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

// POST /api/orders/place - Place a new order
router.post('/place', (req, res) => {
  try {
    const db = req.app.locals.db;
    const { name, email, phone, address, paymentMethod } = req.body;
    const cart = req.session.cart || [];

    // Validate cart is not empty
    if (!cart.length) {
      return res.status(400).json({ success: false, message: 'Cart is empty' });
    }

    // Validate required fields
    if (!name || !email || !phone || !address) {
      return res.status(400).json({ success: false, message: 'All fields required' });
    }

    // Validate email format
    if (!isValidEmail(email)) {
      return res.status(400).json({ success: false, message: 'Invalid email format' });
    }

    // Re-check product existence and stock before placing order
    for (const item of cart) {
      const product = db.prepare('SELECT id, stock FROM products WHERE id = ?').get(item.productId);
      
      if (!product) {
        return res.status(400).json({ 
          success: false, 
          message: `Product "${item.name}" no longer exists` 
        });
      }

      if (product.stock < item.quantity) {
        return res.status(400).json({ 
          success: false, 
          message: `Insufficient stock for "${item.name}". Available: ${product.stock}, Requested: ${item.quantity}` 
        });
      }
    }

    // Calculate subtotal
    const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

    // Calculate delivery charge (free delivery for orders >= 299)
    const delivery = subtotal >= 299 ? 0 : 40;

    // Calculate final total
    const total = subtotal + delivery;

    const userId = req.session.userId || null;

    // Use transaction to ensure atomicity
    const placeOrder = db.transaction(() => {
      // Insert order with final total including delivery
      const result = db.prepare(
        'INSERT INTO orders (user_id, customer_name, customer_email, customer_phone, address, total, payment_method) VALUES (?, ?, ?, ?, ?, ?, ?)'
      ).run(userId, name, email, phone, address, total, paymentMethod || 'cod');

      const orderId = result.lastInsertRowid;

      // Insert order items and decrease stock
      for (const item of cart) {
        db.prepare('INSERT INTO order_items (order_id, product_id, product_name, quantity, price) VALUES (?, ?, ?, ?, ?)').run(
          orderId, item.productId, item.name, item.quantity, item.price
        );
        db.prepare('UPDATE products SET stock = stock - ? WHERE id = ?').run(item.quantity, item.productId);
      }

      return orderId;
    });

    const orderId = placeOrder();

    // Clear session cart only after successful order placement
    req.session.cart = [];

    res.json({ 
      success: true, 
      message: 'Order placed successfully!', 
      orderId,
      subtotal: parseFloat(subtotal.toFixed(2)),
      delivery,
      total: parseFloat(total.toFixed(2))
    });
  } catch (error) {
    console.error('Order placement error:', error);
    res.status(500).json({ success: false, message: 'Failed to place order' });
  }
});

// GET /api/orders/user/mine - Get logged-in user's orders
router.get('/user/mine', (req, res) => {
  try {
    if (!req.session.userId) {
      return res.status(401).json({ success: false, message: 'Not logged in' });
    }

    const db = req.app.locals.db;
    const orders = db.prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC').all(req.session.userId);
    res.json({ success: true, orders });
  } catch (error) {
    console.error('Fetch user orders error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch orders' });
  }
});

// GET /api/orders/:id - Get single order details
router.get('/:id', (req, res) => {
  try {
    const db = req.app.locals.db;
    const orderId = parseInt(req.params.id);

    if (isNaN(orderId) || orderId <= 0) {
      return res.status(400).json({ success: false, message: 'Invalid order ID' });
    }

    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
    
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(orderId);
    res.json({ success: true, order, items });
  } catch (error) {
    console.error('Fetch order error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch order' });
  }
});

module.exports = router;
