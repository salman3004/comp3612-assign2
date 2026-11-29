/*
   COMP 3612 Assignment 2 - Salman's Store single-page app
   Author: Salman Tajammal

   How it works:
   - All views are <article class="view"> elements in index.html; only one is shown at a time.
   - Every clickable element that does something has a data-action attribute
     (and usually a data-value). One click listener looks the action up in
     the "actions" object below, so there is no need for a listener per button.
   - Product data is fetched once and then kept in localStorage.
*/
import { Cart } from "./cart.js";

/* ---------- settings ---------- */
const API_URL = "https://dummyjson.com/products?limit=100";
// localStorage key where the product data is saved
const PRODUCTS_KEY = "products";
// ids of the products shown on the home page
const FEATURED_IDS = [12, 78, 95, 47];
// 5% tax, only charged for Canada
const TAX_RATE = 0.05;
// orders above this amount get free shipping
const FREE_SHIPPING_OVER = 500;
// shipping price for each method and destination
const SHIPPING_COSTS = {
   standard: { canada: 10, usa: 15, international: 20 },
   express: { canada: 25, usa: 25, international: 30 },
   priority: { canada: 35, usa: 50, international: 50 }
};

/* ---------- app state ---------- */
let products = [];
// the product shown in the single product view
let currentProduct = null;
// the shopping cart (see cart.js)
const cart = new Cart();

// formats numbers as prices, e.g. 9.5 -> $9.50
const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

/* ---------- start up ---------- */
init();

/* Load the data, build every view, then show the home view. */
async function init() {
   products = await loadProducts();
   if (products.length === 0) return;

   document.querySelector("#status-message").hidden = true;
   renderFeatured();
   renderCategories();
   renderCategoryFilters();
   renderResults();
   updateCartCount();
   addListeners();
   showView("home");
}

/* Use the products saved in localStorage; if there are none, fetch them once and save them. */
async function loadProducts() {
   const saved = localStorage.getItem(PRODUCTS_KEY);
   if (saved) {
      return JSON.parse(saved);
   }

   try {
      const response = await fetch(API_URL);
      if (!response.ok) {
         throw new Error(`Server responded with ${response.status}`);
      }
      const data = await response.json();
      localStorage.setItem(PRODUCTS_KEY, JSON.stringify(data.products));
      return data.products;
   } catch (error) {
      console.error(error);
      document.querySelector("#status-message").textContent =
         "Sorry, the products could not be loaded. Please check your connection and refresh the page.";
      return [];
   }
}

/* ---------- routing / events ---------- */

/* Each data-action value maps to the function that handles it. */
const actions = {
   "view": value => showView(value),
   "product": value => showProduct(Number(value)),
   "category": value => browseCategory(value),
   "add-to-cart": value => addToCart(Number(value), 1),
   "add-single": () => addToCart(currentProduct.id, readQuantity()),
   "tab": value => showTab(value),
   "remove-filter": (value, element) => removeFilter(element.dataset.filter, value),
   "clear-filters": () => clearFilters(),
   "remove-item": value => removeFromCart(Number(value)),
   "checkout": () => checkout(),
   "about": () => document.querySelector("#about-dialog").showModal(),
   "close-about": () => document.querySelector("#about-dialog").close()
};

/* Set up the event listeners the app needs (clicks, filters, sort, cart). */
function addListeners() {
   document.addEventListener("click", handleClick);
   document.querySelector("#filters").addEventListener("input", renderResults);
   document.querySelector("#sort-select").addEventListener("change", renderResults);
   document.querySelector("#cart-items").addEventListener("change", handleQuantityChange);
   document.querySelector("#shipping-method").addEventListener("change", renderSummary);
   document.querySelector("#shipping-destination").addEventListener("change", renderSummary);
}

/* Find the clicked element's data-action and run the matching function. */
function handleClick(event) {
   const element = event.target.closest("[data-action]");
   if (!element) return;

   event.preventDefault();
   const action = actions[element.dataset.action];
   if (action) {
      action(element.dataset.value, element);
   }
}

/* Show one view and hide all the others. */
function showView(name) {
   for (const view of document.querySelectorAll(".view")) {
      view.hidden = view.id !== name;
   }
   for (const link of document.querySelectorAll(".main-nav a")) {
      link.classList.toggle("active", link.dataset.value === name);
   }
   if (name === "cart") {
      renderCart();
   }
   window.scrollTo(0, 0);
}

/* ---------- helpers ---------- */

