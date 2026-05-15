const express = require('express');
const router = express.Router();

// Helper function to calculate cart totals
function getCartSummary(cart) {
  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const count = cart.reduce((sum, item) => sum + item.quantity, 0);
  return { cart, total: parseFloat(total.toFixed(2)), count };
}

// GET /api/cart - Get cart contents
router.get('/', (req, res) => {
  try {
    const cart = req.session.cart || [];
    res.json({ success: true, ...getCartSummary(cart) });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to retrieve cart' });
  }
});

// POST /api/cart/add - Add item to cart
router.post('/add', (req, res) => {
  try {
    const db = req.app.locals.db;
    const { productId, quantity = 1 } = req.body;

    // Validate and convert to integers
    const prodId = parseInt(productId);
    const qty = parseInt(quantity);

    if (isNaN(prodId) || prodId <= 0) {
      return res.status(400).json({ success: false, message: 'Invalid product ID' });
    }

    if (isNaN(qty) || qty <= 0) {
      return res.status(400).json({ success: false, message: 'Invalid quantity' });
    }

    // Get product from database
    const product = db.prepare('SELECT * FROM products WHERE id = ?').get(prodId);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    // Initialize cart if needed
    if (!req.session.cart) req.session.cart = [];

    // Check if product already exists in cart
    const existing = req.session.cart.find(i => i.productId === prodId);
    const currentQty = existing ? existing.quantity : 0;
    const newTotalQty = currentQty + qty;

    // Check stock availability
    if (newTotalQty > product.stock) {
      return res.status(400).json({ 
        success: false, 
        message: `Insufficient stock. Available: ${product.stock}, In cart: ${currentQty}` 
      });
    }

    // Add or update cart item
    if (existing) {
      existing.quantity = newTotalQty;
    } else {
      req.session.cart.push({
        productId: prodId,
        name: product.name,
        price: product.price,
        image: product.image,
        unit: product.unit,
        quantity: qty
      });
    }

    const summary = getCartSummary(req.session.cart);
    res.json({ success: true, message: 'Added to cart', ...summary });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to add item to cart' });
  }
});

// PUT /api/cart/update - Update cart item quantity
router.put('/update', (req, res) => {
  try {
    const db = req.app.locals.db;
    const { productId, quantity } = req.body;

    // Validate and convert to integers
    const prodId = parseInt(productId);
    const qty = parseInt(quantity);

    if (isNaN(prodId) || prodId <= 0) {
      return res.status(400).json({ success: false, message: 'Invalid product ID' });
    }

    if (isNaN(qty)) {
      return res.status(400).json({ success: false, message: 'Invalid quantity' });
    }

    if (!req.session.cart) {
      return res.status(400).json({ success: false, message: 'Cart is empty' });
    }

    // If quantity is 0 or negative, remove item
    if (qty <= 0) {
      req.session.cart = req.session.cart.filter(i => i.productId !== prodId);
      const summary = getCartSummary(req.session.cart);
      return res.json({ success: true, ...summary });
    }

    // Find item in cart
    const item = req.session.cart.find(i => i.productId === prodId);
    if (!item) {
      return res.status(404).json({ success: false, message: 'Item not found in cart' });
    }

    // Check stock availability
    const product = db.prepare('SELECT stock FROM products WHERE id = ?').get(prodId);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    if (qty > product.stock) {
      return res.status(400).json({ 
        success: false, 
        message: `Insufficient stock. Available: ${product.stock}` 
      });
    }

    // Update quantity
    item.quantity = qty;

    const summary = getCartSummary(req.session.cart);
    res.json({ success: true, ...summary });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to update cart' });
  }
});

// DELETE /api/cart/remove/:productId - Remove item from cart
router.delete('/remove/:productId', (req, res) => {
  try {
    const prodId = parseInt(req.params.productId);

    if (isNaN(prodId) || prodId <= 0) {
      return res.status(400).json({ success: false, message: 'Invalid product ID' });
    }

    if (!req.session.cart) {
      req.session.cart = [];
    }

    req.session.cart = req.session.cart.filter(i => i.productId !== prodId);
    const summary = getCartSummary(req.session.cart);
    res.json({ success: true, ...summary });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to remove item from cart' });
  }
});

// DELETE /api/cart/clear - Clear entire cart
router.delete('/clear', (req, res) => {
  try {
    req.session.cart = [];
    res.json({ success: true, cart: [], total: 0, count: 0 });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to clear cart' });
  }
});

module.exports = router;
