# Online Shop

![Shop Screenshot](screenshot.png)

E-commerce platform with shopping cart and PayPal integration.

## ✨ Features

- 🛒 Shopping cart with real-time updates
- 💳 PayPal payment integration
- 👤 User authentication (login/register)
- 🔒 Admin panel for product management
- 📦 Product management (add, edit, delete)
- 🖼️ Image upload for products
- 📊 Stock tracking

## 🛠️ Tech Stack

**Backend:**
- Node.js
- Express
- MySQL (TiDB Cloud)
- bcryptjs

**Frontend:**
- EJS templates
- HTML/CSS/JavaScript

**Other:**
- express-session
- PayPal SDK
- multer (file uploads)
- dotenv

## 🚀 Installation

1. Clone the repository:
```bash
git clone https://github.com/your-username/shop.git
cd shop
```

2. Install dependencies:
```bash
npm install
```

3. Create `.env` file:
```env
DB_HOST=your_tidb_host
DB_PORT=4000
DB_USER=your_user
DB_PASSWORD=your_password
DB_NAME=your_database
SESSION_SECRET=your_secret_key
PAYPAL_CLIENT_ID=your_paypal_client_id
PAYPAL_CLIENT_SECRET=your_paypal_secret
PORT=3000
```

4. Run the project:
```bash
npm start
```

5. Open: `http://localhost:3000`

## 🌐 Live Demo

**Live Demo:** [https://online-shop-dvaj.onrender.com](https://online-shop-dvaj.onrender.com)

## 📝 License

MIT
