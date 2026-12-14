import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getFirestore, collection, onSnapshot, setDoc, doc, deleteDoc, updateDoc } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyD...",
    authDomain: "goldluxe-74dae.firebaseapp.com",
    projectId: "goldluxe-74dae",
    storageBucket: "goldluxe-74dae.firebasestorage.app",
    messagingSenderId: "3600989800",
    appId: "1:3600989800:web:abcdef123456"
};

let db = null;
let isConnected = false;

try {
    const app = initializeApp(firebaseConfig);
    db = getFirestore(app);
    isConnected = true;
    document.getElementById('fb-dot').className = "w-2 h-2 rounded-full bg-emerald-400";
    document.getElementById('fb-text').innerText = "Firebase Live Connected";
} catch (e) {
    console.error("Firebase init error:", e);
    document.getElementById('fb-dot').className = "w-2 h-2 rounded-full bg-red-400";
    document.getElementById('fb-text').innerText = "Firebase Offline Mode";
}

window.GoldLuxeFirebase = {
    get isConnected() { return isConnected; },
    subscribeToProducts: (callback) => {
        if (!isConnected || !db) return;
        onSnapshot(collection(db, "products"), (snapshot) => {
            const products = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            callback(products);
        });
    },
    subscribeToOrders: (callback) => {
        if (!isConnected || !db) return;
        onSnapshot(collection(db, "orders"), (snapshot) => {
            const orders = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            callback(orders);
        });
    },
    subscribeToSettings: (callback) => {
        if (!isConnected || !db) return;
        onSnapshot(doc(db, "settings", "general"), (docSnap) => {
            if (docSnap.exists()) callback(docSnap.data());
        });
    },
    updateOrderTracking: async (orderId, trackingLink, trackingImage) => {
        if (!isConnected || !db) return;
        await updateDoc(doc(db, "orders", orderId), { trackingLink, trackingImage });
    },
    saveProduct: async (productData) => {
        if (!isConnected || !db) return;
        await setDoc(doc(db, "products", productData.id), productData, { merge: true });
    },
    deleteProduct: async (id) => {
        if (!isConnected || !db) return;
        await deleteDoc(doc(db, "products", id));
    },
    deleteOrder: async (id) => {
        if (!isConnected || !db) return;
        await deleteDoc(doc(db, "orders", id));
    },
    updateOrderStatus: async (orderId, paymentStatus) => {
        if (!isConnected || !db) return;
        await updateDoc(doc(db, "orders", orderId), { paymentStatus });
    },
    saveSettings: async (settingsData) => {
        if (!isConnected || !db) return;
        await setDoc(doc(db, "settings", "general"), settingsData, { merge: true });
    }
};

let state = {
    products: [],
    orders: [],
    categories: ['Rings', 'Necklaces & Pendants', 'Bracelets & Bangles', 'Earrings', 'Sets'],
    settings: {}
};

function initSubscriptions() {
    if (window.GoldLuxeFirebase) {
        window.GoldLuxeFirebase.subscribeToProducts((liveProducts) => {
            state.products = liveProducts;
            renderProductsCatalogue();
            renderStats();
        });

        window.GoldLuxeFirebase.subscribeToOrders((liveOrders) => {
            state.orders = liveOrders;
            renderOrdersTable();
            renderStats();
        });

        window.GoldLuxeFirebase.subscribeToSettings((liveSettings) => {
            state.settings = liveSettings || {};
            if (state.settings.brandName) document.getElementById('setting-brand-name').value = state.settings.brandName;
            if (state.settings.logoUrl) document.getElementById('setting-logo-url').value = state.settings.logoUrl;
            if (state.settings.csMessengerLink) document.getElementById('setting-messenger-link').value = state.settings.csMessengerLink;
        });
    }
}

function formatSizesDisplay(sizes) {
    if (!sizes) return 'Standard';
    if (Array.isArray(sizes)) {
        return sizes.map(s => (typeof s === 'object' && s !== null ? s.size : s)).join(', ');
    }
    return String(sizes);
}