/* Return the product with the given id. */
function findProduct(id) {
   return products.find(p => p.id === id);
}

/* "kitchen-accessories" -> "Kitchen Accessories" */
function formatCategory(category) {
   return category
      .split("-")
      .map(word => word[0].toUpperCase() + word.slice(1))
      .join(" ");
}

/* 3.6 -> "★★★★☆" */
function starText(rating) {
   const full = Math.round(rating);
   return "★".repeat(full) + "☆".repeat(5 - full);
}

/* Copy a <template> and return its first element. */
function cloneTemplate(id) {
   return document.querySelector(id).content.firstElementChild.cloneNode(true);
}

/* Build one product card (used by the home view and the browse view). */
function createProductCard(product) {
   const card = cloneTemplate("#product-card-template");
   const img = card.querySelector("img");
   img.src = product.thumbnail;
   img.alt = product.title;
   card.querySelector("h3").textContent = product.title;
   card.querySelector(".price").textContent = money.format(product.price);
   card.querySelector(".card-link").dataset.value = product.id;
   card.querySelector(".add-btn").dataset.value = product.id;
   return card;
}

/* Show a short message in the bottom corner for a few seconds. */
function showToast(message) {
   const toast = document.querySelector("#toast");
   toast.textContent = message;
   toast.classList.add("show");
   setTimeout(() => toast.classList.remove("show"), 2500);
}

/* ---------- home + category views ---------- */

/* Add the featured product cards to the home view. */
function renderFeatured() {
   const list = document.querySelector("#featured-list");
   for (const id of FEATURED_IDS) {
      list.append(createProductCard(findProduct(id)));
   }
}

/* Return a sorted list of category names (a Set removes the duplicates). */
function getCategories() {
   return [...new Set(products.map(p => p.category))].sort();
}

/* Build one card per category, using the first product's picture. */
function renderCategories() {
   const list = document.querySelector("#category-list");
   for (const category of getCategories()) {
      const inCategory = products.filter(p => p.category === category);
      const card = cloneTemplate("#category-card-template");
      const img = card.querySelector("img");
      img.src = inCategory[0].thumbnail;
      img.alt = formatCategory(category);
      card.querySelector("h3").textContent = formatCategory(category);
      card.querySelector(".count").textContent = `${inCategory.length} products`;
      card.dataset.value = category;
      list.append(card);
   }
}

/* Open the browse view showing only one category. */
function browseCategory(category) {
   clearFilters();
   document.querySelector(`#filter-categories input[value="${category}"]`).checked = true;
   renderResults();
   showView("browse");
}

/* ---------- browse view ---------- */

/* Add a checkbox for each category to the filter panel. */
function renderCategoryFilters() {
   const container = document.querySelector("#filter-categories");
   for (const category of getCategories()) {
      const label = document.createElement("label");
      const box = document.createElement("input");
      box.type = "checkbox";
      box.name = "category";
      box.value = category;
      label.append(box, " " + formatCategory(category));
      container.append(label);
   }
}

/* Return the values of the checked boxes with this name. */
function checkedValues(name) {
   return [...document.querySelectorAll(`#filters input[name="${name}"]:checked`)].map(box => box.value);
}

/* Read the current filter settings from the filter form. */
function getFilters() {
   return {
      name: document.querySelector("#filter-name").value.trim().toLowerCase(),
      categories: checkedValues("category"),
      ratings: checkedValues("rating").map(Number),
      over: document.querySelector("#filter-over").value,
      under: document.querySelector("#filter-under").value
   };
}

/* Every filter that is set must match (they are combined with AND). */
function matchesFilters(product, filters) {
   if (filters.name && !product.title.toLowerCase().includes(filters.name)) return false;
   if (filters.categories.length > 0 && !filters.categories.includes(product.category)) return false;
   if (filters.ratings.length > 0 && !filters.ratings.includes(Math.round(product.rating))) return false;
   if (filters.over !== "" && product.price <= Number(filters.over)) return false;
   if (filters.under !== "" && product.price >= Number(filters.under)) return false;
   return true;
}

/* Sort the list by name, price or category. */
function sortProducts(list, sortBy) {
   const compare = {
      name: (a, b) => a.title.localeCompare(b.title),
      price: (a, b) => a.price - b.price,
      category: (a, b) => a.category.localeCompare(b.category) || a.title.localeCompare(b.title)
   };
   return list.sort(compare[sortBy]);
}

