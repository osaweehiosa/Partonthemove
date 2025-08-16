// Core script used by all pages. Handles products, cart (localStorage), modals, menus, and WhatsApp compose.
// === Config ===
const WHATSAPP_PHONE = "+2347044734471"; // replace with your number (international format, no +). Example: 2348000000000
const CURRENCY = "₦";

// === Sample product data (20 items) ===
const products = [
  { id: "p1", title: "Brake Pads - Standard", price: 6500, img: "pics/1.jpeg", category:"Toyota"},
  { id: "p2", title: "Air Filter", price: 2200, img: "pics/2.jpeg",category:"Caterpillar" },
  { id: "p3", title: "Oil Filter", price: 1500, img: "pics/3.jpeg",category:"Perkins" },
  { id: "p4", title: "Spark Plugs (Set)", price: 4200, img: "pics/4.jpeg",category:"Deutz" },
  { id: "p5", title: "Headlight (Left)", price: 12000, img: "pics/5.jpeg",category:"Deutz" },
  { id: "p6", title: "Headlight (Right)", price: 12000, img: "pics/6.jpeg",category:"Perkins" },
  { id: "p7", title: "Timing Belt", price: 9500, img: "pics/7.jpeg",category:"Caterpillar" },
  { id: "p8", title: "Battery (12V)", price: 42000, img: "pics/8.jpeg" ,category:"Toyota"},
  { id: "p9", title: "Windshield Wiper (Pair)", price: 3000, img: "pics/9.jpeg",category:"Perkins" },
  { id: "p10", title: "Radiator Hose", price: 3200, img: "pics/10.jpeg",category:"Deutz" },
  { id: "p11", title: "Clutch Plate", price: 28000, img: "pics/11.jpeg",category:"Carterpillar" },
  { id: "p12", title: "Brake Disc", price: 18500, img: "pics/12.jpeg",category:"Toyota" },
  { id: "p13", title: "Fuel Pump", price: 13500, img: "pics/13.jpeg",category:"Toyota" },
  { id: "p14", title: "Alternator", price: 47000, img: "pics/14.jpeg",category:"Toyota" },
  { id: "p15", title: "Shock Absorber", price: 22000, img: "pics/15.jpeg",category:"Toyota" },
  { id: "p16", title: "Wheel Bearing", price: 6800, img: "pics/16.jpeg",category:"Toyota" },
  { id: "p17", title: "Exhaust Pipe", price: 7600, img: "pics/17.jpeg",category:"Toyota" },
  { id: "p18", title: "Starter Motor", price: 29500, img: "pics/18.jpeg",category:"Toyota" },
  { id: "p19", title: "Oxygen Sensor", price: 5400, img: "pics/19.jpeg",category:"Toyota" },
  { id: "p20", title: "Transmission Fluid (4L)", price: 5600, img: "pics/20.jpeg",category:"Toyota" },
];

// === Utilities ===
function $(sel){ return document.querySelector(sel) }
function $all(sel){ return Array.from(document.querySelectorAll(sel)) }
function formatPrice(n){ return CURRENCY + n.toLocaleString(); }

// === CART management (saved in localStorage) ===
const CART_KEY = "partonthemove_cart_v1";
function loadCart(){
  try{
    const raw = localStorage.getItem(CART_KEY);
    return raw ? JSON.parse(raw) : {};
  }catch(e){ return {} }
}
function saveCart(cart){ localStorage.setItem(CART_KEY, JSON.stringify(cart)) }

function cartSummary(cart){
  let total = 0, count = 0;
  for(const id in cart){
    const p = products.find(x=>x.id===id);
    if(!p) continue;
    count += cart[id];
    total += p.price * cart[id];
  }
  return { total, count };
}

// === Render helpers ===
function renderFeatured(){
  const el = $("#featured-grid");
  if(!el) return;
  // show first 4 products
  el.innerHTML = products.slice(0,4).map(p=>`
    <div class="product-card">
      <img src="${p.img}" alt="${p.title}">
      <h4>${p.title}</h4>
      <p class="price">${formatPrice(p.price)}</p>
      <p>${p.title} — high-quality spare.</p>
      <div style="margin-top:8px">
        <button class="btn add-to-cart" data-id="${p.id}">Add to cart</button>
      </div>
    </div>
  `).join("");
}

function renderProductsGrid(filterText = "", filterCategory = "all"){
  const el = $("#products-grid");
  if(!el) return;

  let filtered = products.filter(p => {
    const matchesText = p.title.toLowerCase().includes(filterText.toLowerCase());
    const matchesCategory = (filterCategory === "all" || p.category === filterCategory);
    return matchesText && matchesCategory;
  });

  if(filtered.length === 0){
    el.innerHTML = `<p>No products found.</p>`;
    return;
  }

  el.innerHTML = filtered.map(p => `
    <div class="product-card">
      <img src="${p.img}" alt="${p.title}">
      <h4>${p.title}</h4>
      <p class="price">${formatPrice(p.price)}</p>
      <div style="margin-top:8px;display:flex;gap:8px;">
        <button class="btn add-to-cart" data-id="${p.id}">Add to cart</button>
        <button class="btn ghost" onclick="alert('Product details coming soon!')">Details</button>
      </div>
    </div>
  `).join("");
}