function switchTab(tabId) {
    document.querySelectorAll('.tab-content').forEach(sec => sec.classList.add('hidden'));
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('bg-gold-500/15', 'text-gold-300', 'border', 'border-gold-500/30');
        btn.classList.add('text-slate-400');
    });
    document.getElementById(`tab-${tabId}`).classList.remove('hidden');
    const activeBtn = document.getElementById(`tab-btn-${tabId}`);
    activeBtn.classList.add('bg-gold-500/15', 'text-gold-300', 'border', 'border-gold-500/30');
    activeBtn.classList.remove('text-slate-400');
}

function renderProductsCatalogue() {
    const container = document.getElementById('admin-categories-container');
    if (!container) return;

    const categorySelect = document.getElementById('prodCategory');
    categorySelect.innerHTML = state.categories.map(c => `<option value="${c}">${c}</option>`).join('');

    if (state.products.length === 0) {
        container.innerHTML = `<div class="bg-onyx-900 border border-onyx-800 p-8 rounded-xl text-center text-slate-500">No fine jewellery items in catalogue yet. Click "Add New Jewellery Piece" above.</div>`;
        return;
    }

    container.innerHTML = state.categories.map(cat => {
        const catProducts = state.products.filter(p => p.category === cat);

        return `
        <div class="bg-onyx-900 border border-onyx-800 rounded-xl overflow-hidden shadow-lg">
            <div class="px-4 sm:px-6 py-3.5 sm:py-4 bg-onyx-950 border-b border-onyx-800 flex justify-between items-center gap-2">
                <div>
                    <h3 class="font-serif text-base sm:text-lg text-gold-300 font-semibold flex items-center space-x-2">
                        <span>${cat}</span>
                        <span class="text-xs px-2 py-0.5 rounded-full bg-onyx-800 text-slate-400 font-mono">${catProducts.length}</span>
                    </h3>
                </div>
                <button onclick="openProductModal(null, '${cat}')" class="px-3 py-1.5 bg-gold-500/20 hover:bg-gold-500/30 text-gold-300 rounded text-xs font-semibold flex items-center space-x-1.5 transition-colors shrink-0">
                    <i class="fa-solid fa-plus"></i>
                    <span>Add ${cat.split(' ')[0]}</span>
                </button>
            </div>
            <div class="overflow-x-auto">
                <table class="w-full text-left text-xs min-w-[640px]">
                    <thead class="bg-onyx-950/50 text-slate-400 uppercase border-b border-onyx-800">
                        <tr>
                            <th class="p-4">Item Details</th>
                            <th class="p-4">SKU</th>
                            <th class="p-4">Karat</th>
                            <th class="p-4">Sizes</th>
                            <th class="p-4">Weight</th>
                            <th class="p-4">Price</th>
                            <th class="p-4 text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-onyx-800 text-slate-300">
                        ${catProducts.length === 0 ? `<tr><td colspan="7" class="p-6 text-center text-slate-500">No items in ${cat} category.</td></tr>` : 
                            catProducts.map(p => `
                            <tr class="hover:bg-onyx-800/50">
                                <td class="p-4 flex items-center space-x-3">
                                    <img src="${p.image || 'https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=300&q=80'}" class="w-10 h-10 object-cover rounded border border-onyx-700 shrink-0">
                                    <div>
                                        <div class="font-semibold text-slate-100">${p.title}</div>
                                        <div class="text-[10px] text-slate-400 font-mono">${p.id}</div>
                                    </div>
                                </td>
                                <td class="p-4 font-mono text-gold-400">${p.sku}</td>
                                <td class="p-4 font-bold text-gold-300">${p.karat}</td>
                                <td class="p-4 text-slate-300">${formatSizesDisplay(p.sizes)}</td>
                                <td class="p-4 font-mono text-slate-200">${p.weight || 0}g</td>
                                <td class="p-4 font-mono text-gold-300 font-bold">$${(p.price || 0).toLocaleString()}</td>
                                <td class="p-4 text-right space-x-2 whitespace-nowrap">
                                    <button onclick="openProductModal('${p.id}')" class="text-gold-400 hover:text-gold-300 p-1.5" title="Edit"><i class="fa-solid fa-pen-to-square"></i></button>
                                    <button onclick="deleteProduct('${p.id}')" class="text-red-400 hover:text-red-300 p-1.5" title="Delete"><i class="fa-solid fa-trash"></i></button>
                                </td>
                            </tr>`).join('')}
                    </tbody>
                </table>
            </div>
        </div>`;
    }).join('');
}

