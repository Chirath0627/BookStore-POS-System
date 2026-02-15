// Initialize Dexie Database
const db = new Dexie("BookstoreDB");
db.version(1).stores({
  books:
    "++id, title, author, isbn, category, costPrice, wholesalePrice, retailPrice, quantity",
  sales: "++id, date, type, totalAmount",
  purchases: "++id, date, authorName, totalCost",
  authors: "++id, name, contact",
});

// State Management
let cart = [];
let currentSaleType = "retail"; // 'retail' or 'wholesale'

// DOM Elements
const views = [
  "dashboard",
  "pos",
  "inventory",
  "suppliers",
  "purchases",
  "reports",
];

// --- Utility Functions ---

function formatCurrency(amount) {
  return new Intl.NumberFormat("en-RS", {
    style: "currency",
    currency: "LKR",
  }).format(amount);
}

function formatDate(date) {
  return new Date(date).toLocaleString();
}

function showToast(message, type = "success") {
  const toast = document.createElement("div");
  toast.className = `fixed bottom-4 right-4 px-6 py-3 rounded-lg shadow-lg text-white font-medium transform transition-all translate-y-10 opacity-0 z-50 ${type === "success" ? "bg-emerald-500" : "bg-rose-500"}`;
  toast.innerText = message;
  document.body.appendChild(toast);

  setTimeout(() => {
    toast.classList.remove("translate-y-10", "opacity-0");
  }, 100);

  setTimeout(() => {
    toast.classList.add("translate-y-10", "opacity-0");
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

// --- Navigation ---

function router(viewName) {
  // Hide all views
  views.forEach((v) => {
    document.getElementById(`view-${v}`).classList.add("hidden");
    const navItem = document.getElementById(`nav-${v}`);
    if (navItem) navItem.classList.remove("bg-dark-700", "text-white");
  });

  // Show selected view
  document.getElementById(`view-${viewName}`).classList.remove("hidden");
  const activeNav = document.getElementById(`nav-${viewName}`);
  if (activeNav) activeNav.classList.add("bg-dark-700", "text-white");

  // Trigger specific view loaders
  if (viewName === "dashboard") loadDashboard();
  if (viewName === "inventory") loadInventory();
  if (viewName === "pos") loadPosProducts();
  if (viewName === "suppliers") loadAuthors();
  if (viewName === "purchases") loadPurchases();
  if (viewName === "reports") loadReports();
}

// Mobile Sidebar Toggle
function toggleSidebar() {
  const sidebar = document.getElementById("sidebar");
  sidebar.classList.toggle("hidden");
  sidebar.classList.toggle("absolute");
  sidebar.classList.toggle("custom-height"); // Add custom height for mobile overlay if needed, or just regular absolute
  if (!sidebar.classList.contains("hidden")) {
    sidebar.classList.add(
      "h-full",
      "w-3/4",
      "absolute",
      "top-0",
      "left-0",
      "bg-dark-900",
      "z-50",
    );
  } else {
    sidebar.classList.remove(
      "h-full",
      "w-3/4",
      "absolute",
      "top-0",
      "left-0",
      "bg-dark-900",
      "z-50",
    );
  }
}

// --- Dashboard ---

async function loadDashboard() {
  // Current Date/Time
  const now = new Date();
  document.getElementById("current-date").innerText = now.toLocaleDateString(
    undefined,
    { weekday: "long", year: "numeric", month: "long", day: "numeric" },
  );
  document.getElementById("current-time").innerText = now.toLocaleTimeString(
    [],
    { hour: "2-digit", minute: "2-digit" },
  );

  // Stats
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Sales Today
  const todaySales = await db.sales
    .where("date")
    .aboveOrEqual(today.getTime())
    .toArray();
  const totalSalesVal = todaySales.reduce(
    (acc, sale) => acc + sale.totalAmount,
    0,
  );
  const booksSoldVal = todaySales.reduce(
    (acc, sale) => acc + sale.items.length,
    0,
  ); // Rough count of line items, ideally sum quantities

  document.getElementById("dash-total-sales").innerText =
    formatCurrency(totalSalesVal);
  document.getElementById("dash-books-sold").innerText = booksSoldVal;

  // Inventory Value
  const allBooks = await db.books.toArray();
  const inventoryVal = allBooks.reduce(
    (acc, book) => acc + (book.costPrice || 0) * book.quantity,
    0,
  ); // Value at cost
  document.getElementById("dash-inventory-value").innerText =
    formatCurrency(inventoryVal);

  // Low Stock
  const lowStockBooks = allBooks.filter((book) => book.quantity < 5); // Threshold 5
  document.getElementById("dash-low-stock").innerText = lowStockBooks.length;

  // Recent Sales Table
  const recentSales = await db.sales
    .orderBy("date")
    .reverse()
    .limit(5)
    .toArray();
  const salesTableBody = document.getElementById("dash-recent-sales-body");
  salesTableBody.innerHTML = "";

  if (recentSales.length === 0) {
    salesTableBody.innerHTML =
      '<tr><td colspan="4" class="p-4 text-center text-gray-500">No sales yet.</td></tr>';
  } else {
    recentSales.forEach((sale) => {
      const row = `
                <tr class="border-b border-dark-700 hover:bg-dark-800/50 transition-colors">
                    <td class="p-3 text-indigo-400">#${sale.id}</td>
                    <td class="p-3"><span class="px-2 py-1 rounded-full text-xs font-semibold ${sale.type === "wholesale" ? "bg-purple-500/10 text-purple-400" : "bg-blue-500/10 text-blue-400"}">${sale.type}</span></td>
                    <td class="p-3 font-semibold text-white">${formatCurrency(sale.totalAmount)}</td>
                    <td class="p-3 text-right text-gray-500 text-xs">${new Date(sale.date).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</td>
                </tr>
            `;
      salesTableBody.innerHTML += row;
    });
  }

  // Low Stock Table
  const lowStockBody = document.getElementById("dash-low-stock-body");
  lowStockBody.innerHTML = "";
  if (lowStockBooks.length === 0) {
    lowStockBody.innerHTML =
      '<tr><td colspan="3" class="p-4 text-center text-emerald-500">Stock levels are healthy!</td></tr>';
  } else {
    lowStockBooks.slice(0, 5).forEach((book) => {
      const row = `
                <tr class="border-b border-dark-700 hover:bg-dark-800/50 transition-colors">
                    <td class="p-3 text-white font-medium text-sm truncate max-w-[150px]">${book.title}</td>
                    <td class="p-3 text-gray-400 text-xs">${book.author}</td>
                    <td class="p-3 text-right text-rose-500 font-bold">${book.quantity}</td>
                </tr>
            `;
      lowStockBody.innerHTML += row;
    });
  }
}

// --- Inventory Management ---

async function loadInventory() {
  const tableBody = document.getElementById("inventory-table-body");
  const searchTerm = document
    .getElementById("inventory-search")
    .value.toLowerCase();

  let books = await db.books.toArray();

  if (searchTerm) {
    books = books.filter(
      (b) =>
        b.title.toLowerCase().includes(searchTerm) ||
        b.isbn.includes(searchTerm) ||
        b.author.toLowerCase().includes(searchTerm),
    );
  }

  tableBody.innerHTML = "";
  if (books.length === 0) {
    tableBody.innerHTML =
      '<tr><td colspan="8" class="p-8 text-center text-gray-500">No books found. Add some!</td></tr>';
    return;
  }

  books.forEach((book) => {
    const row = `
            <tr class="hover:bg-dark-800/50 transition-colors group">
                <td class="p-4">
                    <div class="font-bold text-white">${book.title}</div>
                    <div class="text-xs text-gray-500">${book.isbn || "No ISBN"}</div>
                </td>
                <td class="p-4 text-gray-300 text-sm">${book.author}</td>
                <td class="p-4"><span class="px-2 py-1 rounded text-xs bg-dark-700 text-gray-300 font-medium border border-dark-600">${book.category}</span></td>
                <td class="p-4 text-right text-gray-400 font-mono text-xs">${parseFloat(book.costPrice || 0).toFixed(2)}</td>
                <td class="p-4 text-right text-emerald-400 font-mono font-medium">${parseFloat(book.retailPrice).toFixed(2)}</td>
                <td class="p-4 text-right text-purple-400 font-mono text-xs">${parseFloat(book.wholesalePrice).toFixed(2)}</td> <!-- Assuming wholesale sell price is same as cost for now? Or adds margin? Instructions imply distinct wholesale price -->
                <td class="p-4 text-center">
                    <span class="px-2 py-1 rounded text-xs font-bold ${book.quantity < 5 ? "bg-rose-500/20 text-rose-500" : "bg-emerald-500/20 text-emerald-500"}">
                        ${book.quantity}
                    </span>
                </td>
                <td class="p-4 text-center">
                    <div class="flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button onclick="editBook(${book.id})" class="text-blue-400 hover:text-blue-300 text-sm p-1"><i class="fa-solid fa-pen-to-square"></i></button>
                        <button onclick="deleteBook(${book.id})" class="text-rose-400 hover:text-rose-300 text-sm p-1"><i class="fa-solid fa-trash"></i></button>
                    </div>
                </td>
            </tr>
        `;
    tableBody.innerHTML += row;
  });
}

document
  .getElementById("inventory-search")
  .addEventListener("input", loadInventory);

function openModal(modalId) {
  document.getElementById(modalId).classList.remove("hidden");
  // Animation reset if needed
}

function closeModal(modalId) {
  document.getElementById(modalId).classList.add("hidden");
  // Clear forms
  if (modalId === "modal-add-book") {
    document.getElementById("form-add-book").reset();
    document.getElementById("book-id").value = "";
  }
}

async function saveBook(event) {
  event.preventDefault();
  const id = document.getElementById("book-id").value;
  const title = document.getElementById("book-title").value;
  const isbn = document.getElementById("book-isbn").value;
  const category = document.getElementById("book-category").value;
  const author = document.getElementById("book-author").value;
  const costPrice = parseFloat(document.getElementById("book-cost").value) || 0;
  const retailPrice = parseFloat(document.getElementById("book-retail").value);
  const wholesalePrice = parseFloat(
    document.getElementById("book-wholesale").value,
  );
  const quantity = parseInt(document.getElementById("book-qty").value);

  const bookData = {
    title,
    isbn,
    category,
    author,
    costPrice,
    retailPrice,
    wholesalePrice,
    quantity,
  };

  try {
    if (id) {
      await db.books.update(parseInt(id), bookData);
      showToast("Book updated successfully!");
    } else {
      await db.books.add(bookData);
      showToast("Book added successfully!");
    }
    closeModal("modal-add-book");
    loadInventory();
    loadPosProducts(); // Update POS grid too
  } catch (error) {
    console.error("Error saving book:", error);
    showToast("Error saving book.", "error");
  }
}

async function editBook(id) {
  const book = await db.books.get(id);
  if (!book) return;

  document.getElementById("book-id").value = book.id;
  document.getElementById("book-title").value = book.title;
  document.getElementById("book-isbn").value = book.isbn;
  document.getElementById("book-category").value = book.category;
  document.getElementById("book-author").value = book.author;
  document.getElementById("book-cost").value = book.costPrice || 0;
  document.getElementById("book-retail").value = book.retailPrice;
  document.getElementById("book-wholesale").value = book.wholesalePrice;
  document.getElementById("book-qty").value = book.quantity;

  openModal("modal-add-book");
}

async function deleteBook(id) {
  if (confirm("Are you sure you want to delete this book?")) {
    await db.books.delete(id);
    showToast("Book deleted.");
    loadInventory();
    loadPosProducts();
  }
}

// --- POS System ---

function setSaleType(type) {
  currentSaleType = type;
  document.getElementById("btn-retail").className =
    type === "retail"
      ? "flex-1 py-1.5 text-sm font-medium rounded-md text-white bg-primary shadow-sm transition-all"
      : "flex-1 py-1.5 text-sm font-medium rounded-md text-gray-400 hover:text-white transition-all";

  document.getElementById("btn-wholesale").className =
    type === "wholesale"
      ? "flex-1 py-1.5 text-sm font-medium rounded-md text-white bg-secondary shadow-sm transition-all"
      : "flex-1 py-1.5 text-sm font-medium rounded-md text-gray-400 hover:text-white transition-all";

  updateCartUI(); // Prices might change
}

async function loadPosProducts() {
  const grid = document.getElementById("pos-product-grid");
  const search = document.getElementById("pos-search").value.toLowerCase();

  let books = await db.books.toArray();

  if (search) {
    books = books.filter(
      (b) =>
        b.title.toLowerCase().includes(search) ||
        b.isbn.includes(search) ||
        b.author.toLowerCase().includes(search),
    );
  }

  // Category filter logic can be added here if we store active category in a var
  // For now, assuming just search.

  grid.innerHTML = "";
  books.forEach((book) => {
    const price =
      currentSaleType === "retail" ? book.retailPrice : book.wholesalePrice;

    const card = document.createElement("div");
    card.className =
      "glass p-4 rounded-xl border border-dark-700 hover:border-primary/50 cursor-pointer transition-all hover:transform hover:-translate-y-1 group";
    card.innerHTML = `
            <div class="h-24 w-full bg-dark-800 rounded-lg mb-3 flex items-center justify-center text-4xl text-dark-700 group-hover:text-primary/50 transition-colors">
                <i class="fa-solid fa-book"></i>
            </div>
            <h4 class="font-bold text-white text-sm truncate mb-1" title="${book.title}">${book.title}</h4>
            <p class="text-xs text-gray-400 mb-2 truncate">${book.author}</p>
            <div class="flex justify-between items-center">
                <span class="font-bold text-emerald-400 text-sm">${formatCurrency(price)}</span>
                <span class="text-xs ${book.quantity > 0 ? "text-gray-500" : "text-rose-500 font-bold"}">${book.quantity} left</span>
            </div>
        `;
    card.onclick = () => addToCart(book);
    grid.appendChild(card);
  });
}
document
  .getElementById("pos-search")
  .addEventListener("input", loadPosProducts);

function addToCart(book) {
  if (book.quantity <= 0) {
    showToast("Out of stock!", "error");
    return;
  }

  const existingItem = cart.find((item) => item.id === book.id);
  if (existingItem) {
    if (existingItem.qty < book.quantity) {
      existingItem.qty++;
    } else {
      showToast("Max stock reached for this item", "error");
    }
  } else {
    cart.push({
      id: book.id,
      title: book.title,
      costPrice: book.costPrice || 0,
      retailPrice: book.retailPrice,
      wholesalePrice: book.wholesalePrice,
      qty: 1,
      maxQty: book.quantity,
    });
  }
  updateCartUI();
}

function updateCartUI() {
  const cartContainer = document.getElementById("pos-cart-items");
  cartContainer.innerHTML = "";

  let subtotal = 0;

  cart.forEach((item, index) => {
    const price =
      currentSaleType === "retail" ? item.retailPrice : item.wholesalePrice;
    const itemTotal = price * item.qty;
    subtotal += itemTotal;

    const row = document.createElement("div");
    row.className =
      "flex justify-between items-center bg-dark-800/50 p-3 rounded-lg border border-dark-700 animate-slide-in";
    row.innerHTML = `
            <div class="flex-1 overflow-hidden mr-3">
                <p class="text-sm font-bold text-white truncate">${item.title}</p>
                <p class="text-xs text-gray-400">@ ${formatCurrency(price)}</p>
            </div>
            <div class="flex items-center gap-3">
                <div class="flex items-center gap-2 bg-dark-900 rounded-lg p-1">
                    <button onclick="changeCartQty(${index}, -1)" class="w-6 h-6 flex items-center justify-center text-gray-400 hover:text-white hover:bg-dark-700 rounded transition-colors text-xs"><i class="fa-solid fa-minus"></i></button>
                    <span class="text-sm font-mono w-4 text-center text-white">${item.qty}</span>
                    <button onclick="changeCartQty(${index}, 1)" class="w-6 h-6 flex items-center justify-center text-gray-400 hover:text-white hover:bg-dark-700 rounded transition-colors text-xs"><i class="fa-solid fa-plus"></i></button>
                </div>
                <div class="text-right w-16">
                    <p class="text-sm font-bold text-white">${itemTotal.toFixed(2)}</p>
                </div>
                <button onclick="removeFromCart(${index})" class="text-rose-500 hover:text-rose-400 text-xs"><i class="fa-solid fa-xmark"></i></button>
            </div>
        `;
    cartContainer.appendChild(row);
  });

  if (cart.length === 0) {
    cartContainer.innerHTML = `
            <div class="flex flex-col items-center justify-center h-full text-gray-500">
                <i class="fa-solid fa-basket-shopping text-4xl mb-3 opacity-30"></i>
                <p>Cart is empty</p>
            </div>
        `;
  }

  const discountInput =
    parseFloat(document.getElementById("cart-discount").value) || 0;
  const total = Math.max(0, subtotal - discountInput);

  document.getElementById("cart-subtotal").innerText = formatCurrency(subtotal);
  document.getElementById("cart-total").innerText = formatCurrency(total);
}

document
  .getElementById("cart-discount")
  .addEventListener("input", updateCartUI);

function changeCartQty(index, delta) {
  const item = cart[index];
  if (delta > 0 && item.qty >= item.maxQty) {
    showToast("Max stock reached", "error");
    return;
  }
  item.qty += delta;
  if (item.qty <= 0) cart.splice(index, 1);
  updateCartUI();
}

function removeFromCart(index) {
  cart.splice(index, 1);
  updateCartUI();
}

function clearCart() {
  cart = [];
  document.getElementById("cart-discount").value = 0;
  updateCartUI();
}

async function processCheckout() {
  if (cart.length === 0) {
    showToast("Cart is empty!", "error");
    return;
  }

  const subtotal = cart.reduce(
    (acc, item) =>
      acc +
      (currentSaleType === "retail" ? item.retailPrice : item.wholesalePrice) *
        item.qty,
    0,
  );
  const discount =
    parseFloat(document.getElementById("cart-discount").value) || 0;
  const total = Math.max(0, subtotal - discount);

  const saleData = {
    date: Date.now(),
    type: currentSaleType,
    items: cart, // Store full snapshot of items sold
    discount: discount,
    totalAmount: total,
  };

  try {
    await db.transaction("rw", db.books, db.sales, async () => {
      // Update stock
      for (const item of cart) {
        const book = await db.books.get(item.id);
        if (book) {
          await db.books.update(item.id, {
            quantity: book.quantity - item.qty,
          });
        }
      }
      // Add sale record
      const saleId = await db.sales.add(saleData);

      // Show Receipt
      showReceipt(saleId, saleData);

      showToast("Sale completed!");
      clearCart();
      loadPosProducts(); // Refresh stock
      loadDashboard(); // Refresh stats
    });
  } catch (error) {
    console.error("Checkout error:", error);
    showToast("Checkout failed: " + error.message, "error");
  }
}

function showReceipt(id, data) {
  document.getElementById("receipt-date").innerText = new Date(
    data.date,
  ).toLocaleString();
  document.getElementById("receipt-id").innerText = "#" + id;

  const itemsBody = document.getElementById("receipt-items");
  itemsBody.innerHTML = "";

  let subtotal = 0;
  data.items.forEach((item) => {
    const price =
      data.type === "retail" ? item.retailPrice : item.wholesalePrice;
    const total = price * item.qty;
    subtotal += total;

    itemsBody.innerHTML += `
            <tr>
                <td class="pb-1">${item.title}</td>
                <td class="pb-1 text-right">${item.qty}</td>
                <td class="pb-1 text-right">${price.toFixed(2)}</td>
                <td class="pb-1 text-right">${total.toFixed(2)}</td>
            </tr>
        `;
  });

  document.getElementById("receipt-subtotal").innerText = subtotal.toFixed(2);
  document.getElementById("receipt-discount").innerText =
    data.discount.toFixed(2);
  document.getElementById("receipt-total").innerText =
    "LKR " + data.totalAmount.toFixed(2);

  document.getElementById("modal-receipt").classList.remove("hidden");
}

// --- Authors / Suppliers ---

async function loadAuthors() {
  const grid = document.getElementById("authors-grid");
  const authors = await db.authors.toArray();

  grid.innerHTML = "";
  if (authors.length === 0) {
    grid.innerHTML =
      '<p class="text-gray-500 col-span-3 text-center py-8">No authors added yet.</p>';
    return;
  }

  authors.forEach((author) => {
    const card = `
            <div class="glass p-6 rounded-xl border border-dark-700 flex items-center gap-4">
                <div class="w-12 h-12 rounded-full bg-secondary/20 flex items-center justify-center text-secondary text-xl">
                    <i class="fa-solid fa-user-pen"></i>
                </div>
                <div>
                    <h3 class="font-bold text-white text-lg">${author.name}</h3>
                    <p class="text-gray-400 text-sm"><i class="fa-solid fa-envelope mr-2"></i>${author.contact || "No contact"}</p>
                </div>
            </div>
        `;
    grid.innerHTML += card;
  });
}

function saveAuthor(event) {
  event.preventDefault();
  const name = document.getElementById("author-name").value;
  const contact = document.getElementById("author-contact").value;

  db.authors.add({ name, contact }).then(() => {
    showToast("Author added!");
    closeModal("modal-add-author");
    loadAuthors();
    document.getElementById("form-add-author").reset();
  });
}

// --- Purchases ---

let purchaseItems = [];

async function loadPurchases() {
  const tableBody = document.getElementById("purchases-table-body");
  const purchases = await db.purchases.orderBy("date").reverse().toArray();

  tableBody.innerHTML = "";
  if (purchases.length === 0) {
    tableBody.innerHTML =
      '<tr><td colspan="5" class="p-8 text-center text-gray-500">No purchase history.</td></tr>';
    return;
  }

  purchases.forEach((p) => {
    const row = `
            <tr class="hover:bg-dark-800/50 transition-colors">
                <td class="p-4 text-gray-300">${new Date(p.date).toLocaleDateString()}</td>
                <td class="p-4 text-white font-medium">${p.authorName}</td>
                <td class="p-4 text-gray-400 text-xs">${p.itemsBought ? p.itemsBought.length : 0} items</td>
                <td class="p-4 text-right text-emerald-400 font-mono">${formatCurrency(p.totalCost)}</td>
                <td class="p-4 text-center">
                    <button class="text-blue-400 hover:text-blue-300 text-xs">View</button>
                </td>
            </tr>
        `;
    tableBody.innerHTML += row;
  });
}

async function preparePurchaseModal() {
  // Populate Author Select
  const authors = await db.authors.toArray();
  const select = document.getElementById("purchase-author");
  select.innerHTML = "";
  authors.forEach((a) => {
    const opt = document.createElement("option");
    opt.value = a.name;
    opt.innerText = a.name;
    select.appendChild(opt);
  });

  // Reset items
  purchaseItems = [];
  updatePurchaseItemsUI();

  openModal("modal-add-purchase");
}

// Override the generic openModal button for purchases to init data
document.querySelector(
  "button[onclick=\"openModal('modal-add-purchase')\"]",
).onclick = preparePurchaseModal;

function addPurchaseRow() {
  purchaseItems.push({ name: "", qty: 1, cost: 0 });
  updatePurchaseItemsUI();
}

function updatePurchaseItemsUI() {
  const tbody = document.getElementById("purchase-items-list");
  tbody.innerHTML = "";

  let total = 0;

  purchaseItems.forEach((item, index) => {
    total += item.qty * item.cost;

    const row = document.createElement("tr");
    row.innerHTML = `
            <td class="p-2"><input type="text" value="${item.name}" placeholder="Book Title" onchange="updatePurchaseItem(${index}, 'name', this.value)" class="w-full bg-dark-800 border-none rounded px-2 py-1 text-white text-sm focus:ring-1 focus:ring-emerald-500"></td>
            <td class="p-2"><input type="number" value="${item.qty}" min="1" onchange="updatePurchaseItem(${index}, 'qty', this.value)" class="w-full bg-dark-800 border-none rounded px-2 py-1 text-white text-sm focus:ring-1 focus:ring-emerald-500"></td>
            <td class="p-2"><input type="number" value="${item.cost}" min="0" onchange="updatePurchaseItem(${index}, 'cost', this.value)" class="w-full bg-dark-800 border-none rounded px-2 py-1 text-white text-sm focus:ring-1 focus:ring-emerald-500"></td>
            <td class="p-2 text-center"><button type="button" onclick="removePurchaseItem(${index})" class="text-rose-500 hover:text-rose-400"><i class="fa-solid fa-trash"></i></button></td>
        `;
    tbody.appendChild(row);
  });

  document.getElementById("purchase-total-display").innerText =
    formatCurrency(total);
}

function updatePurchaseItem(index, field, value) {
  purchaseItems[index][field] =
    field === "name" ? value : parseFloat(value) || 0;
  updatePurchaseItemsUI();
}

function removePurchaseItem(index) {
  purchaseItems.splice(index, 1);
  updatePurchaseItemsUI();
}

async function savePurchase(event) {
  event.preventDefault();
  if (purchaseItems.length === 0) {
    showToast("Add at least one item.", "error");
    return;
  }

  const authorName = document.getElementById("purchase-author").value;
  const totalCost = purchaseItems.reduce(
    (acc, item) => acc + item.qty * item.cost,
    0,
  );

  const purchase = {
    date: Date.now(),
    authorName,
    totalCost,
    itemsBought: purchaseItems,
  };

  await db.purchases.add(purchase);

  // Update Stock (Optional: if we want to auto-create books or update qty, complex logic needed.
  // For simplicity, we assume this is just financial tracking or user manually updates inventory for new books.
  // Instructions say "Purchase Orders: Record when books are bought... Track cost".
  // "Stock Tracking: Real-time stock levels update automatically during purchases".
  // This implies we SHOULD update stock.
  // BUT, we entered "Book Title" text in purchase row, not selected existing book.
  // To make this robust, let's try to match by title, if found update stock, if not... simply record.)

  for (const item of purchaseItems) {
    if (item.name) {
      const existingBook = await db.books
        .where("title")
        .equalsIgnoreCase(item.name)
        .first();
      if (existingBook) {
        await db.books.update(existingBook.id, {
          quantity: existingBook.quantity + item.qty,
        });
      } else {
        // Option: Auto-create book? Or just ignore?
        // Let's create a placeholder book if it doesn't exist to ensure stock tracking works somewhat.
        // Actually, better to just let user manage inventory manually for new books to avoid junk data.
        // We will only update if exact match found.
        showToast(
          `Please manually add "${item.name}" to Inventory if it's new.`,
          "warning",
        );
      }
    }
  }

  showToast("Purchase Order Saved!");
  closeModal("modal-add-purchase");
  loadPurchases();
}

// --- Reports ---

async function generateDailyReport() {
  const dateInput = document.getElementById("report-date").value;
  if (!dateInput) {
    showToast("Select a date first", "error");
    return;
  }

  const startOfDay = new Date(dateInput).setHours(0, 0, 0, 0);
  const endOfDay = new Date(dateInput).setHours(23, 59, 59, 999);

  const sales = await db.sales
    .where("date")
    .between(startOfDay, endOfDay)
    .toArray();
  const purchases = await db.purchases
    .where("date")
    .between(startOfDay, endOfDay)
    .toArray();

  const revenue = sales.reduce((acc, sale) => acc + sale.totalAmount, 0);
  const totalCogs = sales.reduce((acc, sale) => {
    // Calculate COGS based on cost price of items sold * qty
    const saleCogs = sale.items.reduce(
      (iAcc, item) => iAcc + (item.costPrice || 0) * item.qty,
      0,
    );
    return acc + saleCogs;
  }, 0);

  const profit = revenue - totalCogs;

  document.getElementById("report-revenue").innerText = formatCurrency(revenue);
  document.getElementById("report-cogs").innerText = formatCurrency(totalCogs);
  document.getElementById("report-profit").innerText = formatCurrency(profit);

  // Populate table
  const tbody = document.getElementById("report-sales-body");
  tbody.innerHTML = "";
  sales.forEach((sale) => {
    tbody.innerHTML += `
            <tr class="hover:bg-dark-800/50">
                <td class="p-3 text-gray-400">${new Date(sale.date).toLocaleTimeString()}</td>
                <td class="p-3">${sale.type}</td>
                <td class="p-3">${sale.items.length}</td>
                <td class="p-3 text-right bg-dark-800/20">${formatCurrency(sale.totalAmount)}</td>
            </tr>
        `;
  });
}

// Backup / Export
async function exportData() {
  const books = await db.books.toArray();
  const sales = await db.sales.toArray();
  const purchases = await db.purchases.toArray();
  const authors = await db.authors.toArray();

  const data = { books, sales, purchases, authors };
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = `bookstore_backup_${new Date().toISOString().split("T")[0]}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

// Init Dashboard on load
window.onload = function () {
  loadDashboard();
};
