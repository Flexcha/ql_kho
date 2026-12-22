const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const sqlite3 = require('sqlite3');
const express = require('express');
const { createOrderStore, OrderError } = require('../models/order');
const { createOrderRouter } = require('../routes/orders');

function openDatabase(filename) {
    const db = new sqlite3.Database(filename);
    return {
        exec: sql => new Promise((resolve, reject) => db.exec(sql, error => error ? reject(error) : resolve())),
        get: sql => new Promise((resolve, reject) => db.get(sql, (error, row) => error ? reject(error) : resolve(row))),
        close: () => new Promise((resolve, reject) => db.close(error => error ? reject(error) : resolve()))
    };
}

test('Quản lý đơn hàng với cơ sở dữ liệu cũ', async t => {
    const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'ql-kho-orders-'));
    const filename = path.join(directory, 'test.db');
    const fixture = openDatabase(filename);
    await fixture.exec(`
        CREATE TABLE users (id INTEGER PRIMARY KEY);
        CREATE TABLE products (custom_id TEXT PRIMARY KEY, name TEXT, price REAL);
        CREATE TABLE sales_orders (id INTEGER PRIMARY KEY AUTOINCREMENT, customer_name TEXT NOT NULL,
          phone TEXT NOT NULL, email TEXT NOT NULL, address TEXT NOT NULL, total_amount REAL NOT NULL,
          status TEXT NOT NULL DEFAULT 'pending', created_at DATETIME DEFAULT CURRENT_TIMESTAMP, user_id INTEGER NOT NULL);
        CREATE TABLE sales_order_items (id INTEGER PRIMARY KEY AUTOINCREMENT, sales_order_id INTEGER NOT NULL,
          product_id TEXT NOT NULL, quantity INTEGER NOT NULL, price REAL NOT NULL);
        INSERT INTO users VALUES (1);
        INSERT INTO products VALUES ('P1', 'Sản phẩm một', 120.25), ('P2', 'Sản phẩm hai', 50);
        INSERT INTO sales_orders (customer_name, phone, email, address, total_amount, status, user_id)
          VALUES ('Khách cũ', '0901234567', 'old@example.com', 'Hà Nội', 120.25, 'completed', 1);
        INSERT INTO sales_order_items (sales_order_id, product_id, quantity, price) VALUES (1, 'P1', 1, 120.25);
    `);
    const store = createOrderStore(filename);
    const app = express();
    app.use(express.json());
    app.use((req, res, next) => { req.user = { id: 1 }; next(); });
    app.use('/orders', createOrderRouter(store));
    const server = await new Promise(resolve => {
        const listener = app.listen(0, '127.0.0.1', () => resolve(listener));
    });
    t.after(async () => {
        await new Promise(resolve => server.close(resolve));
        await store.close();
        await fixture.close();
        await fs.rm(directory, { recursive: true, force: true });
    });
    const base = `http://127.0.0.1:${server.address().port}/orders`;
    async function request(url = '', method = 'GET', body) {
        const response = await fetch(base + url, {
            method,
            ...(body ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {})
        });
        return { status: response.status, data: await response.json() };
    }
    const contact = { customer_name: 'Khách mới', phone: '0901234567', email: 'new@example.com', address: 'Đà Nẵng' };
    let id;

    await t.test('Đọc và bổ sung tên cho dòng hàng cũ', async () => {
        const response = await request('/1');
        assert.equal(response.status, 200);
        assert.equal(response.data.items[0].product_name, 'Sản phẩm một');
    });
    await t.test('Tạo đơn nhiều sản phẩm và tính tiền theo giá lưu trong kho', async () => {
        const response = await request('', 'POST', { ...contact, total_amount: 1, items: [
            { product_id: 'P1', quantity: 2 }, { product_id: 'P2', quantity: 3 }
        ] });
        assert.equal(response.status, 201);
        assert.equal(response.data.total_amount, 390.5);
        id = response.data.id;
        const detail = await request('/' + id);
        assert.equal(detail.data.items.length, 2);
        assert.equal(detail.data.status, 'pending');
        await fixture.exec("UPDATE products SET price = 999, name = 'Tên mới' WHERE custom_id = 'P1'");
        const historical = await request('/' + id);
        assert.equal(historical.data.items[0].price, 120.25);
        assert.equal(historical.data.items[0].product_name, 'Sản phẩm một');
    });
    await t.test('Từ chối dòng hàng sai và không tạo đơn dở dang', async () => {
        const before = await fixture.get('SELECT COUNT(*) AS count FROM sales_orders');
        for (const items of [
            [], [{ product_id: 'P1', quantity: 0 }],
            [{ product_id: 'P1', quantity: 1 }, { product_id: 'missing', quantity: 1 }],
            [{ product_id: 'P1', quantity: 1 }, { product_id: 'P1', quantity: 2 }]
        ]) {
            assert.equal((await request('', 'POST', { ...contact, items })).status, 400);
        }
        const after = await fixture.get('SELECT COUNT(*) AS count FROM sales_orders');
        assert.equal(after.count, before.count);
    });
    await t.test('Hoàn tác khi lưu dòng hàng thất bại', async () => {
        const before = await fixture.get('SELECT COUNT(*) AS count FROM sales_orders');
        await fixture.exec("CREATE TRIGGER fail_item BEFORE INSERT ON sales_order_items WHEN NEW.product_id = 'P2' BEGIN SELECT RAISE(ABORT, 'test failure'); END");
        await assert.rejects(store.create({ ...contact, items: [
            { product_id: 'P1', quantity: 1 }, { product_id: 'P2', quantity: 1 }
        ] }, 1));
        await fixture.exec('DROP TRIGGER fail_item');
        const after = await fixture.get('SELECT COUNT(*) AS count FROM sales_orders');
        assert.equal(after.count, before.count);
    });
    await t.test('Tìm kiếm, phân trang và sửa thông tin giao hàng', async () => {
        const list = await request('?status=pending&search=Kh%C3%A1ch&limit=1');
        assert.equal(list.data.totalCount, 1);
        assert.equal(list.data.orders[0].total_quantity, 5);
        assert.equal((await request('/' + id, 'PUT', { ...contact, address: 'Huế' })).status, 200);
        assert.equal((await request('/' + id)).data.address, 'Huế');
        assert.equal((await request('?page=0')).status, 400);
    });
    await t.test('Chuyển trạng thái và hủy đơn', async () => {
        assert.equal((await request('/' + id + '/status', 'PUT', { status: 'paid' })).status, 200);
        assert.equal((await request('/' + id + '/status', 'PUT', { status: 'cancelled' })).status, 200);
        assert.equal((await request('/' + id + '/status', 'PUT', { status: 'pending' })).status, 409);
        assert.equal((await request('/' + id, 'PUT', contact)).status, 409);
        assert.equal((await request('/999999')).status, 404);
        assert.equal((await request('/1/status', 'PUT', { status: 'cancelled' })).status, 409);
    });
});