function getOrderTimestamp(o) {
    if (!o.createdAt) return 0;
    if (typeof o.createdAt.toMillis === 'function') return o.createdAt.toMillis();
    if (o.createdAt.seconds) return o.createdAt.seconds * 1000;
    const parsed = Date.parse(o.createdAt);
    return isNaN(parsed) ? 0 : parsed;
}

function formatOrderDateTime(o) {
    const ms = getOrderTimestamp(o);
    if (!ms) return 'Just now';
    return new Date(ms).toLocaleString([], {
        year: 'numeric',
        month: 'short',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
    });
}

function renderOrdersTable() {
    const tbody = document.getElementById('admin-orders-table');
    if (!tbody) return;

    if (state.orders.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" class="p-6 text-center text-slate-500">No customer orders received yet.</td></tr>`;
        return;
    }

    const sortedOrders = [...state.orders].sort((a, b) => getOrderTimestamp(b) - getOrderTimestamp(a));

    tbody.innerHTML = sortedOrders.map(o => `
        <tr class="hover:bg-onyx-950/50 transition-colors">
            <td class="p-4 font-mono text-slate-400 text-[11px] whitespace-nowrap">${formatOrderDateTime(o)}</td>
            <td class="p-4 font-mono text-gold-400 font-bold">#${o.orderId || o.id}</td>
            <td class="p-4 text-slate-200">${o.clientName || 'Guest'}</td>
            <td class="p-4 text-slate-300 text-xs">${(o.items || []).map(i => `${i.title} (${i.size}, ${i.weight}g)`).join(', ')}</td>
            <td class="p-4 font-mono text-gold-300 font-bold">$${(o.total || 0).toLocaleString()}</td>
            <td class="p-4">
                <span class="px-2.5 py-1 rounded-full text-[10px] uppercase font-mono ${o.paymentStatus === 'Paid' ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30' : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'}">
                    ${o.paymentStatus || 'Pending'}
                </span>
            </td>
            <td class="p-4 text-right space-x-2 whitespace-nowrap">
                <button onclick="markOrderPaid('${o.id}')" class="px-2.5 py-1 bg-emerald-500/20 text-emerald-300 rounded hover:bg-emerald-500/30 text-[11px]">Mark Paid</button>
                <button onclick="setOrderTrackingLink('${o.id}')" class="px-2.5 py-1 bg-blue-500/20 text-blue-300 rounded hover:bg-blue-500/30 text-[11px]">Track Order</button>
                <button onclick="deleteOrder('${o.id}')" class="text-red-400 hover:text-red-300 p-1"><i class="fa-solid fa-trash"></i></button>
            </td>
        </tr>
    `).join('');
}

function renderStats() {
    document.getElementById('stat-total-products').innerText = state.products.length;
    document.getElementById('stat-total-orders').innerText = state.orders.length;
}

function openProductModal(prodId = null, preCategory = null) {
    document.getElementById('productModal').classList.remove('hidden');
    if (prodId) {
        document.getElementById('modalProductTitle').innerText = 'Edit Jewellery Item';
        const prod = state.products.find(p => p.id === prodId);
        if (prod) {
            document.getElementById('prodId').value = prod.id;
            document.getElementById('prodTitle').value = prod.title || '';
            document.getElementById('prodSKU').value = prod.sku || '';
            document.getElementById('prodCategory').value = prod.category || state.categories[0];
            document.getElementById('prodKarat').value = prod.karat || '24K';
            document.getElementById('prodSizes').value = formatSizesDisplay(prod.sizes);
            document.getElementById('prodWeight').value = prod.weight || '';
            document.getElementById('prodPrice').value = prod.price || '';
            document.getElementById('prodImage').value = prod.image || '';
            previewModalImage();
        }
    } else {
        document.getElementById('modalProductTitle').innerText = 'Add New Jewellery Item';
        document.getElementById('productForm').reset();
        document.getElementById('prodId').value = '';
        if (preCategory) {
            document.getElementById('prodCategory').value = preCategory;
        }
        autoGenerateSKU();
        previewModalImage();
    }
}