function updateCartCountUI(){
  const cart = loadCart();
  const {count} = cartSummary(cart);
  $all(".cart-count").forEach(el => el.textContent = count);
  $all("[id^='mc-count']").forEach(el => el.textContent = count);
}

// === Cart modal rendering ===
function renderCartModal(modalRootSelectors = {
  modal: "#cart-modal", items:"#cart-items", total:"#cart-total", whatsapp:"#whatsapp-link", clear:"#clear-cart"
}){
  const cart = loadCart();
  const itemsRoot = document.querySelector(modalRootSelectors.items);
  const modalTotal = document.querySelector(modalRootSelectors.total);
  const whatsappLink = document.querySelector(modalRootSelectors.whatsapp);
  const clearBtn = document.querySelector(modalRootSelectors.clear);

  if(!itemsRoot || !modalTotal || !whatsappLink) return;

  const ids = Object.keys(cart);
  if(ids.length === 0){
    itemsRoot.innerHTML = `<p>Your cart is empty.</p>`;
    modalTotal.textContent = formatPrice(0);
    whatsappLink.href = "#";
    return;
  }

  itemsRoot.innerHTML = ids.map(id => {
    const qty = cart[id];
    const p = products.find(x=>x.id===id) || {title:"Unknown", price:0, img:"https://picsum.photos/seed/404/400/300"};
    return `
      <div class="cart-item" data-id="${id}">
        <img src="${p.img}" alt="${p.title}">
        <div style="flex:1">
          <strong>${p.title}</strong>
          <div style="color:var(--muted);font-size:0.95rem">Unit: ${formatPrice(p.price)}</div>
        </div>
        <div style="text-align:right">
          <div class="qty-controls">
            <button class="qty-decrease" data-id="${id}">−</button>
            <div style="min-width:26px;text-align:center">${qty}</div>
            <button class="qty-increase" data-id="${id}">+</button>
          </div>
          <div style="margin-top:6px;font-weight:600">${formatPrice(p.price * qty)}</div>
          <button class="btn ghost remove-item" data-id="${id}" style="margin-top:8px">Remove</button>
        </div>
      </div>
    `;
  }).join("");

  const { total } = cartSummary(cart);
  modalTotal.textContent = formatPrice(total);

  // compose whatsapp message
  let message = `Hello partonthemove! I want to order these items:%0A`;
  ids.forEach(id => {
    const p = products.find(x=>x.id===id);
    message += `- ${p.title} x ${cart[id]} = ${formatPrice(p.price * cart[id])}%0A`;
  });
  message += `%0ATotal: ${formatPrice(total)}%0AShipping/Address: (add your address)`;
  whatsappLink.href = `https://wa.me/${WHATSAPP_PHONE}?text=${message}`;

  // attach quantity handlers & remove handlers
  itemsRoot.querySelectorAll(".qty-increase").forEach(btn => {
    btn.onclick = () => {
      const id = btn.dataset.id;
      const cart = loadCart();
      cart[id] = (cart[id] || 0) + 1;
      saveCart(cart);
      renderCartModal(modalRootSelectors);
      updateCartCountUI();
    }
  });
  itemsRoot.querySelectorAll(".qty-decrease").forEach(btn => {
    btn.onclick = () => {
      const id = btn.dataset.id;
      const cart = loadCart();
      if(!cart[id]) return;
      cart[id] = cart[id] - 1;
      if(cart[id] <= 0) delete cart[id];
      saveCart(cart);
      renderCartModal(modalRootSelectors);
      updateCartCountUI();
    }
  });
  itemsRoot.querySelectorAll(".remove-item").forEach(btn => {
    btn.onclick = () => {
      const id = btn.dataset.id;
      const cart = loadCart();
      delete cart[id];
      saveCart(cart);
      renderCartModal(modalRootSelectors);
      updateCartCountUI();
    }
  });

  if(clearBtn) clearBtn.onclick = () => {
    if(!confirm("Clear cart?")) return;
    localStorage.removeItem(CART_KEY);
    renderCartModal(modalRootSelectors);
    updateCartCountUI();
  }
}

// === add to cart handler (global) ===
function addToCart(id, amount=1){
  const cart = loadCart();
  cart[id] = (cart[id] || 0) + amount;
  saveCart(cart);
  updateCartCountUI();
  showToast("Product added to cart");
}

