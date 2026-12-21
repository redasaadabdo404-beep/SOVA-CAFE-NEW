import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./config.js";

const configured = SUPABASE_URL.startsWith("https://") &&
  !SUPABASE_URL.includes("PASTE_") && SUPABASE_ANON_KEY.length > 20 &&
  !SUPABASE_ANON_KEY.includes("PASTE_");

const supabase = configured ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true
  }
}) : null;

const categories = ["الكل","مشروبات ساخنة","مشروبات باردة","عصائر فريش","حلويات","شيشة"];

const fallbackProducts = [
 {id:1,name:"إسبريسو",category:"مشروبات ساخنة",price:55,image:"https://images.unsplash.com/photo-1510707577719-ae7c14805e76?auto=format&fit=crop&w=900&q=80",active:true},
 {id:2,name:"كابتشينو",category:"مشروبات ساخنة",price:85,image:"https://images.unsplash.com/photo-1534778101976-62847782c213?auto=format&fit=crop&w=900&q=80",active:true},
 {id:3,name:"لاتيه",category:"مشروبات ساخنة",price:90,image:"https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=900&q=80",active:true},
 {id:4,name:"موكا",category:"مشروبات ساخنة",price:100,image:"https://images.unsplash.com/photo-1570968915860-54d5c301fa9f?auto=format&fit=crop&w=900&q=80",active:true},
 {id:5,name:"آيس لاتيه",category:"مشروبات باردة",price:100,image:"https://images.unsplash.com/photo-1517701604599-bb29b565090c?auto=format&fit=crop&w=900&q=80",active:true},
 {id:6,name:"ميلك شيك",category:"مشروبات باردة",price:110,image:"https://images.unsplash.com/photo-1572490122747-3968b75cc699?auto=format&fit=crop&w=900&q=80",active:true},
 {id:7,name:"مانجو فريش",category:"عصائر فريش",price:90,image:"https://images.unsplash.com/photo-1546173159-315724a31696?auto=format&fit=crop&w=900&q=80",active:true},
 {id:8,name:"تشيز كيك",category:"حلويات",price:120,image:"https://images.unsplash.com/photo-1533134242443-d4fd215305ad?auto=format&fit=crop&w=900&q=80",active:true}
];

let products = [];
let cart = [];
let activeCategory = "الكل";
let isAdmin = false;

const $ = id => document.getElementById(id);

const escapeHTML = s => String(s ?? "").replace(/[&<>"']/g,c=>({
 "&":"&amp;",
 "<":"&lt;",
 ">":"&gt;",
 '"':"&quot;",
 "'":"&#39;"
}[c]));

const cash = n => `${Number(n||0).toLocaleString("en-US")} ج.م`;

function notice(id,msg,isError=false) {
 $(id).textContent = msg;
 $(id).style.color = isError ? "#a34d3d" : "#68704c";
}

function showCart() {
 $("cartPanel").classList.add("open");
 $("cartOverlay").classList.add("show");
}

function hideCart() {
 $("cartPanel").classList.remove("open");
 $("cartOverlay").classList.remove("show");
}

function showAdmin() {
 $("adminOverlay").classList.add("show");
}

function hideAdmin() {
 $("adminOverlay").classList.remove("show");
}

async function loadProducts() {
 if (!supabase) {
  products = fallbackProducts;
  notice("checkoutMessage","الموقع غير مربوط بقاعدة البيانات بعد.",true);
  renderAll();
  return;
 }

 const {data,error} = await supabase
  .from("products")
  .select("id,name,category,price,image,active")
  .order("id",{ascending:true});

 if (error) {
  products = fallbackProducts;
  console.error(error);
  notice("checkoutMessage",`تعذر تحميل المنيو: ${error.message}`,true);
 } else {
  products = (data||[]).filter(p=>p.active!==false);
 }

 renderAll();
}

function renderCategories() {
 $("categories").innerHTML = categories.map(c=>`
  <button class="category ${activeCategory===c?"active":""}" data-category="${c}">
   ${c}
  </button>
 `).join("");
}

function renderProducts() {
 const list = products.filter(p=>
  p.active!==false &&
  (activeCategory==="الكل" || p.category===activeCategory)
 );

 $("productGrid").innerHTML = list.length ? list.map(p=>`
  <article class="product-card">
   <div class="product-image" style="background-image:url('${escapeHTML(p.image||"https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=900&q=80")}')"></div>
   <div class="product-info">
    <div>
     <h3>${escapeHTML(p.name)}</h3>
     <small>${escapeHTML(p.category||"")}</small>
     <div class="price">${cash(p.price)}</div>
    </div>
    <button class="add-button" data-add="${p.id}" aria-label="أضف للسلة">+</button>
   </div>
  </article>
 `).join("") : `<div class="empty">لا توجد منتجات في هذا القسم حالياً.</div>`;
}

