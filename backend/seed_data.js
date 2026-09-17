
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const crypto = require('crypto');
const bcrypt = require('bcrypt');

const dbPath = path.join(__dirname, 'database.db');
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Không thể kết nối CSDL:', err.message);
        process.exit(1);
    }
});

const RUN = (sql, params = []) =>
    new Promise((resolve, reject) => db.run(sql, params, function (err) {
        if (err) reject(err); else resolve(this);
    }));
const GET = (sql, params = []) =>
    new Promise((resolve, reject) => db.get(sql, params, (e, r) => e ? reject(e) : resolve(r)));
const ALL = (sql, params = []) =>
    new Promise((resolve, reject) => db.all(sql, params, (e, r) => e ? reject(e) : resolve(r)));

const SEED = 20260822;
let _s = SEED >>> 0;
function srand() {
    _s = (_s * 1664525 + 1013904223) >>> 0;
    return _s / 4294967296;
}
const randInt = (a, b) => Math.floor(srand() * (b - a + 1)) + a;
const pick = (arr) => arr[Math.floor(srand() * arr.length)];
const chance = (p) => srand() < p;
const round2 = (n) => Math.round(n * 100) / 100;
const ts = () => Date.now().toString(36) + crypto.randomBytes(3).toString('hex');

const NOW = new Date();
const DAY_MS = 86400000;
const SIMULATION_DAYS = 180;

// Hàm lấy ngày cách đây `daysAgo` ngày, kèm giờ ngẫu nhiên trong giờ làm việc
function formatDateTime(daysAgo, hourMin = 8, hourMax = 18) {
    const d = new Date(NOW.getTime() - daysAgo * DAY_MS);
    d.setHours(randInt(hourMin, hourMax), randInt(0, 59), randInt(0, 59), 0);
    return d.toISOString().slice(0, 19).replace('T', ' ');
}

const CATEGORIES = ['Điện thoại', 'Laptop', 'Phụ kiện', 'Máy tính bảng', 'Đồng hồ thông minh', 'Âm thanh'];
const CAT_BRANDS = {
    'Điện thoại': ['Apple', 'Samsung', 'Xiaomi', 'Oppo'],
    'Laptop': ['Apple', 'Dell', 'Asus', 'Lenovo', 'HP'],
    'Máy tính bảng': ['Apple', 'Samsung', 'Xiaomi'],
    'Đồng hồ thông minh': ['Apple', 'Samsung', 'Garmin', 'Huawei'],
    'Phụ kiện': ['Logitech', 'Anker', 'Baseus', 'Ugreen'],
    'Âm thanh': ['Sony', 'JBL', 'Marshall', 'Sennheiser']
};

