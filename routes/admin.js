const express = require('express');
const router = express.Router();

// Valid order statuses
const VALID_ORDER_STATUSES = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'];

// Admin-only middleware
const adminOnly = (req, res, next) => {
  if (req.session.userRole !== 'admin') {
    return res.status(401).json({ success: false, message: 'Please login as admin to continue' });
  }
  next();
};

// GET /api/admin/stats - Get dashboard statistics
router.get('/stats', adminOnly, (req, res) => {
  try {
    const db = req.app.locals.db;
    
    const totalOrders = db.prepare('SELECT COUNT(*) as count FROM orders').get().count;
    const rev = db.prepare('SELECT SUM(total) as sum FROM orders').get();
    const totalRevenue = rev.sum || 0;
    const totalProducts = db.prepare('SELECT COUNT(*) as count FROM products').get().count;
    const totalUsers = db.prepare('SELECT COUNT(*) as count FROM users WHERE role = "customer"').get().count;
    const pendingOrders = db.prepare('SELECT COUNT(*) as count FROM orders WHERE status = "pending"').get().count;
    const recentOrders = db.prepare('SELECT * FROM orders ORDER BY id DESC LIMIT 5').all();
    
    res.json({ 
      success: true, 
      stats: { 
        totalOrders, 
        totalRevenue, 
        totalProducts, 
        totalUsers, 
        pendingOrders 
      }, 
      recentOrders 
    });
  } catch (error) {
    console.error('Admin stats error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch statistics' });
  }
});

// GET /api/admin/orders - Get all orders
router.get('/orders', adminOnly, (req, res) => {
  try {
    const db = req.app.locals.db;
    const orders = db.prepare('SELECT * FROM orders ORDER BY id DESC').all();
    res.json({ success: true, orders });
  } catch (error) {
    console.error('Admin orders fetch error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch orders' });
  }
});

// PUT /api/admin/orders/:id/status - Update order status
router.put('/orders/:id/status', adminOnly, (req, res) => {
  try {
    const db = req.app.locals.db;
    const { status } = req.body;
    const orderId = parseInt(req.params.id);

    // Validate order ID
    if (isNaN(orderId) || orderId <= 0) {
      return res.status(400).json({ success: false, message: 'Invalid order ID' });
    }

    // Validate status
    if (!status || !VALID_ORDER_STATUSES.includes(status)) {
      return res.status(400).json({ 
        success: false, 
        message: `Invalid status. Must be one of: ${VALID_ORDER_STATUSES.join(', ')}` 
      });
    }

    // Check if order exists
    const order = db.prepare('SELECT id FROM orders WHERE id = ?').get(orderId);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    // Update status
    db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(status, orderId);
    res.json({ success: true, message: 'Order status updated' });
  } catch (error) {
    console.error('Admin order status update error:', error);
    res.status(500).json({ success: false, message: 'Failed to update order status' });
  }
});

// GET /api/admin/products - Get all products
router.get('/products', adminOnly, (req, res) => {
  try {
    const db = req.app.locals.db;
    const products = db.prepare(
      'SELECT p.*, c.name as category_name FROM products p LEFT JOIN categories c ON p.category_id = c.id ORDER BY p.id DESC'
    ).all();
    res.json({ success: true, products });
  } catch (error) {
    console.error('Admin products fetch error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch products' });
  }
});