function renderCart() {
 $("cartCount").textContent = cart.reduce((n,p)=>n+p.qty,0);

 $("cartItems").innerHTML = cart.length ? cart.map(p=>`
  <div class="cart-row">
   <div>
    <b>${escapeHTML(p.name)}</b>
    <small>${cash(p.price)} × ${p.qty}</small>
   </div>
   <div class="qty">
    <button data-qty="${p.id}" data-delta="-1">−</button>
    <b>${p.qty}</b>
    <button data-qty="${p.id}" data-delta="1">+</button>
   </div>
  </div>
 `).join("") : `<div class="empty">السلة لسه فاضية. اختار حاجة من المنيو.</div>`;

 $("cartTotal").textContent = cash(
  cart.reduce((n,p)=>n+p.price*p.qty,0)
 );
}

function renderAll() {
 renderCategories();
 renderProducts();
 renderCart();
}

function addToCart(id) {
 const p = products.find(x=>String(x.id)===String(id));
 if (!p) return;

 const found = cart.find(x=>String(x.id)===String(id));

 if (found) {
  found.qty++;
 } else {
  cart.push({...p,qty:1});
 }

 renderCart();
}

function renderAdmin() {
 $("productCount").textContent = `${products.length} منتج`;

 $("adminProducts").innerHTML = products.map(p=>`
  <div class="admin-product">
   <div>
    <b>${escapeHTML(p.name)} ${p.active===false?"(مخفي)":""}</b>
    <small>${escapeHTML(p.category)} · ${cash(p.price)}</small>
   </div>
   <div class="admin-product-actions">
    <button data-edit="${p.id}">تعديل</button>
    <button data-toggle="${p.id}">${p.active===false?"إظهار":"إخفاء"}</button>
    <button class="danger" data-delete="${p.id}">حذف</button>
   </div>
  </div>
 `).join("");
}

function resetProductForm() {
 $("productForm").reset();
 $("productId").value = "";
}

$("categories").addEventListener("click",e=>{
 const b = e.target.closest("[data-category]");
 if (!b) return;

 activeCategory = b.dataset.category;
 renderCategories();
 renderProducts();
});

$("productGrid").addEventListener("click",e=>{
 const b = e.target.closest("[data-add]");
 if (b) addToCart(b.dataset.add);
});

$("cartItems").addEventListener("click",e=>{
 const b = e.target.closest("[data-qty]");
 if (!b) return;

 const p = cart.find(x=>String(x.id)===b.dataset.qty);
 if (!p) return;

 p.qty += Number(b.dataset.delta);

 if (p.qty < 1) {
  cart = cart.filter(x=>x!==p);
 }

 renderCart();
});

$("cartOpen").onclick = showCart;
$("cartClose").onclick = hideCart;
$("cartOverlay").onclick = hideCart;

/* =========================
   إرسال الطلبات
========================= */

$("checkoutForm").addEventListener("submit",async e=>{
 e.preventDefault();

 if (!cart.length) {
  notice("checkoutMessage","أضف منتجات للسلة أولاً.",true);
  return;
 }

 if (!supabase) {
  notice("checkoutMessage","اربط config.js ببيانات Supabase الحالية أولاً.",true);
  return;
 }

 const customerName = $("customerName").value.trim();
 const customerPhone = $("customerPhone").value.trim();
 const customerAddress = $("customerAddress").value.trim();
 const customerNotes = $("customerNotes").value.trim();
 const type = $("orderType").value;

 if (!customerName || !customerPhone) {
  notice("checkoutMessage","اكتب اسمك ورقم موبايلك.",true);
  return;
 }

 const order = {
  order_number: `SOVA-${Date.now()}`,

  // الإصلاح الأساسي: إرسال اسم العميل في العمود الإجباري
  customer: customerName,

  order_type: type,

  method: type==="دليفري" ? "دليفري" : "داخل الكافيه",

  table_number: type==="داخل الكافيه"
   ? customerAddress
   : null,

  notes:
   `الهاتف: ${customerPhone} | ` +
   `العنوان: ${customerAddress} | ` +
   `${customerNotes}`,

  items: cart.map(({id,name,price,qty})=>({
   id,
   name,
   price,
   qty
  })),

  total: cart.reduce((n,p)=>n+p.price*p.qty,0),

  status: "جديد"
 };

 const submitButton = e.target.querySelector('button[type="submit"], button:not([type])');

 if (submitButton) {
  submitButton.disabled = true;
  submitButton.textContent = "جاري إرسال الطلب...";
 }

 try {
  const {error} = await supabase
   .from("orders")
   .insert(order);

  if (error) {
   console.error("Order error:",error);
   notice("checkoutMessage",`تعذر إرسال الطلب: ${error.message}`,true);
   return;
  }

  notice(
   "checkoutMessage",
   `تم تسجيل طلبك بنجاح. رقم الطلب ${order.order_number}`
  );

  cart = [];
  renderCart();
  e.target.reset();

 } catch (error) {
  console.error(error);
  notice("checkoutMessage",`حدث خطأ أثناء إرسال الطلب: ${error.message}`,true);

 } finally {
  if (submitButton) {
   submitButton.disabled = false;
   submitButton.innerHTML = 'تأكيد الطلب <span>←</span>';
  }
 }
});