const PRODUCT_TEMPLATES = {
    'Điện thoại': [
        { model: 'iPhone 15 Pro Max 256GB', brand: 'Apple', price: 29990000 },
        { model: 'iPhone 15 128GB', brand: 'Apple', price: 19490000 },
        { model: 'iPhone 14 128GB', brand: 'Apple', price: 16990000 },
        { model: 'iPhone 13 128GB', brand: 'Apple', price: 13990000 },
        { model: 'Galaxy S24 Ultra 512GB', brand: 'Samsung', price: 28990000 },
        { model: 'Galaxy S24 Plus 256GB', brand: 'Samsung', price: 21990000 },
        { model: 'Galaxy A55 5G 128GB', brand: 'Samsung', price: 8990000 },
        { model: 'Galaxy Z Fold5 256GB', brand: 'Samsung', price: 32990000 },
        { model: 'Xiaomi 14 Ultra 512GB', brand: 'Xiaomi', price: 27990000 },
        { model: 'Redmi Note 13 Pro 128GB', brand: 'Xiaomi', price: 6490000 },
        { model: 'Oppo Find X7 Ultra', brand: 'Oppo', price: 22990000 },
        { model: 'Oppo Reno 11 Pro 5G', brand: 'Oppo', price: 11990000 }
    ],
    'Laptop': [
        { model: 'MacBook Pro 14 M3 Pro 18GB', brand: 'Apple', price: 48990000 },
        { model: 'MacBook Air 13 M2 8GB/256GB', brand: 'Apple', price: 23990000 },
        { model: 'MacBook Air 15 M3 16GB/512GB', brand: 'Apple', price: 36990000 },
        { model: 'Dell XPS 13 Plus Core i7', brand: 'Dell', price: 42990000 },
        { model: 'Dell Inspiron 15 Core i5', brand: 'Dell', price: 16490000 },
        { model: 'Asus ZenBook 14 OLED Ultra 7', brand: 'Asus', price: 27990000 },
        { model: 'Asus ROG Strix G16 RTX 4060', brand: 'Asus', price: 34990000 },
        { model: 'Lenovo ThinkPad X1 Carbon Gen 11', brand: 'Lenovo', price: 39990000 },
        { model: 'Lenovo Legion 5 Pro RTX 4070', brand: 'Lenovo', price: 38990000 },
        { model: 'HP Spectre x360 14 Core i7', brand: 'HP', price: 35990000 },
        { model: 'HP Pavilion 14 Core i5', brand: 'HP', price: 15490000 }
    ],
    'Máy tính bảng': [
        { model: 'iPad Pro 11 M4 Wi-Fi 256GB', brand: 'Apple', price: 27990000 },
        { model: 'iPad Air 5 M1 Wi-Fi 64GB', brand: 'Apple', price: 13990000 },
        { model: 'iPad Gen 10 10.9 Wi-Fi 64GB', brand: 'Apple', price: 9490000 },
        { model: 'Galaxy Tab S9 Ultra 256GB', brand: 'Samsung', price: 24990000 },
        { model: 'Galaxy Tab S9 FE 128GB', brand: 'Samsung', price: 9990000 },
        { model: 'Xiaomi Pad 6 8GB/256GB', brand: 'Xiaomi', price: 7990000 }
    ],
    'Đồng hồ thông minh': [
        { model: 'Apple Watch Ultra 2 GPS + Cellular', brand: 'Apple', price: 20990000 },
        { model: 'Apple Watch Series 9 GPS 41mm', brand: 'Apple', price: 9990000 },
        { model: 'Apple Watch SE 2023 GPS 40mm', brand: 'Apple', price: 5990000 },
        { model: 'Galaxy Watch 6 Classic 43mm', brand: 'Samsung', price: 7490000 },
        { model: 'Garmin Fenix 7 Pro Sapphire Solar', brand: 'Garmin', price: 21490000 },
        { model: 'Garmin Forerunner 265 Music', brand: 'Garmin', price: 10990000 },
        { model: 'Huawei Watch GT 4 46mm', brand: 'Huawei', price: 4990000 }
    ],
    'Phụ kiện': [
        { model: 'Chuột không dây Logitech MX Master 3S', brand: 'Logitech', price: 2290000 },
        { model: 'Bàn phím cơ Logitech MX Mechanical', brand: 'Logitech', price: 3490000 },
        { model: 'Chuột Gaming Logitech G502 Hero', brand: 'Logitech', price: 1090000 },
        { model: 'Củ sạc nhanh Anker 735 65W GaNPrime', brand: 'Anker', price: 1190000 },
        { model: 'Pin dự phòng Anker 737 24000mAh 140W', brand: 'Anker', price: 2890000 },
        { model: 'Hub chuyển đổi Ugreen 7-in-1 Type-C', brand: 'Ugreen', price: 790000 },
        { model: 'Cáp sạc Baseus Type-C 100W 1.2m', brand: 'Baseus', price: 150000 },
        { model: 'Đế sạc không dây Baseus 3-in-1 15W', brand: 'Baseus', price: 650000 }
    ],
    'Âm thanh': [
        { model: 'Tai nghe chống ồn Sony WH-1000XM5', brand: 'Sony', price: 7990000 },
        { model: 'Tai nghe không dây Sony WF-1000XM5', brand: 'Sony', price: 5490000 },
        { model: 'Loa Bluetooth JBL Charge 5', brand: 'JBL', price: 3690000 },
        { model: 'Loa Bluetooth JBL Boombox 3', brand: 'JBL', price: 10990000 },
        { model: 'Loa Marshall Stanmore III Bluetooth', brand: 'Marshall', price: 8990000 },
        { model: 'Loa Marshall Emberton II', brand: 'Marshall', price: 3990000 },
        { model: 'Tai nghe chụp tai Sennheiser Momentum 4', brand: 'Sennheiser', price: 8490000 }
    ]
};

