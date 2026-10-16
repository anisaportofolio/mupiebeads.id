/**
 * Mupiebeads Admin Dashboard Controller
 * Mengatur Otentikasi Admin, CRUD Produk & Stok, serta Manajemen Pesanan Masuk
 */

document.addEventListener('DOMContentLoaded', () => {
    checkAdminAuth();
    setupAdminForms();
});

// ===== OTENTIKASI ADMIN =====
const LOGIN_PAGE = 'ownermaulogin.html';

function checkAdminAuth() {
    const isAuth = sessionStorage.getItem('mupie_admin_logged_in') === 'true';

    if (isAuth) {
        const adminApp = document.getElementById('adminApp');
        if (adminApp) adminApp.style.display = 'flex';
        initAdminDashboard();
    } else {
        window.location.href = LOGIN_PAGE;
    }
}

function handleAdminLogout() {
    if (confirm('Apakah Anda yakin ingin keluar dari panel admin?')) {
        sessionStorage.removeItem('mupie_admin_logged_in');
        window.location.href = LOGIN_PAGE;
    }
}

// ===== INISIALISASI DASHBOARD =====
function initAdminDashboard() {
    renderStats();
    renderProductsTable();
    renderOrdersTable();
}

// ===== TAB NAVIGATION =====
function switchAdminTab(tabName, linkElement) {
    document.querySelectorAll('.sidebar-link').forEach(link => link.classList.remove('active'));
    if (linkElement) linkElement.classList.add('active');

    const tabProducts = document.getElementById('tabProducts');
    const tabOrders = document.getElementById('tabOrders');
    const tabTitle = document.getElementById('currentTabTitle');

    if (tabName === 'products') {
        tabProducts.style.display = 'block';
        tabOrders.style.display = 'none';
        tabTitle.textContent = '📦 Manajemen Produk & Stok';
        renderProductsTable();
    } else if (tabName === 'orders') {
        tabProducts.style.display = 'none';
        tabOrders.style.display = 'block';
        tabTitle.textContent = '🛒 Kelola Pesanan Masuk';
        renderOrdersTable();
    }
    renderStats();
}

// ===== STATS CALCULATION =====
function renderStats() {
    const products = MupieData.getProducts();
    const orders = MupieData.getOrders();

    const totalProducts = products.length;
    const lowStockCount = products.filter(p => p.stock <= 5).length;
    const totalOrders = orders.length;

    // Total pendapatan dari pesanan yang tidak dibatalkan
    const totalRevenue = orders
        .filter(o => o.status !== 'Dibatalkan')
        .reduce((sum, o) => sum + (o.totalAmount || 0), 0);

    document.getElementById('statTotalProducts').textContent = totalProducts;
    document.getElementById('statLowStock').textContent = lowStockCount;
    document.getElementById('statTotalOrders').textContent = totalOrders;
    document.getElementById('statTotalRevenue').textContent = MupieData.formatRupiah(totalRevenue);
}