/* Filter and sort the products, then show them in the results grid. */
function renderResults() {
   const filters = getFilters();
   const sortBy = document.querySelector("#sort-select").value;
   const matches = sortProducts(products.filter(p => matchesFilters(p, filters)), sortBy);

   const list = document.querySelector("#results-list");
   list.replaceChildren(...matches.map(createProductCard));
   document.querySelector("#results-count").textContent = `${matches.length} of ${products.length} products`;
   document.querySelector("#no-results").hidden = matches.length > 0;
   renderFilterChips(filters);
}

/* Show each active filter as a chip that can be clicked to remove it. */
function renderFilterChips(filters) {
   const chips = [];
   if (filters.name) chips.push(createChip(`Name: "${filters.name}"`, "name", ""));
   for (const c of filters.categories) chips.push(createChip(formatCategory(c), "category", c));
   for (const r of filters.ratings) chips.push(createChip(`${r} star`, "rating", r));
   if (filters.over !== "") chips.push(createChip(`Over $${filters.over}`, "over", ""));
   if (filters.under !== "") chips.push(createChip(`Under $${filters.under}`, "under", ""));
   document.querySelector("#filter-chips").replaceChildren(...chips);
}

/* Make one filter chip button. */
function createChip(text, filter, value) {
   const chip = document.createElement("button");
   chip.className = "chip";
   chip.textContent = text + " ✕";
   chip.dataset.action = "remove-filter";
   chip.dataset.filter = filter;
   chip.dataset.value = value;
   return chip;
}

/* Turn off one filter (uncheck its box or empty its input). */
function removeFilter(filter, value) {
   if (filter === "category" || filter === "rating") {
      document.querySelector(`#filters input[name="${filter}"][value="${value}"]`).checked = false;
   } else {
      document.querySelector(`#filter-${filter}`).value = "";
   }
   renderResults();
}

/* Turn off every filter. */
function clearFilters() {
   for (const input of document.querySelectorAll("#filters input")) {
      if (input.type === "checkbox") {
         input.checked = false;
      } else {
         input.value = "";
      }
   }
   renderResults();
}

/* ---------- single product view ---------- */

/* Fill in the single product view for one product and show it. */
function showProduct(id) {
   currentProduct = findProduct(id);
   const p = currentProduct;

   document.querySelector("#crumb-category").textContent = formatCategory(p.category);
   document.querySelector("#crumb-category").dataset.value = p.category;
   document.querySelector("#crumb-title").textContent = p.title;

   const img = document.querySelector("#product-image");
   img.src = p.images[0];
   img.alt = p.title;
   document.querySelector("#product-brand").textContent = p.brand ?? formatCategory(p.category);
   document.querySelector("#product-title").textContent = p.title;
   document.querySelector("#product-price").textContent = money.format(p.price);
   document.querySelector("#product-rating").textContent = `${starText(p.rating)} ${p.rating.toFixed(1)}`;
   document.querySelector("#product-sku").textContent = `SKU: ${p.sku}`;
   document.querySelector("#product-description").textContent = p.description;
   document.querySelector("#product-quantity").value = 1;

   renderStock(p);
   renderTags(p.tags);
   renderSpecs(p);
   renderReviews(p.reviews);
   showTab("specs");
   showView("product");
}

/* Show whether the product is in stock. */
function renderStock(p) {
   const stock = document.querySelector("#product-stock");
   const inStock = p.stock > 0;
   stock.textContent = inStock ? `${p.availabilityStatus} (${p.stock} available)` : "Out of stock";
   stock.classList.toggle("out", !inStock);
}

/* Show the product's tags as pills. */
function renderTags(tags) {
   const pills = tags.map(tag => {
      const pill = document.createElement("span");
      pill.className = "tag";
      pill.textContent = tag;
      return pill;
   });
   document.querySelector("#product-tags").replaceChildren(...pills);
}

/* Fill the Specifications tab. */
function renderSpecs(p) {
   const d = p.dimensions;
   const specs = {
      "Weight": `${p.weight} lb`,
      "Dimensions": `${d.width} × ${d.height} × ${d.depth} cm`,
      "Warranty": p.warrantyInformation,
      "Shipping": p.shippingInformation,
      "Return policy": p.returnPolicy
   };

   const list = document.querySelector("#tab-specs");
   list.replaceChildren();
   for (const label in specs) {
      const term = document.createElement("dt");
      term.textContent = label;
      const value = document.createElement("dd");
      value.textContent = specs[label];
      list.append(term, value);
   }
}