// POST /api/admin/products - Add new product
router.post('/products', adminOnly, (req, res) => {
  try {
    const db = req.app.locals.db;
    const { name, description, price, original_price, stock, category_id, unit, featured } = req.body;

    // Validate required fields
    if (!name || name.trim() === '') {
      return res.status(400).json({ success: false, message: 'Product name is required' });
    }

    if (!price || isNaN(parseFloat(price)) || parseFloat(price) <= 0) {
      return res.status(400).json({ success: false, message: 'Valid price is required' });
    }

    if (!category_id || isNaN(parseInt(category_id)) || parseInt(category_id) <= 0) {
      return res.status(400).json({ success: false, message: 'Valid category is required' });
    }

    // Validate category exists
    const category = db.prepare('SELECT id FROM categories WHERE id = ?').get(parseInt(category_id));
    if (!category) {
      return res.status(400).json({ success: false, message: 'Category does not exist' });
    }

    // Validate stock
    const stockValue = stock ? parseInt(stock) : 0;
    if (isNaN(stockValue) || stockValue < 0) {
      return res.status(400).json({ success: false, message: 'Stock must be a non-negative number' });
    }

    // Insert product
    const result = db.prepare(
      'INSERT INTO products (name, description, price, original_price, stock, category_id, unit, featured) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(
      name.trim(), 
      description || '', 
      parseFloat(price), 
      original_price ? parseFloat(original_price) : null, 
      stockValue, 
      parseInt(category_id), 
      unit || 'piece', 
      featured ? 1 : 0
    );

    res.json({ success: true, message: 'Product added successfully', id: result.lastInsertRowid });
  } catch (error) {
    console.error('Admin product add error:', error);
    res.status(500).json({ success: false, message: 'Failed to add product' });
  }
});

// PUT /api/admin/products/:id - Update product
router.put('/products/:id', adminOnly, (req, res) => {
  try {
    const db = req.app.locals.db;
    const { name, description, price, original_price, stock, category_id, unit, featured } = req.body;
    const productId = parseInt(req.params.id);

    // Validate product ID
    if (isNaN(productId) || productId <= 0) {
      return res.status(400).json({ success: false, message: 'Invalid product ID' });
    }

    // Check if product exists
    const product = db.prepare('SELECT id FROM products WHERE id = ?').get(productId);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    // Validate required fields
    if (!name || name.trim() === '') {
      return res.status(400).json({ success: false, message: 'Product name is required' });
    }

    if (!price || isNaN(parseFloat(price)) || parseFloat(price) <= 0) {
      return res.status(400).json({ success: false, message: 'Valid price is required' });
    }

    if (!category_id || isNaN(parseInt(category_id)) || parseInt(category_id) <= 0) {
      return res.status(400).json({ success: false, message: 'Valid category is required' });
    }

    // Validate category exists
    const category = db.prepare('SELECT id FROM categories WHERE id = ?').get(parseInt(category_id));
    if (!category) {
      return res.status(400).json({ success: false, message: 'Category does not exist' });
    }

    // Validate stock
    const stockValue = stock !== undefined ? parseInt(stock) : 0;
    if (isNaN(stockValue) || stockValue < 0) {
      return res.status(400).json({ success: false, message: 'Stock must be a non-negative number' });
    }

    // Update product
    db.prepare(
      'UPDATE products SET name=?, description=?, price=?, original_price=?, stock=?, category_id=?, unit=?, featured=? WHERE id=?'
    ).run(
      name.trim(), 
      description || '', 
      parseFloat(price), 
      original_price ? parseFloat(original_price) : null, 
      stockValue, 
      parseInt(category_id), 
      unit || 'piece', 
      featured ? 1 : 0, 
      productId
    );

    res.json({ success: true, message: 'Product updated successfully' });
  } catch (error) {
    console.error('Admin product update error:', error);
    res.status(500).json({ success: false, message: 'Failed to update product' });
  }
});

// DELETE /api/admin/products/:id - Delete product
router.delete('/products/:id', adminOnly, (req, res) => {
  try {
    const db = req.app.locals.db;
    const productId = parseInt(req.params.id);

    // Validate product ID
    if (isNaN(productId) || productId <= 0) {
      return res.status(400).json({ success: false, message: 'Invalid product ID' });
    }

    // Check if product exists
    const product = db.prepare('SELECT id FROM products WHERE id = ?').get(productId);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    // Delete product
    db.prepare('DELETE FROM products WHERE id = ?').run(productId);
    res.json({ success: true, message: 'Product deleted successfully' });
  } catch (error) {
    console.error('Admin product delete error:', error);
    res.status(500).json({ success: false, message: 'Failed to delete product' });
  }
});

// GET /api/admin/users - Get all users
router.get('/users', adminOnly, (req, res) => {
  try {
    const db = req.app.locals.db;
    const users = db.prepare('SELECT id, name, email, phone, role, created_at FROM users ORDER BY id DESC').all();
    res.json({ success: true, users });
  } catch (error) {
    console.error('Admin users fetch error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch users' });
  }
});

module.exports = router;
