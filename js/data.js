/**
 * Mupiebeads Data Store & Cart Management Module
 * Mengelola penyimpanan produk, stok, keranjang belanja, dan pesanan berbasis localStorage.
 */

const STORAGE_KEYS = {
    PRODUCTS: 'mupie_products_v1',
    ORDERS: 'mupie_orders_v1',
    CART: 'mupie_cart_v1',
    ADMIN_AUTH: 'mupie_admin_session'
};

// Data awal produk jika localStorage masih kosong
const INITIAL_PRODUCTS = [
    {
        id: 'prod-1',
        name: 'Keychain Karakter Anime Seri A',
        category: 'keychain',
        price: 18500,
        stock: 8,
        image: 'images/keychain1.jpeg',
        description: 'Gantungan kunci hama beads karakter anime lucu dan rapi.'
    },
    {
        id: 'prod-2',
        name: 'Keychain Pastel Kawaii Series',
        category: 'keychain',
        price: 19000,
        stock: 3, // Low stock contoh
        image: 'images/keychain2.jpeg',
        description: 'Koleksi gantungan kunci warna-warni pastel manis.'
    },
    {
        id: 'prod-3',
        name: 'Cover Saklar Lampu Estetik',
        category: 'saklar',
        price: 25000,
        stock: 12,
        image: 'images/saklar1.jpeg',
        description: 'Dekorasi saklar lampu ruangan dengan nuansa pixel art estetik.'
    },
    {
        id: 'prod-4',
        name: 'Frame Pajangan Meja Pixel Art',
        category: 'frame',
        price: 45000,
        stock: 0, // Out of stock contoh
        image: 'images/frame1.jpeg',
        description: 'Pajangan bingkai meja kerajinan manik hama beads.'
    },
    {
        id: 'prod-5',
        name: 'Figur Karakter Mini Standee',
        category: 'standee',
        price: 22000,
        stock: 6,
        image: 'images/bentuk1.jpeg',
        description: 'Standee mini karakter untuk ditaruh di meja belajar atau etalase.'
    },
    {
        id: 'prod-6',
        name: 'Cover Saklar Motif Karakter V2',
        category: 'saklar',
        price: 38000,
        stock: 5,
        image: 'images/saklar2.jpeg',
        description: 'Hiasan saklar dinding karakter pilihan warna pastel.'
    }
];

