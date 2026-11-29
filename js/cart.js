/*
   Cart class: keeps the list of cart items and saves it in localStorage
   so the cart is still there after the browser is closed.
   Each item is stored as { id, quantity }.
*/
export class Cart {

   constructor(storageKey = "cart") {
      this.storageKey = storageKey;
      const saved = localStorage.getItem(storageKey);
      this.items = saved ? JSON.parse(saved) : [];
   }

   /* write the current items to localStorage */
   save() {
      localStorage.setItem(this.storageKey, JSON.stringify(this.items));
   }

   /* add a product, or increase its quantity if it is already in the cart */
   add(id, quantity) {
      const item = this.items.find(i => i.id === id);
      if (item) {
         item.quantity += quantity;
      } else {
         this.items.push({ id, quantity });
      }
      this.save();
   }

   /* change the quantity of a product already in the cart */
   setQuantity(id, quantity) {
      const item = this.items.find(i => i.id === id);
      if (item) {
         item.quantity = quantity;
         this.save();
      }
   }

   /* remove one product from the cart */
   remove(id) {
      this.items = this.items.filter(i => i.id !== id);
      this.save();
   }

   /* empty the cart */
   clear() {
      this.items = [];
      this.save();
   }

   /* total number of units in the cart (shown in the header badge) */
   get count() {
      return this.items.reduce((total, item) => total + item.quantity, 0);
   }

   get isEmpty() {
      return this.items.length === 0;
   }
}