const SUPPLIERS_DATA = [
    { code: 'NCC001', name: 'Công ty Cổ phần Thế Giới Số (Digiworld)', contact: 'Nguyễn Đình Tuấn', phone: '0901234567', email: 'contact@digiworld.com.vn', address: 'Tòa nhà Etown, 364 Cộng Hòa, Q. Tân Bình, TP.HCM' },
    { code: 'NCC002', name: 'Công ty TNHH Phân Phối FPT Synnex', contact: 'Trần Minh Hoàng', phone: '0912345678', email: 'info@synnexfpt.com.vn', address: 'Tòa nhà FPT, Phố Duy Tân, Q. Cầu Giấy, Hà Nội' },
    { code: 'NCC003', name: 'Công ty TNHH Dầu Khí Phân Phối PSD', contact: 'Lê Thanh Bình', phone: '0923456789', email: 'sales@psd.com.vn', address: 'Lầu 6, Tòa nhà PetroVietnam, 1-5 Lê Duẩn, Q. 1, TP.HCM' },
    { code: 'NCC004', name: 'Công ty TNHH Thương Mại Viễn Thông An Khang', contact: 'Phạm Thị Thảo', phone: '0934567890', email: 'ankhang@ankhangmobile.vn', address: 'Số 188 Nguyễn Văn Cừ, Q. Long Biên, Hà Nội' },
    { code: 'NCC005', name: 'Công ty CP Công Nghệ Sao Mai (Techlink VN)', contact: 'Vũ Đức Thịnh', phone: '0945678901', email: 'kinhdoanh@techlink.vn', address: 'Số 45 Quang Trung, Q. Hải Châu, Đà Nẵng' },
    { code: 'NCC006', name: 'Công ty TNHH Xuất Nhập Khẩu Gia Hưng', contact: 'Bùi Quang Hải', phone: '0956789012', email: 'giahung@giahungimport.com', address: 'Số 12 Bạch Đằng, Q. Hồng Bàng, Hải Phòng' },
    { code: 'NCC007', name: 'Công ty TNHH Linh Kiện Điện Tử Minh Long', contact: 'Ngô Quốc Bảo', phone: '0967890123', email: 'minhlong@minhlongtrading.vn', address: 'Số 77 Võ Thị Sáu, Q. 3, TP.HCM' },
    { code: 'NCC008', name: 'Công ty CP Phân Phối Thiết Bị Số Đại Phát', contact: 'Đỗ Hữu Thắng', phone: '0978901234', email: 'contact@daiphatgroup.vn', address: 'Số 209 Xã Đàn, Q. Đống Đa, Hà Nội' }
];

const WAREHOUSES_DATA = [
    { custom_id: 'KHO-HN', name: 'Kho Hà Nội', location: 'Kho Cảng Bạch Đằng, Hai Bà Trưng, Hà Nội', capacity: 10000 },
    { custom_id: 'KHO-HCM', name: 'Kho TP.HCM', location: 'Khu Công Nghiệp Tân Bình, TP.HCM', capacity: 15000 },
    { custom_id: 'KHO-DN', name: 'Kho Đà Nẵng', location: 'Khu Công Nghiệp Hòa Cầm, Đà Nẵng', capacity: 8000 },
    { custom_id: 'KHO-HP', name: 'Kho Hải Phòng', location: 'Khu Đô Thị Xi Măng, Hồng Bàng, Hải Phòng', capacity: 8000 }
];

