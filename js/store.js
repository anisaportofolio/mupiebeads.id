/**
 * Mupiebeads Storefront UI Controller
 * Mengatur render produk dinamis, badge stok, keranjang belanja, dan checkout
 */

document.addEventListener('DOMContentLoaded', () => {
    initStore();
});

let currentCategoryFilter = 'all';

function initStore() {
    renderProducts();
    updateCartUI();
    setupEventListeners();
}

// ===== RENDER KATALOG PRODUK DINAMIS =====
function renderProducts() {
    const container = document.getElementById('dynamicProductGrid');
    if (!container) return;

    const products = MupieData.getProducts();
    const filtered = currentCategoryFilter === 'all' 
        ? products 
        : products.filter(p => p.category === currentCategoryFilter);

    if (filtered.length === 0) {
        container.innerHTML = `
            <div style="grid-column: 1/-1; text-align: center; padding: 40px 20px; background: #fff; border-radius: 16px; border: 1px dashed var(--border-soft);">
                <p style="font-size: 1.1rem; color: var(--text-muted); margin-bottom: 12px;">Belum ada produk di kategori ini.</p>
                <button onclick="filterCategory('all', this)" class="btn btn-outline">Lihat Semua Kategori</button>
            </div>
        `;
        return;
    }

    container.innerHTML = filtered.map(prod => {
        const isOutOfStock = prod.stock <= 0;
        const isLowStock = prod.stock > 0 && prod.stock <= 5;

        let stockBadgeHtml = '';
        let buttonActionHtml = '';

        if (isOutOfStock) {
            stockBadgeHtml = `<span class="badge-stock out">✕ Stok Habis</span>`;
            buttonActionHtml = `
                <button class="btn btn-sm btn-disabled" disabled title="Produk sedang habis">Habis</button>
                <a href="https://wa.me/6281234567890?text=Halo%20mupiebeads,%20saya%20tertarik%20dengan%20produk%20${encodeURIComponent(prod.name)}%20yang%20stoknya%20habis.%20Apakah%20bisa%20PO/Custom?" target="_blank" class="btn btn-sm btn-outline-pink" title="Pre-Order / Request Custom">PO Custom</a>
            `;
        } else if (isLowStock) {
            stockBadgeHtml = `<span class="badge-stock low">🔥 Sisa ${prod.stock} pcs!</span>`;
            buttonActionHtml = `
                <button onclick="handleAddToCart('${prod.id}')" class="btn btn-sm btn-primary">
                    <span>+ Keranjang</span>
                </button>
            `;
        } else {
            stockBadgeHtml = `<span class="badge-stock ready">✓ Stok: ${prod.stock} pcs</span>`;
            buttonActionHtml = `
                <button onclick="handleAddToCart('${prod.id}')" class="btn btn-sm btn-primary">
                    <span>+ Keranjang</span>
                </button>
            `;
        }

        const categoryLabels = {
            'keychain': 'Gantungan Kunci',
            'saklar': 'Dekorasi Saklar',
            'frame': 'Pajangan Frame',
            'standee': 'Mini Standee'
        };

        const categoryName = categoryLabels[prod.category] || prod.category;

        return `
            <div class="product-card ${isOutOfStock ? 'card-out-of-stock' : ''}">
                <div class="product-img-wrapper">
                    ${stockBadgeHtml}
                    <img src="${prod.image}" alt="${prod.name}" onerror="this.src='images/keychain1.jpeg'">
                </div>
                <div class="product-content">
                    <span class="product-category">${categoryName}</span>
                    <h3 class="product-name">${prod.name}</h3>
                    <p class="product-desc-short">${prod.description || 'Karya manik hama beads buatan tangan dengan kualitas rapi.'}</p>
                    <div class="product-price-row">
                        <div>
                            <span class="product-price">${MupieData.formatRupiah(prod.price)}</span>
                        </div>
                        <div class="product-actions-wrap">
                            ${buttonActionHtml}
                        </div>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

// ===== FILTER KATEGORI =====
function filterCategory(category, element) {
    currentCategoryFilter = category;
    document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
    if (element) {
        element.classList.add('active');
    }
    renderProducts();
}

// ===== TAMBAH KE KERANJANG =====
function handleAddToCart(productId) {
    const result = MupieData.addToCart(productId, 1);
    if (result.success) {
        showToast(result.message, 'success');
        updateCartUI();
        openCartDrawer();
    } else {
        showToast(result.message, 'warning');
    }
}

// ===== UPDATE UI KERANJANG =====
function updateCartUI() {
    const cart = MupieData.getCart();
    const { count, total } = MupieData.getCartTotal();

    // Update Badge di Header
    const badge = document.getElementById('cartBadgeCount');
    if (badge) {
        badge.textContent = count;
        badge.style.display = count > 0 ? 'inline-flex' : 'none';
    }

    // Update Isi Drawer Keranjang
    const cartItemsContainer = document.getElementById('cartItemsContainer');
    const cartTotalPrice = document.getElementById('cartTotalPrice');
    const cartFooter = document.getElementById('cartFooter');
    const emptyCartMsg = document.getElementById('emptyCartMsg');

    if (!cartItemsContainer) return;

    if (cart.length === 0) {
        cartItemsContainer.innerHTML = '';
        if (emptyCartMsg) emptyCartMsg.style.display = 'block';
        if (cartFooter) cartFooter.style.display = 'none';
        return;
    }

    if (emptyCartMsg) emptyCartMsg.style.display = 'none';
    if (cartFooter) cartFooter.style.display = 'block';
    if (cartTotalPrice) cartTotalPrice.textContent = MupieData.formatRupiah(total);

    const products = MupieData.getProducts();

    cartItemsContainer.innerHTML = cart.map(item => {
        const prod = products.find(p => p.id === item.id);
        const maxStock = prod ? prod.stock : item.qty;

        return `
            <div class="cart-item-row">
                <img src="${item.image}" alt="${item.name}" class="cart-item-img" onerror="this.src='images/keychain1.jpeg'">
                <div class="cart-item-info">
                    <h4 class="cart-item-title">${item.name}</h4>
                    <div class="cart-item-price">${MupieData.formatRupiah(item.price)}</div>
                    <div class="cart-item-stock-info">Tersedia: ${maxStock} pcs</div>
                    <div class="cart-item-actions">
                        <div class="qty-control">
                            <button type="button" class="qty-btn" onclick="changeCartQty('${item.id}', ${item.qty - 1})">-</button>
                            <span class="qty-val">${item.qty}</span>
                            <button type="button" class="qty-btn" onclick="changeCartQty('${item.id}', ${item.qty + 1})" ${item.qty >= maxStock ? 'disabled' : ''}>+</button>
                        </div>
                        <button type="button" class="btn-remove-item" onclick="removeCartItem('${item.id}')" title="Hapus item">
                            🗑️
                        </button>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

function changeCartQty(productId, newQty) {
    const res = MupieData.updateCartQty(productId, newQty);
    if (!res.success && res.message) {
        showToast(res.message, 'warning');
    }
    updateCartUI();
}

function removeCartItem(productId) {
    MupieData.removeFromCart(productId);
    showToast('Item dihapus dari keranjang.', 'info');
    updateCartUI();
}

// ===== CART DRAWER & MODAL TOGGLES =====
function openCartDrawer() {
    const drawer = document.getElementById('cartDrawer');
    const overlay = document.getElementById('cartOverlay');
    if (drawer && overlay) {
        drawer.classList.add('open');
        overlay.classList.add('open');
        document.body.style.overflow = 'hidden';
    }
}

function closeCartDrawer() {
    const drawer = document.getElementById('cartDrawer');
    const overlay = document.getElementById('cartOverlay');
    if (drawer && overlay) {
        drawer.classList.remove('open');
        overlay.classList.remove('open');
        document.body.style.overflow = '';
    }
}

// ===== CHECKOUT MODAL =====
function openCheckoutModal() {
    const cart = MupieData.getCart();
    if (cart.length === 0) {
        showToast('Keranjang belanja Anda masih kosong!', 'warning');
        return;
    }

    closeCartDrawer();
    const modal = document.getElementById('checkoutModal');
    if (modal) {
        renderCheckoutSummary();
        modal.classList.add('active');
        document.body.style.overflow = 'hidden';
    }
}

function closeCheckoutModal() {
    const modal = document.getElementById('checkoutModal');
    if (modal) {
        modal.classList.remove('active');
        document.body.style.overflow = '';
    }
}

function renderCheckoutSummary() {
    const summaryContainer = document.getElementById('checkoutSummaryItems');
    const summaryTotal = document.getElementById('checkoutSummaryTotal');
    if (!summaryContainer) return;

    const cart = MupieData.getCart();
    const { total } = MupieData.getCartTotal();

    summaryContainer.innerHTML = cart.map(item => `
        <div class="summary-item-row">
            <span>${item.name} x <b>${item.qty}</b></span>
            <span>${MupieData.formatRupiah(item.price * item.qty)}</span>
        </div>
    `).join('');

    if (summaryTotal) {
        summaryTotal.textContent = MupieData.formatRupiah(total);
    }
}

// ===== SUBMIT PEMBELIAN / CHECKOUT =====
function handleCheckoutSubmit(e) {
    e.preventDefault();

    const name = document.getElementById('custName').value.trim();
    const phone = document.getElementById('custPhone').value.trim();
    const address = document.getElementById('custAddress').value.trim();
    const paymentMethod = document.getElementById('custPayment').value;
    const notes = document.getElementById('custNotes').value.trim();

    if (!name || !phone || !address) {
        showToast('Mohon lengkapi Nama, No. WhatsApp, dan Alamat pengiriman.', 'warning');
        return;
    }

    const customerData = { name, phone, address, paymentMethod, notes };
    const result = MupieData.createOrder(customerData);

    if (!result.success) {
        showToast(result.message, 'warning');
        return;
    }

    // Sukses: Tutup modal checkout, render ulang katalog (stok sudah berkurang), update cart
    closeCheckoutModal();
    renderProducts();
    updateCartUI();

    // Buka Modal Sukses dengan info Order & Tombol WA
    showSuccessOrderModal(result.order);
}

function showSuccessOrderModal(order) {
    const modal = document.getElementById('orderSuccessModal');
    if (!modal) return;

    document.getElementById('successOrderId').textContent = '#' + order.id;
    document.getElementById('successOrderTotal').textContent = MupieData.formatRupiah(order.totalAmount);
    
    // Siapkan teks konfirmasi WhatsApp
    let waMessage = `*Halo Mupiebeads.id! Saya ingin konfirmasi pesanan baru:*\n\n`;
    waMessage += `📋 *No. Pesanan:* #${order.id}\n`;
    waMessage += `👤 *Nama Pembeli:* ${order.customer.name}\n`;
    waMessage += `📱 *No. WhatsApp:* ${order.customer.phone}\n`;
    waMessage += `📍 *Alamat Kirim:* ${order.customer.address}\n`;
    waMessage += `💳 *Metode Pembayaran:* ${order.customer.paymentMethod}\n`;
    if (order.customer.notes) {
        waMessage += `📝 *Catatan:* ${order.customer.notes}\n`;
    }
    waMessage += `\n🛒 *Rincian Produk:*\n`;
    order.items.forEach((item, index) => {
        waMessage += `${index + 1}. ${item.name} (${item.qty} pcs) = ${MupieData.formatRupiah(item.price * item.qty)}\n`;
    });
    waMessage += `\n💰 *Total Pembayaran:* ${MupieData.formatRupiah(order.totalAmount)}\n\n`;
    waMessage += `Mohon info nomor rekening / QRIS untuk pembayaran ya. Terima kasih! ✨`;

    const waLink = `https://wa.me/6281234567890?text=${encodeURIComponent(waMessage)}`;
    const waBtn = document.getElementById('btnConfirmWA');
    if (waBtn) {
        waBtn.href = waLink;
    }

    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeSuccessModal() {
    const modal = document.getElementById('orderSuccessModal');
    if (modal) {
        modal.classList.remove('active');
        document.body.style.overflow = '';
    }
}

// ===== TOAST NOTIFICATION =====
function showToast(message, type = 'info') {
    let toast = document.getElementById('mupieToast');
    if (!toast) {
        toast = document.createElement('div');
        toast.id = 'mupieToast';
        toast.className = 'mupie-toast';
        document.body.appendChild(toast);
    }

    const icon = type === 'success' ? '✅' : (type === 'warning' ? '⚠️' : 'ℹ️');
    toast.innerHTML = `<span class="toast-icon">${icon}</span> <span>${message}</span>`;
    toast.className = `mupie-toast show ${type}`;

    clearTimeout(window.toastTimer);
    window.toastTimer = setTimeout(() => {
        toast.className = 'mupie-toast';
    }, 3500);
}

// ===== EVENT LISTENERS =====
function setupEventListeners() {
    // Sinkronisasi jika ada perubahan data dari tab lain (misal dari admin.html)
    window.addEventListener('storage', (e) => {
        if (e.key === 'mupie_products_v1') {
            renderProducts();
            updateCartUI();
        }
    });

    const checkoutForm = document.getElementById('checkoutForm');
    if (checkoutForm) {
        checkoutForm.addEventListener('submit', handleCheckoutSubmit);
    }
}

// Global functions for inline HTML calls
window.filterCategory = filterCategory;
window.handleAddToCart = handleAddToCart;
window.changeCartQty = changeCartQty;
window.removeCartItem = removeCartItem;
window.openCartDrawer = openCartDrawer;
window.closeCartDrawer = closeCartDrawer;
window.openCheckoutModal = openCheckoutModal;
window.closeCheckoutModal = closeCheckoutModal;
window.closeSuccessModal = closeSuccessModal;