// ===== CRUD PRODUK: READ / TABLE =====
function renderProductsTable() {
    const tbody = document.getElementById('productTableBody');
    if (!tbody) return;

    const searchTerm = (document.getElementById('searchProductInput')?.value || '').toLowerCase();
    const categoryFilter = document.getElementById('filterProductCategory')?.value || 'all';

    let products = MupieData.getProducts();

    if (categoryFilter !== 'all') {
        products = products.filter(p => p.category === categoryFilter);
    }

    if (searchTerm) {
        products = products.filter(p =>
            p.name.toLowerCase().includes(searchTerm) ||
            (p.description && p.description.toLowerCase().includes(searchTerm))
        );
    }

    if (products.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="8" style="text-align:center; padding: 36px; color: var(--text-muted);">
                    Tidak ada data produk yang cocok.
                </td>
            </tr>
        `;
        return;
    }

    const categoryLabels = {
        'keychain': 'Gantungan Kunci',
        'saklar': 'Dekorasi Saklar',
        'frame': 'Pajangan Frame',
        'standee': 'Mini Standee'
    };

    tbody.innerHTML = products.map((prod, index) => {
        let statusBadge = '';
        if (prod.stock <= 0) {
            statusBadge = `<span class="badge-status out">Stok Habis</span>`;
        } else if (prod.stock <= 5) {
            statusBadge = `<span class="badge-status low">Menipis (${prod.stock})</span>`;
        } else {
            statusBadge = `<span class="badge-status ready">Tersedia (${prod.stock})</span>`;
        }

        return `
            <tr>
                <td style="font-weight: 600; color: var(--text-muted);">${index + 1}</td>
                <td>
                    <img src="${prod.image}" alt="${prod.name}" class="table-img" onerror="this.src='images/keychain1.jpeg'">
                </td>
                <td>
                    <strong>${prod.name}</strong>
                    <div style="font-size: 0.78rem; color: var(--text-muted);">${prod.description ? prod.description.substring(0, 45) + '...' : '-'}</div>
                </td>
                <td><span style="font-size: 0.82rem; background: #FAF0F4; color: var(--primary); padding: 4px 8px; border-radius: 4px; font-weight: 600;">${categoryLabels[prod.category] || prod.category}</span></td>
                <td style="font-weight: 700; color: var(--primary);">${MupieData.formatRupiah(prod.price)}</td>
                <td>
                    <div style="display: flex; align-items: center; gap: 6px;">
                        <b>${prod.stock}</b> pcs
                    </div>
                </td>
                <td>${statusBadge}</td>
                <td style="text-align: right;">
                    <button onclick="openProductModal('edit', '${prod.id}')" class="btn btn-sm btn-edit" title="Edit Produk">
                        ✏️ Edit
                    </button>
                    <button onclick="handleDeleteProduct('${prod.id}', '${prod.name}')" class="btn btn-sm btn-delete" title="Hapus Produk">
                        🗑️ Hapus
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

function handleSearchProduct() {
    renderProductsTable();
}

// ===== CRUD PRODUK: CREATE & UPDATE MODAL =====
function openProductModal(mode, productId = null) {
    const modal = document.getElementById('productModal');
    const title = document.getElementById('productModalTitle');
    const form = document.getElementById('productForm');

    form.reset();
    document.getElementById('customImageInputGroup').style.display = 'none';

    if (mode === 'edit' && productId) {
        const prod = MupieData.getProductById(productId);
        if (!prod) return;

        title.textContent = 'Edit Data Produk';
        document.getElementById('formProductId').value = prod.id;
        document.getElementById('formProdName').value = prod.name;
        document.getElementById('formProdCategory').value = prod.category;
        document.getElementById('formProdPrice').value = prod.price;
        document.getElementById('formProdStock').value = prod.stock;
        document.getElementById('formProdDesc').value = prod.description || '';

        // Preset vs custom image check
        const presetSelect = document.getElementById('formProdImagePreset');
        const hasPreset = Array.from(presetSelect.options).some(opt => opt.value === prod.image);

        if (hasPreset) {
            presetSelect.value = prod.image;
            updateImagePreview(prod.image);
        } else {
            presetSelect.value = 'custom';
            document.getElementById('customImageInputGroup').style.display = 'block';
            document.getElementById('formProdImageCustom').value = prod.image;
            updateImagePreview(prod.image);
        }
    } else {
        title.textContent = 'Tambah Produk Baru';
        document.getElementById('formProductId').value = '';
        updateImagePreview('images/keychain1.jpeg');
    }

    modal.classList.add('active');
}

function closeProductModal() {
    const modal = document.getElementById('productModal');
    if (modal) modal.classList.remove('active');
}

function handleImagePresetChange(val) {
    const customGroup = document.getElementById('customImageInputGroup');
    if (val === 'custom') {
        customGroup.style.display = 'block';
        const customUrl = document.getElementById('formProdImageCustom').value;
        updateImagePreview(customUrl || 'images/keychain1.jpeg');
    } else {
        customGroup.style.display = 'none';
        updateImagePreview(val);
    }
}

function updateImagePreview(src) {
    const preview = document.getElementById('modalImgPreview');
    if (preview) {
        preview.src = src || 'images/keychain1.jpeg';
    }
}

function handleProductFormSubmit(e) {
    e.preventDefault();

    const productId = document.getElementById('formProductId').value;
    const name = document.getElementById('formProdName').value.trim();
    const category = document.getElementById('formProdCategory').value;
    const price = Number(document.getElementById('formProdPrice').value);
    const stock = Number(document.getElementById('formProdStock').value);
    const description = document.getElementById('formProdDesc').value.trim();

    const imagePreset = document.getElementById('formProdImagePreset').value;
    let image = imagePreset;
    if (imagePreset === 'custom') {
        image = document.getElementById('formProdImageCustom').value.trim() || 'images/keychain1.jpeg';
    }

    const payload = { name, category, price, stock, image, description };

    if (productId) {
        // UPDATE (U)
        MupieData.updateProduct(productId, payload);
    } else {
        // CREATE (C)
        MupieData.addProduct(payload);
    }

    closeProductModal();
    renderProductsTable();
    renderStats();
}

// ===== CRUD PRODUK: DELETE =====
function handleDeleteProduct(productId, productName) {
    if (confirm(`Apakah Anda yakin ingin menghapus produk "${productName}"?`)) {
        MupieData.deleteProduct(productId);
        renderProductsTable();
        renderStats();
    }
}

// ===== KELOLA PESANAN (ORDERS) =====
function renderOrdersTable() {
    const tbody = document.getElementById('ordersTableBody');
    if (!tbody) return;

    const statusFilter = document.getElementById('filterOrderStatus')?.value || 'all';
    let orders = MupieData.getOrders();

    if (statusFilter !== 'all') {
        orders = orders.filter(o => o.status === statusFilter);
    }

    if (orders.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" style="text-align:center; padding: 36px; color: var(--text-muted);">
                    Belum ada pesanan masuk dalam kategori ini.
                </td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = orders.map(order => {
        const dateStr = new Date(order.date).toLocaleString('id-ID', {
            day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
        });

        const itemsHtml = order.items.map(item => `
            <div class="order-item-chip">
                ${item.name} <b>x${item.qty}</b>
            </div>
        `).join('');

        const statusClassMap = {
            'Menunggu Pembayaran': 'menunggu',
            'Diproses': 'diproses',
            'Dikirim': 'dikirim',
            'Selesai': 'selesai',
            'Dibatalkan': 'dibatalkan'
        };

        const statusClass = statusClassMap[order.status] || 'menunggu';

        // URL WhatsApp ke pembeli
        const waBuyerUrl = `https://wa.me/${order.customer.phone.replace(/[^0-9]/g, '')}?text=Halo%20kak%20${encodeURIComponent(order.customer.name)},%20kami%20dari%20Mupiebeads.id%20mengenai%20pesanan%20${order.id}`;

        return `
            <tr>
                <td>
                    <div style="font-weight: 700; color: var(--primary);">#${order.id}</div>
                    <div style="font-size: 0.78rem; color: var(--text-muted);">${dateStr}</div>
                </td>
                <td>
                    <strong>${order.customer.name}</strong>
                    <div style="font-size: 0.8rem; color: var(--text-muted);">📱 ${order.customer.phone}</div>
                    <div style="font-size: 0.78rem; color: var(--text-muted); max-width: 200px;">📍 ${order.customer.address}</div>
                    ${order.customer.notes ? `<div style="font-size: 0.75rem; color: #D63384; font-style:italic;">📝 ${order.customer.notes}</div>` : ''}
                </td>
                <td>
                    <div style="max-width: 250px;">
                        ${itemsHtml}
                    </div>
                </td>
                <td>
                    <strong style="color: var(--primary); font-size: 1rem;">${MupieData.formatRupiah(order.totalAmount)}</strong>
                    <div style="font-size: 0.75rem; color: var(--text-muted);">${order.customer.paymentMethod}</div>
                </td>
                <td>
                    <select class="filter-select badge-order-status ${statusClass}" onchange="handleChangeOrderStatus('${order.id}', this.value)" style="padding: 4px 8px; font-weight:700;">
                        <option value="Menunggu Pembayaran" ${order.status === 'Menunggu Pembayaran' ? 'selected' : ''}>⏳ Menunggu Pembayaran</option>
                        <option value="Diproses" ${order.status === 'Diproses' ? 'selected' : ''}>⚙️ Diproses</option>
                        <option value="Dikirim" ${order.status === 'Dikirim' ? 'selected' : ''}>🚚 Dikirim</option>
                        <option value="Selesai" ${order.status === 'Selesai' ? 'selected' : ''}>✅ Selesai</option>
                        <option value="Dibatalkan" ${order.status === 'Dibatalkan' ? 'selected' : ''}>❌ Dibatalkan</option>
                    </select>
                </td>
                <td style="text-align: right;">
                    <a href="${waBuyerUrl}" target="_blank" class="btn btn-sm btn-edit" title="Hubungi Pembeli via WhatsApp">
                        💬 Hubungi
                    </a>
                    <button onclick="handleDeleteOrder('${order.id}')" class="btn btn-sm btn-delete" title="Hapus Riwayat Pesanan">
                        🗑️
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

function handleChangeOrderStatus(orderId, newStatus) {
    const res = MupieData.updateOrderStatus(orderId, newStatus, true);
    if (res.success) {
        renderOrdersTable();
        renderStats();
    }
}

function handleDeleteOrder(orderId) {
    if (confirm(`Hapus data riwayat pesanan #${orderId}?`)) {
        MupieData.deleteOrder(orderId);
        renderOrdersTable();
        renderStats();
    }
}

// ===== SETUP FORMS =====
function setupAdminForms() {
    const productForm = document.getElementById('productForm');
    if (productForm) {
        productForm.addEventListener('submit', handleProductFormSubmit);
    }
}

// Global functions for inline HTML calls
window.switchAdminTab = switchAdminTab;
window.handleAdminLogout = handleAdminLogout;
window.openProductModal = openProductModal;
window.closeProductModal = closeProductModal;
window.handleImagePresetChange = handleImagePresetChange;
window.updateImagePreview = updateImagePreview;
window.handleDeleteProduct = handleDeleteProduct;
window.handleSearchProduct = handleSearchProduct;
window.renderOrdersTable = renderOrdersTable;
window.handleChangeOrderStatus = handleChangeOrderStatus;
window.handleDeleteOrder = handleDeleteOrder;