/* =========================
   تسجيل دخول الإدارة
========================= */

$("adminOpen").onclick = ()=>{
 showAdmin();
 $("loginView").hidden = false;
 $("adminView").hidden = true;
};

$("adminClose").onclick = hideAdmin;

$("adminOverlay").addEventListener("click",e=>{
 if (e.target.id==="adminOverlay") hideAdmin();
});

$("loginForm").addEventListener("submit",async e=>{
 e.preventDefault();

 if (!supabase) {
  notice("loginMessage","بيانات Supabase غير مكتملة في config.js.",true);
  return;
 }

 const {data,error} = await supabase.auth.signInWithPassword({
  email:$("adminEmail").value.trim(),
  password:$("adminPassword").value
 });

 if (error) {
  notice("loginMessage",error.message,true);
  return;
 }

 const role = data.user?.app_metadata?.role;

 if (role!=="admin") {
  await supabase.auth.signOut();
  notice("loginMessage","الحساب ليس لديه صلاحية الإدارة. يجب أن تكون role=admin في app_metadata.",true);
  return;
 }

 isAdmin = true;
 $("loginView").hidden = true;
 $("adminView").hidden = false;

 await loadProducts();
 renderAdmin();
});

$("logout").onclick = async()=>{
 if (supabase) await supabase.auth.signOut();
 isAdmin = false;
 hideAdmin();
};

/* =========================
   إضافة وتعديل المنتجات
========================= */

$("productForm").addEventListener("submit",async e=>{
 e.preventDefault();

 if (!isAdmin || !supabase) return;

 const id = $("productId").value;

 const record = {
  name:$("productName").value.trim(),
  category:$("productCategory").value,
  price:Number($("productPrice").value),
  image:$("productImage").value.trim()||null,
  active:true
 };

 const result = id
  ? await supabase.from("products").update(record).eq("id",id)
  : await supabase.from("products").insert(record);

 if (result.error) {
  notice("productMessage",`لم يتم الحفظ: ${result.error.message}`,true);
  return;
 }

 notice("productMessage","تم حفظ المنتج بنجاح.");

 resetProductForm();
 await loadProducts();
 renderAdmin();
});

$("cancelEdit").onclick = resetProductForm;

/* =========================
   إخفاء وإظهار وحذف المنتجات
========================= */

$("adminProducts").addEventListener("click",async e=>{
 if (!isAdmin || !supabase) return;

 const edit = e.target.closest("[data-edit]");
 const toggle = e.target.closest("[data-toggle]");
 const del = e.target.closest("[data-delete]");

 if (edit) {
  const p = products.find(x=>String(x.id)===edit.dataset.edit);
  if (!p) return;

  $("productId").value = p.id;
  $("productName").value = p.name;
  $("productCategory").value = p.category;
  $("productPrice").value = p.price;
  $("productImage").value = p.image||"";

  $("productForm").scrollIntoView({behavior:"smooth"});
  return;
 }

 if (toggle) {
  const p = products.find(x=>String(x.id)===toggle.dataset.toggle);
  if (!p) return;

  const {error} = await supabase
   .from("products")
   .update({active:p.active===false})
   .eq("id",p.id);

  if (error) {
   notice("productMessage",error.message,true);
   return;
  }

  await loadProducts();
  renderAdmin();
 }

 if (del && confirm("متأكد من حذف المنتج نهائياً؟")) {
  const {error} = await supabase
   .from("products")
   .delete()
   .eq("id",del.dataset.delete);

  if (error) {
   notice("productMessage",error.message,true);
   return;
  }

  await loadProducts();
  renderAdmin();
 }
});

loadProducts();