const CUSTOMERS_DATA = [
    { name: 'Nguyễn Văn An', phone: '0981122334', email: 'an.nguyen@gmail.com', city: 'Hà Nội' },
    { name: 'Trần Thị Mai Hương', phone: '0972233445', email: 'huong.tran@yahoo.com', city: 'TP.HCM' },
    { name: 'Lê Hoàng Nam', phone: '0963344556', email: 'nam.le@gmail.com', city: 'Đà Nẵng' },
    { name: 'Phạm Minh Đức', phone: '0914455667', email: 'duc.pham@outlook.com', city: 'Hải Phòng' },
    { name: 'Hoàng Thị Thanh Tâm', phone: '0905566778', email: 'tam.hoang@gmail.com', city: 'Cần Thơ' },
    { name: 'Vũ Quốc Khánh', phone: '0936677889', email: 'khanh.vu@gmail.com', city: 'Biên Hòa' },
    { name: 'Đặng Tuấn Kiệt', phone: '0947788990', email: 'kiet.dang@fpt.edu.vn', city: 'Nha Trang' },
    { name: 'Bùi Lan Anh', phone: '0928899001', email: 'lananh.bui@gmail.com', city: 'Huế' },
    { name: 'Ngô Quang Vinh', phone: '0989900112', email: 'vinh.ngo@gmail.com', city: 'Vũng Tàu' },
    { name: 'Đỗ Thùy Linh', phone: '0971011121', email: 'thuylinh.do@gmail.com', city: 'Quảng Ninh' },
    { name: 'Mai Trung Dũng', phone: '0962122232', email: 'dung.mai@gmail.com', city: 'Bắc Ninh' },
    { name: 'Trịnh Ánh Tuyết', phone: '0913233343', email: 'anhtuyet.trinh@gmail.com', city: 'Bình Dương' }
];