function closeProductModal() {
    document.getElementById('productModal').classList.add('hidden');
}

function autoGenerateSKU() {
    const cat = document.getElementById('prodCategory').value.substring(0, 3).toUpperCase();
    const rand = Math.floor(1000 + Math.random() * 9000);
    document.getElementById('prodSKU').value = `GL-${cat}-${rand}`;
}

function previewModalImage() {
    const url = document.getElementById('prodImage').value;
    const container = document.getElementById('imagePreviewContainer');
    const img = document.getElementById('imagePreview');
    if (url) {
        img.src = url;
        container.classList.remove('hidden');
    } else {
        container.classList.add('hidden');
    }
}

function handleSaveProduct(e) {
    e.preventDefault();
    const prodId = document.getElementById('prodId').value;
    const sizesRaw = document.getElementById('prodSizes').value;
    const sizesArr = sizesRaw.split(',').map(s => s.trim()).filter(Boolean);
    const weightVal = parseFloat(document.getElementById('prodWeight').value) || 0;
    const priceVal = parseFloat(document.getElementById('prodPrice').value) || 0;
    const karatVal = document.getElementById('prodKarat').value;
    const categoryVal = document.getElementById('prodCategory').value;
    const titleVal = document.getElementById('prodTitle').value;

    const existingProd = prodId ? state.products.find(p => p.id === prodId) : null;

    const productData = {
        title: titleVal,
        sku: document.getElementById('prodSKU').value,
        category: categoryVal,
        karat: karatVal,
        sizes: sizesArr.length > 0 ? sizesArr : ['Standard'],
        weight: weightVal,
        price: priceVal,
        desc: (existingProd && existingProd.desc) ? existingProd.desc : `Exquisite ${karatVal} solid gold ${titleVal.toLowerCase()}, certified purity and handcrafted to perfection.`,
        image: document.getElementById('prodImage').value || 'https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=600&q=80'
    };

    const targetId = prodId || ('prod-' + Date.now());
    const finalProduct = { id: targetId, ...productData };

    // Instant Optimistic UI Update
    const idx = state.products.findIndex(p => p.id === targetId);
    if (idx > -1) {
        state.products[idx] = finalProduct;
    } else {
        state.products.push(finalProduct);
    }
    renderProductsCatalogue();
    renderStats();
    closeProductModal();
    showNotification('Jewellery item saved!');

    // Background sync to Firebase
    if (window.GoldLuxeFirebase && window.GoldLuxeFirebase.isConnected) {
        window.GoldLuxeFirebase.saveProduct(finalProduct).catch(err => {
            console.error("Sync error:", err);
            showNotification('Warning: Sync error with database.');
        });
    }
}

function deleteProduct(id) {
    if (!confirm('Are you sure you want to delete this item?')) return;

    // Instant Optimistic UI Update
    state.products = state.products.filter(p => p.id !== id);
    renderProductsCatalogue();
    renderStats();
    showNotification('Item deleted.');

    // Background sync to Firebase
    if (window.GoldLuxeFirebase && window.GoldLuxeFirebase.isConnected) {
        window.GoldLuxeFirebase.deleteProduct(id).catch(err => {
            console.error("Delete sync error:", err);
        });
    }
}

function deleteOrder(id) {
    if (!confirm('Are you sure you want to delete this order?')) return;

    // Instant Optimistic UI Update
    state.orders = state.orders.filter(o => o.id !== id && o.orderId !== id);
    renderOrdersTable();
    renderStats();
    showNotification('Order deleted.');

    // Background sync to Firebase
    if (window.GoldLuxeFirebase && window.GoldLuxeFirebase.isConnected) {
        window.GoldLuxeFirebase.deleteOrder(id).catch(err => {
            console.error("Order delete sync error:", err);
        });
    }
}

