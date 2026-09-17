const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const dotenv = require('dotenv');
const warehouseModel = require('./warehouse');
dotenv.config();

const db = new sqlite3.Database(path.join(__dirname, '../database.db'), (err) => {
    if (err) {
        console.error('Could not connect to database:', err.message);
    }
});

// Hàm lấy thông tin tồn kho của một sản phẩm trong một kho cụ thể
// Tham số: productId - ID sản phẩm, warehouseId - ID kho
// Trả về: Đối tượng tồn kho hoặc null nếu không tìm thấy
const getInventoryByProductId = async (productId, warehouseId) => {
    try {
        return await new Promise((resolve, reject) => {
            db.get('SELECT * FROM inventory WHERE product_id = ? AND warehouse_id = ?', [productId, warehouseId], (err, row) => {
                if (err) reject(err);
                else resolve(row);
            });
        });
    } catch (err) {
        throw err;
    }
};

// Hàm cập nhật số lượng tồn kho của sản phẩm
// Tham số: productId - ID sản phẩm, quantityChange - thay đổi số lượng (có thể âm), warehouseId - ID kho
// Trả về: Đối tượng chứa thông tin tồn kho sau khi cập nhật
const updateInventoryQuantity = async (productId, quantityChange, warehouseId) => {
    try {
        const current = await getInventoryByProductId(productId, warehouseId);
        if (!current) {
            await new Promise((resolve, reject) => {
                db.run('INSERT INTO inventory (product_id, warehouse_id, quantity) VALUES (?, ?, ?)', [productId, warehouseId, Math.max(0, quantityChange)], (err) => {
                    if (err) reject(err);
                    else resolve();
                });
            });
            await warehouseModel.updateCurrentUsage(warehouseId);
            return { product_id: productId, warehouse_id: warehouseId, quantity: Math.max(0, quantityChange) };
        }

        const newQuantity = current.quantity + quantityChange;
        const finalQuantity = Math.max(0, newQuantity);

        await new Promise((resolve, reject) => {
            db.run('UPDATE inventory SET quantity = ? WHERE product_id = ? AND warehouse_id = ?', [finalQuantity, productId, warehouseId], (err) => {
                if (err) reject(err);
                else resolve();
            });
        });
        await warehouseModel.updateCurrentUsage(warehouseId);
        return { product_id: productId, warehouse_id: warehouseId, quantity: finalQuantity };
    } catch (err) {
        throw err;
    }
};

// Hàm thêm sản phẩm vào tồn kho (tăng số lượng)
// Tham số: productId - ID sản phẩm, quantity - số lượng thêm vào, warehouseId - ID kho
// Trả về: Đối tượng chứa thông tin tồn kho sau khi thêm
const addInventoryItem = async (productId, quantity, warehouseId) => {
    try {
        const current = await getInventoryByProductId(productId, warehouseId);
        if (current) {
            return updateInventoryQuantity(productId, quantity, warehouseId);
        } else {
            await new Promise((resolve, reject) => {
                db.run('INSERT INTO inventory (product_id, warehouse_id, quantity) VALUES (?, ?, ?)', [productId, warehouseId, Math.max(0, quantity)], (err) => {
                    if (err) reject(err);
                    else resolve();
                });
            });
            await warehouseModel.updateCurrentUsage(warehouseId);
            return { product_id: productId, warehouse_id: warehouseId, quantity: Math.max(0, quantity) };
        }
    } catch (err) {
        throw err;
    }
};

// Hàm lấy tất cả thông tin tồn kho từ tất cả các kho
// Trả về: Mảng các đối tượng chứa ID tồn kho, ID sản phẩm, tên sản phẩm, mô tả, số lượng
const getAllInventory = async () => {
    try {
        return await new Promise((resolve, reject) => {
            db.all(`
                SELECT inventory.id, inventory.product_id, products.name, products.description, inventory.quantity
                FROM inventory
                JOIN products ON inventory.product_id = products.custom_id
            `, (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            });
        });
    } catch (err) {
        throw err;
    }
};

module.exports = {
    getInventoryByProductId,
    updateInventoryQuantity,
    addInventoryItem,
    getAllInventory
};