// small toast
function showToast(text){
  let t = document.createElement("div");
  t.textContent = text;
  t.style.position="fixed";
  t.style.bottom="18px";
  t.style.left="50%";
  t.style.transform="translateX(-50%)";
  t.style.background="linear-gradient(90deg, rgba(255,255,255,0.05), rgba(255,255,255,0.02))";
  t.style.padding="10px 14px";
  t.style.borderRadius="8px";
  t.style.zIndex=9999;
  t.style.fontWeight=600;
  document.body.appendChild(t);
  setTimeout(()=> t.style.opacity="0",1300);
  setTimeout(()=> t.remove(),1800);
}

// === UI wiring ===
function setupMenusAndCartButtons(){
  // Hamburger toggles mobile menu
  $all("#hamburger, #hamburger-2, #hamburger-3").forEach(h=>{
    if(!h) return;
    h.onclick = ()=>{
      const mobile = h.closest(".site-header").querySelector(".mobile-menu");
      if(!mobile) return;
      mobile.style.display = mobile.style.display === "block" ? "none" : "block";
    }
  });

  // Cart openers
  const cartBtn = $("#cart-btn") || $("#cart-btn-2") || $("#cart-btn-3");
  if(cartBtn) {
    cartBtn.onclick = () => {
      const modal = $("#cart-modal");
      if(modal) {
        modal.classList.remove("hidden");
        renderCartModal({modal:"#cart-modal", items:"#cart-items", total:"#cart-total", whatsapp:"#whatsapp-link", clear:"#clear-cart"});
      }
    }
  }
  // multiple pages have their own modals; open handlers for them
  $all("#cart-btn, #cart-btn-2, #cart-btn-3").forEach(btn=>{
    if(!btn) return;
    btn.onclick = (e)=>{
      const page = document.body;
      // detect modal id on page:
      const modal = page.querySelector(".modal");
      if(modal){
        modal.classList.remove("hidden");
        const idSuffix = modal.id.endsWith("-2") ? "-2" : modal.id.endsWith("-3") ? "-3" : "";
        renderCartModal({
          modal: `#cart-modal${idSuffix}`,
          items: `#cart-items${idSuffix}`,
          total: `#cart-total${idSuffix}`,
          whatsapp: `#whatsapp-link${idSuffix}`,
          clear: `#clear-cart${idSuffix}`
        });
      }
    }
  });

  // mobile menu open cart buttons
  $all("#mobile-cart-open, #mobile-cart-open-2, #mobile-cart-open-3").forEach(b=>{
    if(!b) return;
    b.onclick = ()=>{
      const header = b.closest(".site-header");
      const modal = header ? header.querySelector(".modal") : document.querySelector(".modal");
      if(modal) {
        modal.classList.remove("hidden");
        const idSuffix = modal.id.endsWith("-2") ? "-2" : modal.id.endsWith("-3") ? "-3" : "";
        renderCartModal({
          modal: `#cart-modal${idSuffix}`,
          items: `#cart-items${idSuffix}`,
          total: `#cart-total${idSuffix}`,
          whatsapp: `#whatsapp-link${idSuffix}`,
          clear: `#clear-cart${idSuffix}`
        });
      }
    }
  })

  // close buttons
  $all("#cart-close, #cart-close-2, #cart-close-3").forEach(b => { if(b) b.onclick = ()=> b.closest(".modal").classList.add("hidden") });

  // clicking outside (overlay) closes modal
  $all(".modal").forEach(m => {
    if(!m) return;
    m.addEventListener("click", (e) => {
      if(e.target === m) m.classList.add("hidden");
    })
  });

  // Add to cart buttons (delegated)
  document.body.addEventListener("click", (e)=>{
    const add = e.target.closest(".add-to-cart");
    if(add){
      const id = add.dataset.id;
      addToCart(id, 1);
    }
  });

  // update year
  $all("#year, #year-2, #year-3").forEach(y => { if(y) y.textContent = new Date().getFullYear(); })
}

// === Init per page ===
function initPage(){
  updateCartCountUI();
  setupMenusAndCartButtons();

  // If products grid present, render
  if($("#products-grid")){
  // initial render
  renderProductsGrid();

  const searchBar = $("#search-bar");
  const categoryFilter = $("#category-filter");

  function applyFilters(){
    const text = searchBar.value;
    const cat = categoryFilter.value;
    renderProductsGrid(text, cat);
  }

  searchBar.addEventListener("input", applyFilters);
  categoryFilter.addEventListener("change", applyFilters);
}

  if($("#featured-grid")){
    renderFeatured();
  }

  // ensure each modal on page wired to render when shown
  $all(".modal").forEach(modal=>{
    // nothing extra required here; renderCartModal invoked on open
  });
}

// run
document.addEventListener("DOMContentLoaded", initPage);
