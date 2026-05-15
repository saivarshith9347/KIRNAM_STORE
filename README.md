# 🛒 Likitha Store - E-Commerce Website

A complete e-commerce website for Kirana, Grocery & Stationery items.

## 🚀 How to Run

### Prerequisites
- Node.js (LTS version recommended)
- Download from: https://nodejs.org/en/download

### Quick Start

**Option 1: Using the launcher (Windows)**
```
Double-click START_STORE.bat
```

**Option 2: Manual start**
```bash
npm install
npm start
```

### Access the Application
- **Store:** http://localhost:3000
- **Admin Panel:** http://localhost:3000/admin

---

## 🔑 Login Credentials

| Role  | Email                  | Password  |
|-------|------------------------|-----------|
| Admin | admin@likitha.com      | admin123  |

---

## 📦 Features

### Customer Features
- Browse 35+ products across 5 categories
- Search products by name
- Filter by category
- Sort by price / name
- Add to cart with quantity control
- Checkout with delivery details
- Cash on Delivery & UPI payment options
- Order tracking
- User registration & login

### Admin Features
- Dashboard with statistics (orders, revenue, products, users)
- Manage all orders & update status
- Add / Edit / Delete products
- View all customers

### Product Categories
1. 🛒 **Kirana & Grocery** - Rice, Dal, Oil, Spices, Sugar, Salt...
2. 🍪 **Snacks & Beverages** - Biscuits, Chips, Noodles, Tea, Coffee...
3. 🧴 **Personal Care** - Soap, Toothpaste, Shampoo, Handwash...
4. ✏️ **Stationery** - Notebooks, Pens, Pencils, Geometry Box, Books...
5. 🏠 **Household** - Dishwash, Toilet Cleaner, Floor Cleaner...

---

## 🛠️ Tech Stack

- **Frontend:** HTML5, CSS3, Vanilla JavaScript
- **Backend:** Node.js + Express.js
- **Database:** SQLite (via sql.js)
- **Authentication:** bcryptjs + express-session
- **Session Storage:** In-memory sessions

---

## 📁 Project Structure (Canonical Root App)

```
likitha-project-main/
├── server.js              # Main Express server (entry point)
├── package.json           # Dependencies and scripts
├── START_STORE.bat        # Windows launcher script
│
├── database/
│   ├── db.js             # Database initialization with sql.js
│   └── store.db          # SQLite database file
│
├── routes/               # Backend API routes
│   ├── products.js       # Product APIs
│   ├── cart.js           # Cart APIs
│   ├── orders.js         # Order APIs
│   ├── auth.js           # Login/Register APIs
│   └── admin.js          # Admin APIs
│
└── public/               # Frontend (static files)
    ├── index.html        # Home page
    ├── cart.html         # Cart page
    ├── checkout.html     # Checkout page
    ├── login.html        # Login page
    ├── register.html     # Register page
    ├── orders.html       # My Orders page
    ├── admin.html        # Admin panel
    └── style.css         # All styles
```

---

## 🔌 API Endpoints

### Products
- `GET /api/products` - Get all products (with filters)
- `GET /api/products/:id` - Get single product
- `GET /api/products/meta/categories` - Get all categories

### Cart
- `GET /api/cart` - Get cart contents
- `POST /api/cart/add` - Add item to cart
- `PUT /api/cart/update` - Update cart item quantity
- `DELETE /api/cart/remove/:productId` - Remove item
- `DELETE /api/cart/clear` - Clear cart

### Orders
- `POST /api/orders/place` - Place new order
- `GET /api/orders/:id` - Get order details
- `GET /api/orders/user/mine` - Get user's orders

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout
- `GET /api/auth/me` - Get current user

### Admin (requires admin role)
- `GET /api/admin/stats` - Dashboard statistics
- `GET /api/admin/orders` - Get all orders
- `PUT /api/admin/orders/:id/status` - Update order status
- `GET /api/admin/products` - Get all products
- `POST /api/admin/products` - Add new product
- `PUT /api/admin/products/:id` - Update product
- `DELETE /api/admin/products/:id` - Delete product
- `GET /api/admin/users` - Get all users

---

## 💾 Database

The application uses **sql.js** (SQLite compiled to WebAssembly) for the database:

- **File:** `database/store.db`
- **Tables:** users, categories, products, orders, order_items
- **Seeding:** Automatic on first run (35+ products, 5 categories, admin user)

---

## 🎯 Key Features

### Delivery Logic
- **Free delivery** for orders ≥ ₹299
- **₹40 delivery charge** for orders < ₹299

### Order Status Flow
- `pending` → `confirmed` → `shipped` → `delivered`
- Can be cancelled at any stage

### Stock Management
- Real-time stock checking
- Prevents over-ordering
- Stock decremented on order placement

---

## 🐛 Troubleshooting

**Port already in use:**
```bash
# Kill process on port 3000 (macOS/Linux)
lsof -ti:3000 | xargs kill -9

# Windows
netstat -ano | findstr :3000
taskkill /PID <PID> /F
```

**Database issues:**
```bash
# Delete and restart (will reseed)
rm database/store.db
npm start
```

**Dependencies issues:**
```bash
# Clean install
rm -rf node_modules package-lock.json
npm install
```

---

## 📝 Notes

- This is the **canonical root application**
- Frontend is in `public/` directory
- Backend API routes are in `routes/` directory
- Database uses `sql.js`, not `better-sqlite3`
- Sessions are stored in-memory (restart clears sessions)
- Default port is 3000 (configurable via PORT env variable)

---

## 📄 License

© 2024 Likitha Store. All rights reserved. Made with ❤️
