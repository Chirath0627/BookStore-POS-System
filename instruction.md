# Bookstore POS System - Project Requirements & Instructions

## 1. Project Overview

A lightweight, browser-based Point of Sale (POS) system designed for a bookstore that handles both **Wholesale** and **Retail** operations. The system will manage inventory purchased from authors and handle sales to end customers and bulk buyers.

---

## 2. Business Requirements (Functional)

### A. Inventory Management

- **Book Registry:** Ability to add books with details: Title, Author, ISBN, Category.
- **Dual Pricing:** Maintain two price points for every book:
  - Wholesale Price (Bulk purchase price).
  - Retail Price (Selling price for single units).
- **Stock Tracking:** Real-time stock levels that update automatically during purchases and sales.
- **Low Stock Alerts:** Visual indicators when a book's quantity falls below a defined threshold.

### B. Procurement (Purchasing from Authors)

- **Supplier/Author Records:** Store author contact details.
- **Purchase Orders:** Record when books are bought in bulk from authors.
- **Cost Management:** Track the total investment spent on purchasing stock.

### C. Sales Management

- **Retail POS Interface:** \* Search books by Name or ISBN.
  - Add items to a virtual cart.
  - Apply discounts (percentage or fixed amount).
  - Generate a simple digital receipt.
- **Wholesale Invoicing:**
  - Ability to select a "Wholesale" mode where the system automatically applies the wholesale price.
  - Customer name and contact tracking for bulk buyers.

### D. Reporting & Analytics

- **Daily Sales Report:** Total revenue earned today.
- **Profit Calculation:** (Selling Price - Cost Price) tracking.
- **Stock Report:** List of all books currently in the shop and their value.

---

## 3. Technical Requirements (Non-Functional)

### A. Tech Stack

- **Frontend:** HTML5, CSS3.
- **Styling:** Tailwind CSS (via CDN or CLI) for modern, responsive UI.
- **Logic:** Vanilla JavaScript (ES6+).
- **Database:** **Dexie.js** (A wrapper for IndexedDB) to store all data locally in the browser.

### B. System Architecture

- **Offline-First:** The system must work without an internet connection once loaded.
- **Data Persistence:** Data must remain even if the browser tab is closed.
- **Export/Import:** A feature to export the database as a JSON file for backup purposes.

---

## 4. Database Schema (Dexie.js Structure)

The system should initialize a Dexie database named `BookstoreDB` with the following tables:

- **books:** `++id, title, author, isbn, wholesalePrice, retailPrice, quantity, category`
- **sales:** `++id, date, items, totalAmount, type (retail/wholesale), discount`
- **purchases:** `++id, date, authorName, totalCost, itemsBought`

---

## 5. User Interface (UI) Modules

1.  **Dashboard:** Summary cards showing Total Stock, Today’s Sales, and Low Stock count.
2.  **Inventory Page:** A table to view, edit, and delete books.
3.  **Sales Terminal:** A split-screen view with a searchable book list on one side and a cart/checkout on the other.
4.  **Reports Page:** Simple date-filtered lists of sales and profit summaries.

---

## 6. Implementation Steps for Developer

1.  **Setup:** Create `index.html` and link Tailwind CSS and Dexie.js.
2.  **DB Initialization:** Write the script to create the `BookstoreDB`.
3.  **CRUD Operations:** Create functions to Add, Read, Update, and Delete books.
4.  **Sales Logic:** Write a function that:
    - Reduces the `quantity` in the `books` table.
    - Adds a record to the `sales` table.
5.  **UI Interactivity:** Use JavaScript to dynamically update the HTML tables and totals when data changes.