const MupieData = {
    // ===== PRODUK CRUD =====
    getProducts() {
        const stored = localStorage.getItem(STORAGE_KEYS.PRODUCTS);
        if (!stored) {
            this.setProducts(INITIAL_PRODUCTS);
            return INITIAL_PRODUCTS;
        }
        try {
            return JSON.parse(stored);
        } catch (e) {
            console.error('Error parsing products data:', e);
            return INITIAL_PRODUCTS;
        }
    },

    setProducts(products) {
        localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(products));
    },

    getProductById(id) {
        return this.getProducts().find(p => p.id === id);
    },

    addProduct(productData) {
        const products = this.getProducts();
        const newProduct = {
            id: 'prod-' + Date.now(),
            name: productData.name,
            category: productData.category || 'keychain',
            price: Number(productData.price) || 0,
            stock: Number(productData.stock) || 0,
            image: productData.image || 'images/keychain1.jpeg',
            description: productData.description || ''
        };
        products.unshift(newProduct);
        this.setProducts(products);
        return newProduct;
    },

    updateProduct(id, updatedData) {
        const products = this.getProducts();
        const index = products.findIndex(p => p.id === id);
        if (index !== -1) {
            products[index] = {
                ...products[index],
                ...updatedData,
                price: Number(updatedData.price !== undefined ? updatedData.price : products[index].price),
                stock: Number(updatedData.stock !== undefined ? updatedData.stock : products[index].stock)
            };
            this.setProducts(products);
            return products[index];
        }
        return null;
    },

    deleteProduct(id) {
        let products = this.getProducts();
        products = products.filter(p => p.id !== id);
        this.setProducts(products);
        // Hapus juga dari cart jika ada
        this.removeFromCart(id);
    },

    // ===== MANAJEMEN KERANJANG =====
    getCart() {
        const stored = localStorage.getItem(STORAGE_KEYS.CART);
        if (!stored) return [];
        try {
            return JSON.parse(stored);
        } catch (e) {
            return [];
        }
    },

    setCart(cart) {
        localStorage.setItem(STORAGE_KEYS.CART, JSON.stringify(cart));
        window.dispatchEvent(new CustomEvent('cartUpdated', { detail: { cart } }));
    },

    addToCart(productId, qty = 1) {
        const product = this.getProductById(productId);
        if (!product) return { success: false, message: 'Produk tidak ditemukan.' };
        if (product.stock <= 0) return { success: false, message: 'Maaf, stok produk ini sedang habis!' };

        const cart = this.getCart();
        const existingItem = cart.find(item => item.id === productId);

        const currentQty = existingItem ? existingItem.qty : 0;
        const targetQty = currentQty + qty;

        if (targetQty > product.stock) {
            return {
                success: false,
                message: `Stok tidak mencukupi! Hanya tersedia ${product.stock} pcs.`
            };
        }

        if (existingItem) {
            existingItem.qty = targetQty;
        } else {
            cart.push({
                id: product.id,
                name: product.name,
                price: product.price,
                image: product.image,
                qty: qty
            });
        }

        this.setCart(cart);
        return { success: true, message: `"${product.name}" berhasil ditambahkan ke keranjang!` };
    },

    updateCartQty(productId, newQty) {
        const product = this.getProductById(productId);
        const cart = this.getCart();
        const item = cart.find(i => i.id === productId);

        if (!item) return { success: false };

        if (newQty <= 0) {
            return this.removeFromCart(productId);
        }

        const maxStock = product ? product.stock : item.qty;
        if (newQty > maxStock) {
            item.qty = maxStock;
            this.setCart(cart);
            return {
                success: false,
                message: `Maksimal pembelian untuk item ini adalah ${maxStock} pcs (sesuai sisa stok).`
            };
        }

        item.qty = newQty;
        this.setCart(cart);
        return { success: true };
    },

    removeFromCart(productId) {
        let cart = this.getCart();
        cart = cart.filter(item => item.id !== productId);
        this.setCart(cart);
        return { success: true };
    },

    clearCart() {
        localStorage.removeItem(STORAGE_KEYS.CART);
        window.dispatchEvent(new CustomEvent('cartUpdated', { detail: { cart: [] } }));
    },

    getCartTotal() {
        const cart = this.getCart();
        const count = cart.reduce((sum, item) => sum + item.qty, 0);
        const total = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
        return { count, total };
    },

    // ===== PESANAN (ORDERS) =====
    getOrders() {
        const stored = localStorage.getItem(STORAGE_KEYS.ORDERS);
        if (!stored) return [];
        try {
            return JSON.parse(stored);
        } catch (e) {
            return [];
        }
    },

    setOrders(orders) {
        localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(orders));
    },

    createOrder(customerData) {
        const cart = this.getCart();
        if (cart.length === 0) {
            return { success: false, message: 'Keranjang belanja masih kosong.' };
        }

        // Validasi ketersediaan stok kembali sebelum checkout
        const products = this.getProducts();
        for (const item of cart) {
            const prod = products.find(p => p.id === item.id);
            if (!prod || prod.stock < item.qty) {
                return {
                    success: false,
                    message: `Gagal checkout: Stok produk "${item.name}" tidak mencukupi (Tersedia: ${prod ? prod.stock : 0} pcs). Silakan sesuaikan jumlah di keranjang.`
                };
            }
        }

        // Potong stok produk secara otomatis
        for (const item of cart) {
            const prodIndex = products.findIndex(p => p.id === item.id);
            if (prodIndex !== -1) {
                products[prodIndex].stock -= item.qty;
                if (products[prodIndex].stock < 0) products[prodIndex].stock = 0;
            }
        }
        this.setProducts(products);

        // Buat Order Baru
        const { total } = this.getCartTotal();
        const orderId = 'ORD-' + Math.floor(100000 + Math.random() * 900000);
        const newOrder = {
            id: orderId,
            date: new Date().toISOString(),
            customer: {
                name: customerData.name,
                phone: customerData.phone,
                address: customerData.address,
                notes: customerData.notes || '',
                paymentMethod: customerData.paymentMethod || 'Transfer Bank / QRIS'
            },
            items: [...cart],
            totalAmount: total,
            status: 'Menunggu Pembayaran' // 'Menunggu Pembayaran', 'Diproses', 'Dikirim', 'Selesai', 'Dibatalkan'
        };

        const orders = this.getOrders();
        orders.unshift(newOrder);
        this.setOrders(orders);

        // Kosongkan keranjang setelah order dibuat
        this.clearCart();

        return {
            success: true,
            order: newOrder,
            message: 'Pesanan berhasil dibuat!'
        };
    },

    updateOrderStatus(orderId, newStatus, restoreStockOnCancel = true) {
        const orders = this.getOrders();
        const order = orders.find(o => o.id === orderId);
        if (!order) return { success: false, message: 'Pesanan tidak ditemukan.' };

        const oldStatus = order.status;
        order.status = newStatus;

        // Jika status diubah menjadi "Dibatalkan" dan sebelumnya bukan dibatalkan, kembalikan stok
        if (newStatus === 'Dibatalkan' && oldStatus !== 'Dibatalkan' && restoreStockOnCancel) {
            const products = this.getProducts();
            order.items.forEach(item => {
                const prod = products.find(p => p.id === item.id);
                if (prod) {
                    prod.stock += item.qty;
                }
            });
            this.setProducts(products);
        }

        this.setOrders(orders);
        return { success: true, message: `Status pesanan #${orderId} berhasil diubah menjadi "${newStatus}".` };
    },

    deleteOrder(orderId) {
        let orders = this.getOrders();
        orders = orders.filter(o => o.id !== orderId);
        this.setOrders(orders);
        return { success: true };
    },

    // ===== FORMATTING HELPER =====
    formatRupiah(number) {
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0
        }).format(number);
    }
};

// Global export
window.MupieData = MupieData;