function markOrderPaid(id) {
    // Instant Optimistic UI Update
    const order = state.orders.find(o => o.id === id || o.orderId === id);
    if (order) {
        order.paymentStatus = 'Paid';
        renderOrdersTable();
    }
    showNotification('Order marked as Paid.');

    // Background sync to Firebase
    if (window.GoldLuxeFirebase && window.GoldLuxeFirebase.isConnected) {
        window.GoldLuxeFirebase.updateOrderStatus(id, 'Paid').catch(err => {
            console.error("Order status sync error:", err);
        });
    }
}

function setOrderTrackingLink(id) {
    const order = state.orders.find(o => o.id === id || o.orderId === id);
    if (!order) return;
    document.getElementById('trackOrderId').value = id;
    document.getElementById('trackUrlInput').value = order.trackingLink || '';
    document.getElementById('trackImageInput').value = order.trackingImage || '';
    previewTrackingModalImage();
    document.getElementById('orderTrackingModal').classList.remove('hidden');
}

function closeOrderTrackingModal() {
    document.getElementById('orderTrackingModal').classList.add('hidden');
}

function previewTrackingModalImage() {
    const url = document.getElementById('trackImageInput').value;
    const container = document.getElementById('trackImagePreviewContainer');
    const img = document.getElementById('trackImagePreview');
    if (url) {
        img.src = url;
        container.classList.remove('hidden');
    } else {
        container.classList.add('hidden');
    }
}

function handleSaveOrderTracking(e) {
    e.preventDefault();
    const id = document.getElementById('trackOrderId').value;
    const trackingLink = document.getElementById('trackUrlInput').value.trim();
    const trackingImage = document.getElementById('trackImageInput').value.trim();

    const order = state.orders.find(o => o.id === id || o.orderId === id);
    if (order) {
        order.trackingLink = trackingLink;
        order.trackingImage = trackingImage;
        renderOrdersTable();
        showNotification('Tracking info updated successfully.');
    }
    closeOrderTrackingModal();

    if (window.GoldLuxeFirebase && window.GoldLuxeFirebase.isConnected) {
        window.GoldLuxeFirebase.updateOrderTracking(id, trackingLink, trackingImage).catch(err => {
            console.error("Tracking sync error:", err);
        });
    }
}

function saveWebsiteSettings() {
    const brandName = document.getElementById('setting-brand-name').value;
    const logoUrl = document.getElementById('setting-logo-url').value;
    const csMessengerLink = document.getElementById('setting-messenger-link').value;

    const settingsData = { brandName, logoUrl, csMessengerLink };
    state.settings = { ...state.settings, ...settingsData };
    showNotification('Website settings updated!');

    if (window.GoldLuxeFirebase && window.GoldLuxeFirebase.isConnected) {
        window.GoldLuxeFirebase.saveSettings(settingsData).catch(err => {
            console.error("Settings sync error:", err);
        });
    }
}

function showNotification(msg) {
    const notif = document.getElementById('toast-notif');
    notif.innerText = msg;
    notif.classList.remove('translate-y-20', 'opacity-0');
    setTimeout(() => {
        notif.classList.add('translate-y-20', 'opacity-0');
    }, 2500);
}

// Expose functions globally for inline HTML event handlers (onclick, onsubmit, onchange)
window.switchTab = switchTab;
window.openProductModal = openProductModal;
window.closeProductModal = closeProductModal;
window.autoGenerateSKU = autoGenerateSKU;
window.previewModalImage = previewModalImage;
window.handleSaveProduct = handleSaveProduct;
window.deleteProduct = deleteProduct;
window.deleteOrder = deleteOrder;
window.markOrderPaid = markOrderPaid;
window.setOrderTrackingLink = setOrderTrackingLink;
window.closeOrderTrackingModal = closeOrderTrackingModal;
window.previewTrackingModalImage = previewTrackingModalImage;
window.handleSaveOrderTracking = handleSaveOrderTracking;
window.saveWebsiteSettings = saveWebsiteSettings;

// Start Firestore listeners
initSubscriptions();
