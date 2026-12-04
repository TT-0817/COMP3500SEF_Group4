# Logistics Management System (LMS) — COMP3500SEF Group 4

A full-stack web-based **Logistics Management System (LMS)** built with **Node.js, Express, MongoDB**, and **HTML/CSS/JavaScript**. The system supports role-based user authentication, freight order management, warehouse inventory tracking, automated and manual shipment scheduling, real-time package tracking with buyer notifications, and Excel (`.xlsx`) report generation.

---

## Key Features

### 1. Authentication & Role-Based Access Control
* User registration, login, and profile management using **JWT (JSON Web Tokens)** and `bcryptjs` password hashing.
* Supports four user roles (`admin`, `manager`, `staff`, `customer`) with tailored dashboard navigation and access permissions.

### 2. Freight Order Management (`freight-orders.html`)
* Create, view, update status (`Pending`, `In Transit`, `Delivered`, `Cancelled`), and delete freight orders.
* Automatic unique order number generation (`FO-...`).

### 3. Inventory Management (`inventory.html`)
* Manage warehouse stock items with auto-generated or custom SKUs, categories, units, and storage locations.
* Real-time quantity adjustments (`+` / `-`) and automatic **Low Stock Alerts** when stock drops to or below the minimum threshold.

### 4. Shipment Scheduling (`scheduling.html`)
* **Auto-Scheduling:** Automatically assigns pending orders to drivers/vehicles, infers delivery methods based on destination, and generates unique tracking numbers (`TRK-YYYYMMDD-XXXX`).
* **Manual Scheduling & Management:** Create, filter, edit, and delete delivery schedules across multiple delivery methods (`Standard`, `Express`, `Air Freight`, `Sea Freight`, `Self-Pickup`).
* **Synchronized Status Updates:** Updating delivery status automatically updates the linked `FreightOrder` status, appends an entry to the logistics timeline, and logs a buyer status notification.

### 5. Package Tracking (`tracking.html`)
* Look up shipments using either an **Order Number** (`FO-...`) or **Tracking Number** (`TRK-...`).
* Displays current logistics status, a reverse-chronological **Logistics Timeline**, **Buyer Information**, and a **Status Notification** log with manual notification sending and read/unread tracking.

### 6. Excel Reporting (`reports.html`)
* Live summary metrics for total orders, inventory levels (including low-stock counts), and delivery completion.
* One-click `.xlsx` export powered by `ExcelJS` for:
  * **Orders Report** (`Orders_Report_YYYY-MM-DD.xlsx`)
  * **Inventory Report** (`Inventory_Report_YYYY-MM-DD.xlsx` — highlights low-stock rows in red)
  * **Delivery Report** (`Delivery_Report_YYYY-MM-DD.xlsx`)
  * **All-in-One Report** (`LMS_Full_Report_YYYY-MM-DD.xlsx` — combines all three sheets into a single workbook)

---

## Project Structure

```text
COMP3500SEF_Group4/
├── README.md
├── lms-backend/
│   ├── .gitignore
│   ├── config.js                  # Environment configuration & defaults
│   ├── config/
│   │   └── database.js            # MongoDB connection setup
│   ├── middleware/
│   │   ├── auth.js                # JWT authentication middleware
│   │   └── roleCheck.js           # Role-based authorization middleware
│   ├── models/
│   │   ├── DeliverySchedule.js    # Delivery schedule, tracking history & notifications schema
│   │   ├── FreightOrder.js        # Freight order schema
│   │   ├── Inventory.js           # Warehouse inventory schema
│   │   └── User.js                # User account & profile schema
│   ├── routes/
│   │   ├── authRoutes.js          # /api/auth
│   │   ├── freightOrderRoutes.js  # /api/freight-orders
│   │   ├── inventoryRoutes.js     # /api/inventory
│   │   ├── profileRoutes.js       # /api/profile
│   │   ├── reportRoutes.js        # /api/reports
│   │   ├── scheduleRoutes.js      # /api/schedules
│   │   └── trackingRoutes.js      # /api/tracking
│   ├── package.json
│   └── server.js                  # Express server & static frontend hosting
└── lms-frontend/
    ├── css/
    │   └── style.css              # Shared application stylesheet
    ├── js/
    │   ├── api.js                 # Fetch wrapper & JWT token helper
    │   ├── auth.js                # Login, registration & session handling
    │   ├── freight-orders.js      # Freight order UI logic
    │   ├── inventory.js           # Inventory & low-stock UI logic
    │   ├── profile.js             # User profile UI logic
    │   ├── reports.js             # Report summary & Excel download helper
    │   ├── scheduling.js          # Auto/manual scheduling & status UI logic
    │   └── tracking.js            # Shipment lookup & notification UI logic
    ├── index.html                 # Login page
    ├── register.html              # Registration page
    ├── dashboard.html             # Role-based main dashboard
    ├── profile.html               # User profile page
    ├── freight-orders.html        # Freight order management page
    ├── inventory.html             # Inventory management page
    ├── scheduling.html            # Shipment scheduling page
    ├── tracking.html              # Package tracking page
    └── reports.html               # Excel reporting page
```

---

## Getting Started

### Prerequisites
* [Node.js](https://nodejs.org/) (v18 or later recommended)
* A **MongoDB Atlas** cluster URI or a local **MongoDB** instance

### Installation & Setup

1. **Clone the repository**
   ```bash
   git clone https://github.com/tt-0817/comp3500sef_group4.git
   cd comp3500sef_group4/lms-backend
   ```

2. **Install backend dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   Create a `.env` file inside `lms-backend/` with the following variables:
   ```env
   MONGO_URI=mongodb+srv://<username>:<password>@<cluster-url>/lms
   JWT_SECRET=your_jwt_secret_key
   JWT_EXPIRE=7d
   PORT=3000
   ```
   *(Note: `.env` and `node_modules/` are ignored by Git via `.gitignore`.)*

4. **Start the server**
   ```bash
   npm start
   ```
   The backend API and frontend web pages will both be served at **`http://localhost:3000`**.

5. **Access the application**
   Open `http://localhost:3000` in your browser, register an account (select **Admin** or **Manager** to access all modules), and log in.

---

## API Endpoints Overview

| Module | Base Path | Key Endpoints |
| :--- | :--- | :--- |
| **Health Check** | `/api/health` | `GET /` |
| **Authentication** | `/api/auth` | `POST /register`, `POST /login`, `GET /me` |
| **User Profile** | `/api/profile` | `GET /`, `PUT /`, `PUT /password` |
| **Freight Orders** | `/api/freight-orders` | `GET /`, `POST /`, `PATCH /:id/status`, `DELETE /:id` |
| **Inventory** | `/api/inventory` | `GET /`, `GET /alerts`, `POST /`, `PATCH /:id/quantity`, `DELETE /:id` |
| **Scheduling** | `/api/schedules` | `GET /`, `POST /auto-schedule`, `POST /`, `PUT /:id`, `PATCH /:id/status`, `DELETE /:id` |
| **Tracking** | `/api/tracking` | `GET /`, `GET /:code`, `POST /:id/notify`, `PATCH /:id/notifications/:notifId/read` |
| **Reports** | `/api/reports` | `GET /summary`, `GET /orders/excel`, `GET /inventory/excel`, `GET /delivery/excel`, `GET /all/excel` |