/* Fill the Reviews tab with one item per review. */
function renderReviews(reviews) {
   const items = reviews.map(review => {
      const item = cloneTemplate("#review-template");
      item.querySelector(".review-name").textContent = review.reviewerName;
      item.querySelector(".stars").textContent = starText(review.rating);
      item.querySelector(".review-date").textContent = new Date(review.date)
         .toLocaleDateString("en-CA", { year: "numeric", month: "long", day: "numeric" });
      item.querySelector(".review-comment").textContent = review.comment;
      return item;
   });
   document.querySelector("#tab-reviews").replaceChildren(...items);
}

/* Show the chosen tab (specs or reviews) and hide the other. */
function showTab(name) {
   for (const button of document.querySelectorAll(".tab-btn")) {
      button.classList.toggle("active", button.dataset.value === name);
   }
   document.querySelector("#tab-specs").hidden = name !== "specs";
   document.querySelector("#tab-reviews").hidden = name !== "reviews";
}

/* Read the quantity box; anything below 1 counts as 1. */
function readQuantity() {
   const quantity = Number(document.querySelector("#product-quantity").value);
   return quantity >= 1 ? Math.floor(quantity) : 1;
}

/* ---------- shopping cart ---------- */

/* Add a product to the cart, update the badge and show a toast. */
function addToCart(id, quantity) {
   cart.add(id, quantity);
   updateCartCount();
   showToast(`Added ${quantity} × ${findProduct(id).title} to your cart`);
}

/* Remove a product from the cart and redraw the cart. */
function removeFromCart(id) {
   cart.remove(id);
   updateCartCount();
   renderCart();
}

/* Save a new quantity typed into a cart row. */
function handleQuantityChange(event) {
   const quantity = Number(event.target.value);
   if (quantity >= 1) {
      cart.setQuantity(Number(event.target.dataset.id), Math.floor(quantity));
   }
   updateCartCount();
   renderCart();
}

/* Update the number shown on the Cart link in the header. */
function updateCartCount() {
   document.querySelector("#cart-count").textContent = cart.count;
}

/* Draw the cart rows, or the empty message if the cart is empty. */
function renderCart() {
   const rows = cart.items.map(item => createCartRow(findProduct(item.id), item.quantity));
   document.querySelector("#cart-items").replaceChildren(...rows);

   const empty = cart.isEmpty;
   document.querySelector("#cart-empty").hidden = !empty;
   document.querySelector("#cart-table").hidden = empty;
   document.querySelector("#shipping-method").disabled = empty;
   document.querySelector("#shipping-destination").disabled = empty;
   document.querySelector("#checkout-btn").disabled = empty;
   renderSummary();
}

/* Build one table row for an item in the cart. */
function createCartRow(product, quantity) {
   const row = cloneTemplate("#cart-row-template");
   const img = row.querySelector(".cart-thumb");
   img.src = product.thumbnail;
   img.alt = product.title;
   row.querySelector(".cart-title").textContent = product.title;
   row.querySelector(".cart-price").textContent = money.format(product.price);
   row.querySelector(".cart-subtotal").textContent = money.format(product.price * quantity);
   row.querySelector(".remove-btn").dataset.value = product.id;

   const qty = row.querySelector(".cart-qty");
   qty.value = quantity;
   qty.dataset.id = product.id;
   return row;
}

/* Work out the merchandise, shipping, tax and total for the cart. */
function calculateSummary() {
   const method = document.querySelector("#shipping-method").value;
   const destination = document.querySelector("#shipping-destination").value;

   const merchandise = cart.items.reduce(
      (sum, item) => sum + findProduct(item.id).price * item.quantity, 0);
   const freeShipping = merchandise === 0 || merchandise > FREE_SHIPPING_OVER;
   const shipping = freeShipping ? 0 : SHIPPING_COSTS[method][destination];
   const tax = destination === "canada" ? merchandise * TAX_RATE : 0;

   return { merchandise, shipping, tax, total: merchandise + shipping + tax };
}

/* Show the merchandise, shipping, tax and total. */
function renderSummary() {
   const summary = calculateSummary();
   document.querySelector("#sum-merchandise").textContent = money.format(summary.merchandise);
   document.querySelector("#sum-shipping").textContent = money.format(summary.shipping);
   document.querySelector("#sum-tax").textContent = money.format(summary.tax);
   document.querySelector("#sum-total").textContent = money.format(summary.total);
}

/* Place the order: empty the cart, show a message and go home. */
function checkout() {
   cart.clear();
   updateCartCount();
   showToast("Thank you! Your order has been placed.");
   showView("home");
}
