const sqlite3 = require('sqlite3');
const path = require('path');

const transitions = {
    pending: ['paid', 'shipped', 'completed', 'cancelled'],
    paid: ['shipped', 'completed', 'cancelled'],
    shipped: ['completed', 'cancelled'],
    completed: [],
    cancelled: []
};

class OrderError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}

function readContact(input = {}) {
    if (!input || typeof input !== 'object') throw new OrderError(400, 'Thông tin khách hàng không hợp lệ.');
    const fields = {
        customer_name: 120,
        phone: 25,
        email: 254,
        address: 500
    };
    const contact = {};
    for (const [field, max] of Object.entries(fields)) {
        if (typeof input[field] !== 'string' || !input[field].trim() || input[field].trim().length > max) {
            throw new OrderError(400, 'Vui lòng nhập đầy đủ và kiểm tra thông tin khách hàng.');
        }
        contact[field] = input[field].trim();
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email)) {
        throw new OrderError(400, 'Email không hợp lệ.');
    }
    if (!/^[+()\d\s.-]+$/.test(contact.phone) || contact.phone.replace(/\D/g, '').length < 7) {
        throw new OrderError(400, 'Số điện thoại không hợp lệ.');
    }
    return contact;
}

function createOrderStore(filename = path.join(__dirname, '../database.db')) {
    let connection;
    let initialized;
    let queue = Promise.resolve();

    const run = (sql, params = []) => new Promise((resolve, reject) => {
        connection.run(sql, params, function (error) {
            if (error) reject(error);
            else resolve({ lastID: this.lastID, changes: this.changes });
        });
    });
    const get = (sql, params = []) => new Promise((resolve, reject) => {
        connection.get(sql, params, (error, row) => error ? reject(error) : resolve(row));
    });
    const all = (sql, params = []) => new Promise((resolve, reject) => {
        connection.all(sql, params, (error, rows) => error ? reject(error) : resolve(rows));
    });
    const exec = (sql) => new Promise((resolve, reject) => {
        connection.exec(sql, error => error ? reject(error) : resolve());
    });

    async function initialize() {
        connection = new sqlite3.Database(filename);
        connection.configure('busyTimeout', 5000);
        await exec(`
            CREATE TABLE IF NOT EXISTS sales_orders (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                customer_name TEXT NOT NULL,
                phone TEXT NOT NULL,
                email TEXT NOT NULL,
                address TEXT NOT NULL,
                total_amount REAL NOT NULL,
                status TEXT NOT NULL DEFAULT 'pending',
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                user_id INTEGER NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users(id)
            );
            CREATE TABLE IF NOT EXISTS sales_order_items (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                sales_order_id INTEGER NOT NULL,
                product_id TEXT NOT NULL,
                product_name TEXT,
                quantity INTEGER NOT NULL,
                price REAL NOT NULL,
                FOREIGN KEY (sales_order_id) REFERENCES sales_orders(id),
                FOREIGN KEY (product_id) REFERENCES products(custom_id)
            );
            CREATE INDEX IF NOT EXISTS idx_sales_order_items_order ON sales_order_items(sales_order_id);
            CREATE INDEX IF NOT EXISTS idx_sales_orders_status ON sales_orders(status);
        `);
        const columns = await all('PRAGMA table_info(sales_order_items)');
        if (!columns.some(column => column.name === 'product_name')) {
            await run('ALTER TABLE sales_order_items ADD COLUMN product_name TEXT');
        }
        await run(`UPDATE sales_order_items
            SET product_name = (SELECT name FROM products WHERE custom_id = sales_order_items.product_id)
            WHERE product_name IS NULL`);
    }

    // Keep operations on this connection outside each other's transactions.
    function enqueue(operation) {
        const result = queue.then(async () => {
            if (!initialized) initialized = initialize();
            await initialized;
            return operation();
        });
        queue = result.catch(() => {});
        return result;
    }

    async function transaction(operation) {
        await run('BEGIN IMMEDIATE');
        try {
            const result = await operation();
            await run('COMMIT');
            return result;
        } catch (error) {
            await run('ROLLBACK').catch(() => {});
            throw error;
        }
    }

    async function findOrder(id) {
        const order = await get('SELECT * FROM sales_orders WHERE id = ?', [id]);
        if (!order) throw new OrderError(404, 'Không tìm thấy đơn hàng.');
        return order;
    }

    return {
        list({ search = '', status = '', page = 1, limit = 10 } = {}) {
            return enqueue(async () => {
                if (status && !Object.hasOwn(transitions, status)) {
                    throw new OrderError(400, 'Trạng thái không hợp lệ.');
                }
                if (!Number.isSafeInteger(page) || page < 1 || !Number.isSafeInteger(limit) || limit < 1 || limit > 100) {
                    throw new OrderError(400, 'Thông tin phân trang không hợp lệ.');
                }
                const conditions = [];
                const params = [];
                if (search.trim()) {
                    conditions.push('(CAST(o.id AS TEXT) LIKE ? OR o.customer_name LIKE ? OR o.phone LIKE ?)');
                    const pattern = `%${search.trim()}%`;
                    params.push(pattern, pattern, pattern);
                }
                if (status) {
                    conditions.push('o.status = ?');
                    params.push(status);
                }
                const where = conditions.length ? ' WHERE ' + conditions.join(' AND ') : '';
                const count = await get('SELECT COUNT(*) AS count FROM sales_orders o' + where, params);
                const totalPages = Math.max(1, Math.ceil(count.count / limit));
                const currentPage = Math.min(page, totalPages);
                const orders = await all(`SELECT o.*,
                    (SELECT COALESCE(SUM(quantity), 0) FROM sales_order_items WHERE sales_order_id = o.id) AS total_quantity
                    FROM sales_orders o${where} ORDER BY o.id DESC LIMIT ? OFFSET ?`,
                [...params, limit, (currentPage - 1) * limit]);
                return { orders, totalCount: count.count, totalPages, currentPage };
            });
        },

        get(id) {
            return enqueue(async () => {
                const order = await findOrder(id);
                const items = await all(`SELECT i.id, i.product_id,
                    COALESCE(i.product_name, p.name, i.product_id) AS product_name, i.quantity, i.price
                    FROM sales_order_items i LEFT JOIN products p ON p.custom_id = i.product_id
                    WHERE i.sales_order_id = ? ORDER BY i.id`, [id]);
                return { ...order, items };
            });
        },

        create(input, userId) {
            return enqueue(async () => {
                const contact = readContact(input);
                if (!Array.isArray(input.items) || !input.items.length || input.items.length > 100) {
                    throw new OrderError(400, 'Đơn hàng cần từ 1 đến 100 sản phẩm.');
                }
                const seen = new Set();
                const requested = input.items.map(item => {
                    const productId = typeof item?.product_id === 'string' ? item.product_id.trim() : '';
                    const quantity = item?.quantity;
                    if (!productId || !Number.isSafeInteger(quantity) || quantity < 1 || quantity > 1000000 || seen.has(productId)) {
                        throw new OrderError(400, 'Sản phẩm hoặc số lượng không hợp lệ. Mỗi sản phẩm chỉ xuất hiện một lần.');
                    }
                    seen.add(productId);
                    return { productId, quantity };
                });
                return transaction(async () => {
                    const lines = [];
                    let totalMinor = 0;
                    for (const item of requested) {
                        const product = await get('SELECT custom_id, name, price FROM products WHERE custom_id = ?', [item.productId]);
                        if (!product || !Number.isFinite(product.price) || product.price < 0) {
                            throw new OrderError(400, 'Sản phẩm không tồn tại hoặc giá không hợp lệ.');
                        }
                        const priceMinor = Math.round(product.price * 100);
                        totalMinor += priceMinor * item.quantity;
                        if (!Number.isSafeInteger(priceMinor) || !Number.isSafeInteger(totalMinor)) {
                            throw new OrderError(400, 'Tổng tiền vượt giới hạn cho phép.');
                        }
                        lines.push({ ...item, name: product.name, price: priceMinor / 100 });
                    }
                    const total = totalMinor / 100;
                    const order = await run(`INSERT INTO sales_orders
                        (customer_name, phone, email, address, total_amount, status, user_id)
                        VALUES (?, ?, ?, ?, ?, 'pending', ?)`,
                    [contact.customer_name, contact.phone, contact.email, contact.address, total, userId]);
                    for (const line of lines) {
                        await run(`INSERT INTO sales_order_items
                            (sales_order_id, product_id, product_name, quantity, price) VALUES (?, ?, ?, ?, ?)`,
                        [order.lastID, line.productId, line.name, line.quantity, line.price]);
                    }
                    return { id: order.lastID, total_amount: total, status: 'pending' };
                });
            });
        },

        updateContact(id, input) {
            return enqueue(async () => {
                const contact = readContact(input);
                return transaction(async () => {
                    const order = await findOrder(id);
                    if (!['pending', 'paid'].includes(order.status)) {
                        throw new OrderError(409, 'Chỉ có thể sửa thông tin khi đơn chưa giao hoặc kết thúc.');
                    }
                    await run('UPDATE sales_orders SET customer_name = ?, phone = ?, email = ?, address = ? WHERE id = ?',
                        [contact.customer_name, contact.phone, contact.email, contact.address, id]);
                    return { success: true };
                });
            });
        },

        updateStatus(id, status) {
            return enqueue(async () => {
                if (typeof status !== 'string' || !Object.hasOwn(transitions, status)) {
                    throw new OrderError(400, 'Trạng thái không hợp lệ.');
                }
                return transaction(async () => {
                    const order = await findOrder(id);
                    if (order.status === status) return { success: true };
                    if (!transitions[order.status]?.includes(status)) {
                        throw new OrderError(409, 'Không thể chuyển sang trạng thái đã chọn.');
                    }
                    await run('UPDATE sales_orders SET status = ? WHERE id = ?', [status, id]);
                    return { success: true };
                });
            });
        },

        async close() {
            await queue;
            if (connection) {
                await new Promise((resolve, reject) => connection.close(error => error ? reject(error) : resolve()));
            }
        }
    };
}

module.exports = { createOrderStore, OrderError, transitions };
