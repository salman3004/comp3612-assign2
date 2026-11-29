# Salman's Store – COMP 3612 Assignment 2

A single-page shopping app written in plain HTML, CSS and JavaScript (no libraries or frameworks).

**Author:** Salman Tajammal
**Live site:** https://salman3004.github.io/comp3612-assign2/

## Features

- **Home** – hero banner and four featured products that link to their product pages.
- **Category** – every category (built with a `Set`), each linking to Browse with that category selected.
- **Browse** – filter by name, category, star rating and price (filters combine with AND).
  Active filters are shown as chips that can be removed one at a time or all at once.
  Results can be sorted by name (default), price or category without losing the filters.
- **Single product** – breadcrumb, image, price, SKU, rating stars, tags, stock status,
  quantity + Add to Cart, and Specifications / Reviews tabs.
- **Shopping cart** – change quantities, remove items, choose shipping method and destination,
  and see merchandise, shipping, tax and total. Checkout clears the cart and returns home.
- **About** – a modal `<dialog>` with project details.

## How it is built

| File | Purpose |
|---|---|
| `index.html` | All views (`<article class="view">`), the About dialog and `<template>` elements used to build cards and rows. |
| `css/styles.css` | All styling. |
| `js/app.js` | Loads the data, renders each view and handles all clicks. |
| `js/cart.js` | `Cart` class that stores the cart in `localStorage`. |

- **Routing:** every clickable element has a `data-action` (and often a `data-value`).
  One click listener looks the action up in an `actions` object, so no element needs its own listener.
- **Data:** products are fetched once from `https://dummyjson.com/products?limit=100`,
  saved to `localStorage`, and read from there on every later visit.
- **Cart rules:** tax is 5% for Canada only; shipping is free when merchandise is over $500;
  otherwise Standard $10/$15/$20, Express $25/$25/$30, Priority $35/$50/$50 (Canada/USA/International).

## Running locally

The page uses ES modules and `fetch`, so open it through a local server
(for example the VS Code Live Server extension) rather than double-clicking the file.

## Credits

Product data and images: [DummyJSON](https://dummyjson.com/). Font: Inter from Google Fonts.