async function main() {
    console.log('====================================================');
    console.log(' BẮT ĐẦU TẠO SEED GIẢ LẬP HỆ THỐNG TRONG 6 THÁNG');
    console.log(` Thời gian mô phỏng: ${SIMULATION_DAYS} ngày trước -> Hiện tại`);
    console.log('====================================================\n');

    await RUN('PRAGMA foreign_keys = OFF');
    await RUN('BEGIN TRANSACTION');

    await RUN(`
        CREATE TABLE IF NOT EXISTS transfer_items (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            transfer_id INTEGER NOT NULL,
            product_id TEXT NOT NULL,
            quantity INTEGER NOT NULL,
            FOREIGN KEY (transfer_id) REFERENCES transfers(id) ON DELETE CASCADE,
            FOREIGN KEY (product_id) REFERENCES products(custom_id)
        )
    `);

    const tables = [
        'audit_items', 'audits', 'sales_order_items', 'sales_orders',
        'transfer_items', 'transfers', 'inventory_transactions',
        'inventory', 'products', 'suppliers', 'warehouses', 'users'
    ];

    for (const t of tables) {
        await RUN(`DELETE FROM ${t}`);
        await RUN(`DELETE FROM sqlite_sequence WHERE name = ?`, [t]);
    }
    console.log('✓ Đã dọn dẹp toàn bộ bảng dữ liệu cũ.');

    const users = [];
    const adminPasswordHash = await bcrypt.hash('Duchien@12', 10);
    const defaultAdminHash = await bcrypt.hash('Admin@123', 10);
    const staffPasswordHash = await bcrypt.hash('Staff@123', 10);

    const admin1 = await RUN(
        `INSERT INTO users (username, email, password, role, status, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
        ['hiennd325', 'hiennd325@qlkho.vn', adminPasswordHash, 'admin', 'active', formatDateTime(SIMULATION_DAYS)]
    );
    users.push({ id: admin1.lastID, username: 'hiennd325', role: 'admin' });

    const admin2 = await RUN(
        `INSERT INTO users (username, email, password, role, status, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
        ['admin', 'admin@qlkho.vn', defaultAdminHash, 'admin', 'active', formatDateTime(SIMULATION_DAYS)]
    );
    users.push({ id: admin2.lastID, username: 'admin', role: 'admin' });

    const staffList = [
        { u: 'lan.nt', name: 'Nguyễn Thị Lan', mail: 'lan.nt@qlkho.vn' },
        { u: 'tuan.vv', name: 'Vũ Văn Tuấn', mail: 'tuan.vv@qlkho.vn' },
        { u: 'mai.ht', name: 'Hoàng Thị Mai', mail: 'mai.ht@qlkho.vn' },
        { u: 'hung.pq', name: 'Phan Quốc Hùng', mail: 'hung.pq@qlkho.vn' },
        { u: 'nhung.tr', name: 'Trần Thị Nhung', mail: 'nhung.tr@qlkho.vn' },
        { u: 'duc.pt', name: 'Phạm Thành Đức', mail: 'duc.pt@qlkho.vn' },
        { u: 'lien.hm', name: 'Hồ Mỹ Liên', mail: 'lien.hm@qlkho.vn' },
        { u: 'khoa.nt', name: 'Nguyễn Trọng Khoa', mail: 'khoa.nt@qlkho.vn' }
    ];

    for (let i = 0; i < staffList.length; i++) {
        const s = staffList[i];
        const status = (i === staffList.length - 1) ? 'inactive' : 'active';
        const res = await RUN(
            `INSERT INTO users (username, email, password, role, status, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
            [s.u, s.mail, staffPasswordHash, 'staff', status, formatDateTime(randInt(150, 180))]
        );
        users.push({ id: res.lastID, username: s.u, role: 'staff' });
    }
    const staffUsers = users.filter(u => u.role === 'staff');
    console.log(`✓ Đã tạo ${users.length} tài khoản người dùng (2 admin, ${staffUsers.length} staff).`);

    const warehouses = [];
    for (const w of WAREHOUSES_DATA) {
        await RUN(
            `INSERT INTO warehouses (custom_id, name, location, capacity, current_usage, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
            [w.custom_id, w.name, w.location, w.capacity, 0, formatDateTime(SIMULATION_DAYS)]
        );
        warehouses.push({ id: w.custom_id, name: w.name, capacity: w.capacity });
    }
    console.log(`✓ Đã tạo ${warehouses.length} kho bãi: ${warehouses.map(w => w.id).join(', ')}.`);

    const suppliers = [];
    for (const sup of SUPPLIERS_DATA) {
        const r = await RUN(
            `INSERT INTO suppliers (code, name, contact_person, phone, email, address, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [sup.code, sup.name, sup.contact, sup.phone, sup.email, sup.address, formatDateTime(randInt(160, 180))]
        );
        suppliers.push({ id: r.lastID, code: sup.code, name: sup.name });
    }
    console.log(`✓ Đã tạo ${suppliers.length} nhà cung cấp.`);

    const products = [];
    let pSeq = 0;
    for (const cat of CATEGORIES) {
        const templates = PRODUCT_TEMPLATES[cat] || [];
        for (const t of templates) {
            pSeq++;
            const brandCode = t.brand.slice(0, 3).toUpperCase();
            const customId = `${brandCode}-${String(pSeq).padStart(4, '0')}`;
            const desc = `${cat} ${t.brand} chính hãng. Model: ${t.model}. Phân phối chính hãng bảo hành 12 tháng tại Việt Nam.`;
            await RUN(
                `INSERT INTO products (custom_id, name, description, price, category, brand, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
                [customId, t.model, desc, t.price, cat, t.brand, formatDateTime(randInt(150, 180))]
            );
            products.push({
                custom_id: customId,
                name: t.model,
                price: t.price,
                category: cat,
                brand: t.brand
            });
        }
    }
    console.log(`✓ Đã tạo ${products.length} sản phẩm trên ${CATEGORIES.length} danh mục.`);

    const stock = {};
    for (const w of warehouses) {
        stock[w.id] = {};
        for (const p of products) {
            stock[w.id][p.custom_id] = 0;
        }
    }

    let totalImports = 0;
    let totalExports = 0;
    let totalTransfers = 0;
    let totalSalesOrders = 0;
    let totalAudits = 0;

    for (const w of warehouses) {
        for (const p of products) {
            const initialQty = randInt(25, 80);
            const sup = pick(suppliers);
            const ref = `NHAP-INIT-${ts()}`;
            const dt = formatDateTime(randInt(170, 180), 8, 11);
            await RUN(
                `INSERT INTO inventory_transactions (product_id, warehouse_id, quantity, type, supplier_id, customer_name, reference_id, notes, transaction_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [p.custom_id, w.id, initialQty, 'nhap', sup.id, null, ref, 'Nhập hàng lô khởi tạo kho ban đầu', dt]
            );
            stock[w.id][p.custom_id] += initialQty;
            totalImports++;
        }
    }

    for (let day = SIMULATION_DAYS - 1; day >= 0; day--) {
        if (day % 3 === 0 || chance(0.35)) {
            const batchCount = randInt(2, 6);
            for (let b = 0; b < batchCount; b++) {
                const w = pick(warehouses);
                const p = pick(products);
                const sup = pick(suppliers);
                const qty = randInt(15, 60);
                const ref = `NHAP-${ts()}`;
                const dt = formatDateTime(day, 8, 14);

                await RUN(
                    `INSERT INTO inventory_transactions (product_id, warehouse_id, quantity, type, supplier_id, customer_name, reference_id, notes, transaction_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                    [p.custom_id, w.id, qty, 'nhap', sup.id, null, ref, `Nhập hàng định kỳ từ ${sup.name}`, dt]
                );
                stock[w.id][p.custom_id] += qty;
                totalImports++;
            }
        }

        const dailyExportCount = randInt(5, 12);
        for (let e = 0; e < dailyExportCount; e++) {
            const w = pick(warehouses);
            const p = pick(products);
            const currentStock = stock[w.id][p.custom_id] || 0;

            if (currentStock <= 2) {
                continue;
            }

            const exportQty = Math.min(currentStock - 1, randInt(1, 5));
            const cust = pick(CUSTOMERS_DATA);
            const ref = `XUAT-${ts()}`;
            const dt = formatDateTime(day, 9, 20);

            await RUN(
                `INSERT INTO inventory_transactions (product_id, warehouse_id, quantity, type, supplier_id, customer_name, reference_id, notes, transaction_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [p.custom_id, w.id, exportQty, 'xuat', null, cust.name, ref, `Xuất bán lẻ cho khách hàng ${cust.name}`, dt]
            );
            stock[w.id][p.custom_id] -= exportQty;
            totalExports++;
        }

        const ordersToday = randInt(2, 6);
        for (let o = 0; o < ordersToday; o++) {
            const cust = pick(CUSTOMERS_DATA);
            const user = pick(staffUsers);
            const itemCount = randInt(1, 4);
            const orderItems = [];
            let orderTotal = 0;

            for (let itemIdx = 0; itemIdx < itemCount; itemIdx++) {
                const prod = pick(products);
                const itemQty = randInt(1, 3);
                const unitPrice = prod.price;
                orderItems.push({ product_id: prod.custom_id, quantity: itemQty, price: unitPrice });
                orderTotal += unitPrice * itemQty;
            }

            let status = 'completed';
            if (day <= 3) {
                status = pick(['completed', 'completed', 'pending', 'pending', 'cancelled']);
            } else {
                status = chance(0.9) ? 'completed' : (chance(0.5) ? 'cancelled' : 'pending');
            }

            const orderDate = formatDateTime(day, 8, 21);
            const soRes = await RUN(
                `INSERT INTO sales_orders (customer_name, phone, email, address, total_amount, status, created_at, user_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                [cust.name, cust.phone, cust.email, `Số ${randInt(1, 300)} Đường ${pick(['Lê Lợi', 'Nguyễn Huệ', 'Trần Hưng Đạo', 'Phan Chu Trinh', 'Cầu Giấy'])}, ${cust.city}`,
                orderTotal, status, orderDate, user.id]
            );
            const salesOrderId = soRes.lastID;

            for (const item of orderItems) {
                await RUN(
                    `INSERT INTO sales_order_items (sales_order_id, product_id, quantity, price) VALUES (?, ?, ?, ?)`,
                    [salesOrderId, item.product_id, item.quantity, item.price]
                );
            }
            totalSalesOrders++;
        }

        if (day % 4 === 0 || chance(0.25)) {
            const [fromW, toW] = shuffle(warehouses).slice(0, 2);
            const user = pick(staffUsers);
            const transferCode = `DC${Date.now()}${randInt(100, 999)}`;
            const transferDate = formatDateTime(day, 9, 17);

            const numItems = randInt(1, 3);
            const itemsToTransfer = [];

            for (let ti = 0; ti < numItems; ti++) {
                const p = pick(products);
                const curStock = stock[fromW.id][p.custom_id] || 0;
                if (curStock > 5) {
                    const transQty = Math.min(curStock - 2, randInt(2, 10));
                    itemsToTransfer.push({ product_id: p.custom_id, quantity: transQty });
                }
            }

            if (itemsToTransfer.length > 0) {
                let status = 'completed';
                if (day === 0) {
                    status = pick(['pending', 'in_progress', 'pending']);
                } else if (day <= 2) {
                    status = pick(['completed', 'in_progress', 'pending', 'cancelled']);
                } else {
                    status = chance(0.85) ? 'completed' : (chance(0.5) ? 'cancelled' : 'in_progress');
                }

                const primaryItem = itemsToTransfer[0];
                const trRes = await RUN(
                    `INSERT INTO transfers (code, from_warehouse_id, to_warehouse_id, product_id, quantity, status, user_id, notes, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                    [transferCode, fromW.id, toW.id, primaryItem.product_id, primaryItem.quantity, status, user.id, `Điều chuyển nội bộ từ ${fromW.name} sang ${toW.name}`, transferDate, transferDate]
                );
                const transferId = trRes.lastID;

                for (const item of itemsToTransfer) {
                    await RUN(
                        `INSERT INTO transfer_items (transfer_id, product_id, quantity) VALUES (?, ?, ?)`,
                        [transferId, item.product_id, item.quantity]
                    );

                    if (status === 'completed') {
                        stock[fromW.id][item.product_id] -= item.quantity;
                        stock[toW.id][item.product_id] += item.quantity;
                    }
                }
                totalTransfers++;
            }
        }

        if (day % 14 === 0) {
            for (const w of warehouses) {
                const user = pick(staffUsers);
                const auditCode = `AUDIT${Date.now()}${randInt(100, 999)}`;
                const auditDate = formatDateTime(day, 14, 17);
                const auditItemsCount = randInt(4, 8);
                const auditedProds = shuffle(products).slice(0, auditItemsCount);

                const auditItemsData = [];
                let totalDiscrepancy = 0;

                for (const p of auditedProds) {
                    const sysQty = stock[w.id][p.custom_id] || 0;
                    const diff = chance(0.3) ? randInt(-2, 2) : 0;
                    const actualQty = Math.max(0, sysQty + diff);
                    const discrepancy = actualQty - sysQty;
                    totalDiscrepancy += Math.abs(discrepancy);
                    auditItemsData.push({
                        product_id: p.custom_id,
                        system_quantity: sysQty,
                        actual_quantity: actualQty,
                        discrepancy: discrepancy,
                        notes: discrepancy === 0 ? 'Khớp tồn kho' : (discrepancy > 0 ? 'Dư thực tế' : 'Hao hụt/Thất thoát nhẹ')
                    });
                }

                let status = 'completed';
                if (day <= 3) {
                    status = pick(['completed', 'pending', 'completed']);
                }

                const audRes = await RUN(
                    `INSERT INTO audits (code, date, warehouse_id, created_by_user_id, discrepancy, status, notes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                    [auditCode, auditDate, w.id, user.id, totalDiscrepancy, status, `Kiểm kê định kỳ tháng tại ${w.name}`, auditDate]
                );
                const auditId = audRes.lastID;

                for (const ai of auditItemsData) {
                    await RUN(
                        `INSERT INTO audit_items (audit_id, product_id, system_quantity, actual_quantity, discrepancy, notes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
                        [auditId, ai.product_id, ai.system_quantity, ai.actual_quantity, ai.discrepancy, ai.notes, auditDate]
                    );
                }
                totalAudits++;
            }
        }
    }

    console.log(`✓ Hoàn tất mô phỏng hoạt động 6 tháng:`);
    console.log(`  - Giao dịch nhập (inbound): ${totalImports}`);
    console.log(`  - Giao dịch xuất (outbound): ${totalExports}`);
    console.log(`  - Đơn hàng bán (sales orders): ${totalSalesOrders}`);
    console.log(`  - Phiếu chuyển kho (transfers): ${totalTransfers}`);
    console.log(`  - Đợt kiểm kê (audits): ${totalAudits}`);

    let lowStockCount = 0;
    let outOfStockCount = 0;
    let totalInvRecords = 0;

    const targetOutOfStockProds = products.slice(0, 2).map(p => p.custom_id);
    const targetLowStockProds = products.slice(2, 7).map(p => p.custom_id);

    for (const w of warehouses) {
        for (const p of products) {
            let qty = stock[w.id][p.custom_id] || 0;

            if (targetOutOfStockProds.includes(p.custom_id)) {
                qty = 0;
            } else if (targetLowStockProds.includes(p.custom_id)) {
                qty = randInt(2, 8);
            } else if (qty < 0) {
                qty = 0;
            }

            stock[w.id][p.custom_id] = qty;

            if (qty > 0) {
                await RUN(
                    `INSERT INTO inventory (product_id, warehouse_id, quantity) VALUES (?, ?, ?)`,
                    [p.custom_id, w.id, qty]
                );
                totalInvRecords++;
            }

            if (qty === 0) outOfStockCount++;
            else if (qty <= 10) lowStockCount++;
        }

        const usageRes = await GET(
            `SELECT COALESCE(SUM(quantity), 0) as total FROM inventory WHERE warehouse_id = ?`,
            [w.id]
        );
        const usage = usageRes ? usageRes.total : 0;
        await RUN(`UPDATE warehouses SET current_usage = ? WHERE custom_id = ?`, [usage, w.id]);
        console.log(`  * ${w.name} (${w.id}): Sử dụng ${usage} / ${w.capacity} sức chứa.`);
    }

    console.log(`✓ Đã tạo ${totalInvRecords} bản ghi tồn kho (inventory).`);
    console.log(`  (Cảnh báo: ${lowStockCount} vị trí tồn thấp <=10, ${outOfStockCount} vị trí hết hàng =0)`);

    const span = await GET(`SELECT MIN(transaction_date) minD, MAX(transaction_date) maxD FROM inventory_transactions`);
    const completedSales = await GET(`SELECT COALESCE(SUM(total_amount), 0) total FROM sales_orders WHERE status = 'completed'`);
    const totalInventoryValue = await GET(`
        SELECT COALESCE(SUM(p.price * i.quantity), 0) total
        FROM inventory i
        JOIN products p ON i.product_id = p.custom_id
    `);

    console.log('\n====================================================');
    console.log(' TỔNG KẾT DỮ LIỆU CƠ SỞ DỮ LIỆU SAU KHI SEED');
    console.log('====================================================');
    console.log(`- Khoảng thời gian: ${span.minD} đến ${span.maxD}`);
    console.log(`- Tổng doanh thu bán hàng hoàn thành: ${Number(completedSales.total).toLocaleString('vi-VN')} VNĐ`);
    console.log(`- Tổng giá trị hàng trong kho hiện tại: ${Number(totalInventoryValue.total).toLocaleString('vi-VN')} VNĐ`);

    console.log('\nSố lượng bản ghi từng bảng:');
    for (const t of tables) {
        const c = await GET(`SELECT COUNT(*) as count FROM ${t}`);
        console.log(`  - ${t.padEnd(25)}: ${c.count} bản ghi`);
    }

    await RUN('COMMIT');
    await RUN('PRAGMA foreign_keys = ON');
    db.close();

    console.log('\n====================================================');
    console.log(' SEED DỮ LIỆU 6 THÁNG THÀNH CÔNG RỰC RỠ!');
    console.log('====================================================\n');
}

function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(srand() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}

main().catch((err) => {
    console.error('LỖI KHI CHẠY SEED:', err);
    db.close();
    process.exit(1);
});
