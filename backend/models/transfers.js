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

// Hàm tạo phiếu chuyển kho mới
// Tham số: transferData - Đối tượng chứa from_warehouse_id, to_warehouse_id, items (mảng sản phẩm), user_id, notes
// Trả về: Đối tượng chứa ID và mã code của phiếu chuyển kho
const createTransfer = async (transferData) => {
    try {
        const { from_warehouse_id, to_warehouse_id, items, user_id, notes } = transferData;

        if (!items || !Array.isArray(items) || items.length === 0) {
            throw new Error('Danh sách sản phẩm điều chuyển không được để trống');
        }

        for (const item of items) {
            if (!item.product_id) {
                throw new Error('Vui lòng chọn sản phẩm hợp lệ');
            }
            if (!item.quantity || parseInt(item.quantity) <= 0) {
                throw new Error('Số lượng phải lớn hơn 0');
            }
        }

        const fromWarehouse = await warehouseModel.getWarehouseById(from_warehouse_id);
        if (!fromWarehouse) {
            throw new Error('Kho xuất không tồn tại');
        }

        const toWarehouse = await warehouseModel.getWarehouseById(to_warehouse_id);
        if (!toWarehouse) {
            throw new Error('Kho nhập không tồn tại');
        }

        // Kiểm tra tồn kho tại kho xuất
        for (const item of items) {
            const stockRow = await new Promise((resolve, reject) => {
                db.get('SELECT quantity FROM inventory WHERE product_id = ? AND warehouse_id = ?',
                    [item.product_id, from_warehouse_id], (err, row) => {
                        if (err) reject(err);
                        else resolve(row);
                    });
            });
            const currentStock = stockRow ? stockRow.quantity : 0;
            if (currentStock < parseInt(item.quantity)) {
                throw new Error(`Sản phẩm ${item.product_id} không đủ tồn kho tại kho xuất (Tồn: ${currentStock}, Yêu cầu: ${item.quantity})`);
            }
        }

        const code = `DC${Date.now()}`;
        const primaryProductId = items[0]?.product_id || null;
        const totalQuantity = items.reduce((sum, item) => sum + (parseInt(item.quantity) || 0), 0);

        return await new Promise((resolve, reject) => {
            db.serialize(() => {
                db.run('BEGIN TRANSACTION');

                db.run(`INSERT INTO transfers (code, from_warehouse_id, to_warehouse_id, product_id, quantity, status, user_id, notes)
                        VALUES (?, ?, ?, ?, ?, 'pending', ?, ?)`,
                    [code, from_warehouse_id, to_warehouse_id, primaryProductId, totalQuantity, user_id, notes || null],
                    function (err) {
                        if (err) {
                            db.run('ROLLBACK');
                            return reject(err);
                        }

                        const transferId = this.lastID;
                        const itemStmt = db.prepare(`INSERT INTO transfer_items (transfer_id, product_id, quantity) VALUES (?, ?, ?)`);

                        let hasError = false;
                        for (const item of items) {
                            itemStmt.run(transferId, item.product_id, parseInt(item.quantity), (stmtErr) => {
                                if (stmtErr && !hasError) {
                                    hasError = true;
                                    db.run('ROLLBACK');
                                    return reject(stmtErr);
                                }
                            });
                        }

                        itemStmt.finalize((finErr) => {
                            if (hasError) return;
                            if (finErr) {
                                db.run('ROLLBACK');
                                return reject(finErr);
                            }
                            db.run('COMMIT', (commitErr) => {
                                if (commitErr) {
                                    db.run('ROLLBACK');
                                    reject(commitErr);
                                } else {
                                    resolve({ id: transferId, code });
                                }
                            });
                        });
                    }
                );
            });
        });
    } catch (err) {
        throw err;
    }
};

// Hàm lấy danh sách phiếu chuyển kho với giới hạn
// Tham số: limit - Số lượng phiếu cần lấy (mặc định 10)
// Trả về: Mảng phiếu chuyển kho với thông tin chi tiết
const getTransfers = async (limit = 10) => {
    try {
        const query = `SELECT t.id, t.code, t.status, t.created_at, t.updated_at,
                              fw.name as from_warehouse_name, tw.name as to_warehouse_name,
                              u.username as user_name,
                              (SELECT COALESCE(SUM(quantity), 0) FROM transfer_items WHERE transfer_id = t.id) as item_count,
                              (SELECT GROUP_CONCAT(p.name, ', ') 
                               FROM transfer_items ti 
                               JOIN products p ON ti.product_id = p.custom_id 
                               WHERE ti.transfer_id = t.id) as product_names
                       FROM transfers t
                       JOIN warehouses fw ON t.from_warehouse_id = fw.custom_id
                       JOIN warehouses tw ON t.to_warehouse_id = tw.custom_id
                       JOIN users u ON t.user_id = u.id
                       ORDER BY t.created_at DESC
                       LIMIT ?`;

        return await new Promise((resolve, reject) => {
            db.all(query, [limit], (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            });
        });
    } catch (err) {
        throw err;
    }
};

// Hàm lấy thông tin chi tiết phiếu chuyển kho theo ID
// Tham số: id - ID phiếu chuyển kho
// Trả về: Đối tượng phiếu chuyển kho với danh sách items hoặc null
const getTransferById = async (id) => {
    try {
        const transferQuery = `SELECT t.*, fw.name as from_warehouse_name, tw.name as to_warehouse_name,
                                      u.username as user_name
                               FROM transfers t
                               JOIN warehouses fw ON t.from_warehouse_id = fw.custom_id
                               JOIN warehouses tw ON t.to_warehouse_id = tw.custom_id
                               JOIN users u ON t.user_id = u.id
                               WHERE t.id = ?`;

        const itemsQuery = `SELECT ti.*, p.name as product_name
                            FROM transfer_items ti
                            JOIN products p ON ti.product_id = p.custom_id
                            WHERE ti.transfer_id = ?`;

        const transfer = await new Promise((resolve, reject) => {
            db.get(transferQuery, [id], (err, row) => {
                if (err) reject(err);
                else resolve(row);
            });
        });

        if (!transfer) return null;

        const items = await new Promise((resolve, reject) => {
            db.all(itemsQuery, [id], (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            });
        });

        transfer.items = items;
        return transfer;
    } catch (err) {
        throw err;
    }
};

const updateTransferStatus = async (id, status) => {
    try {
        const transfer = await getTransferById(id);
        if (!transfer) throw new Error('Phiếu điều chuyển không tồn tại');

        if (transfer.status === status) {
            return { changes: 0, message: 'Trạng thái không thay đổi' };
        }

        if (transfer.status === 'completed') {
            throw new Error('Phiếu điều chuyển đã hoàn thành, không thể thay đổi trạng thái');
        }

        if (transfer.status === 'cancelled') {
            throw new Error('Phiếu điều chuyển đã bị hủy, không thể thay đổi trạng thái');
        }

        if (status === 'completed') {
            const toWarehouse = await new Promise((resolve, reject) => {
                db.get('SELECT capacity, current_usage FROM warehouses WHERE custom_id = ?', [transfer.to_warehouse_id], (err, row) => {
                    if (err) reject(err);
                    else resolve(row);
                });
            });

            if (!toWarehouse) throw new Error('Kho nhập không tồn tại');

            let totalTransferQuantity = 0;
            for (const item of transfer.items) {
                totalTransferQuantity += item.quantity;
            }

            if ((toWarehouse.current_usage || 0) + totalTransferQuantity > toWarehouse.capacity) {
                throw new Error(`Không thể hoàn tất điều chuyển: Vượt quá sức chứa của kho nhận (Hiện tại: ${toWarehouse.current_usage || 0}, Sức chứa: ${toWarehouse.capacity}, Cần thêm: ${totalTransferQuantity})`);
            }

            // Kiểm tra số lượng tồn kho trước khi thực hiện xuất
            for (const item of transfer.items) {
                const stockRow = await new Promise((resolve, reject) => {
                    db.get('SELECT quantity FROM inventory WHERE product_id = ? AND warehouse_id = ?',
                        [item.product_id, transfer.from_warehouse_id], (err, row) => {
                            if (err) reject(err);
                            else resolve(row);
                        });
                });
                const currentStock = stockRow ? stockRow.quantity : 0;
                if (currentStock < item.quantity) {
                    throw new Error(`Kho xuất không đủ số lượng cho sản phẩm ${item.product_name || item.product_id} (Tồn: ${currentStock}, Cần chuyển: ${item.quantity})`);
                }
            }

            for (const item of transfer.items) {
                await updateInventoryForTransfer(item.product_id, transfer.from_warehouse_id, -item.quantity);
                await updateInventoryForTransfer(item.product_id, transfer.to_warehouse_id, item.quantity);
            }

            await warehouseModel.updateCurrentUsage(transfer.from_warehouse_id);
            await warehouseModel.updateCurrentUsage(transfer.to_warehouse_id);
        }

        const result = await new Promise((resolve, reject) => {
            db.run('UPDATE transfers SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
                [status, id], function (err) {
                    if (err) {
                        reject(err);
                    } else {
                        resolve({ changes: this.changes });
                    }
                });
        });

        return result;
    } catch (err) {
        throw err;
    }
};

const updateInventoryForTransfer = async (productId, warehouseCustomId, quantityChange) => {
    try {
        const inventoryRecord = await new Promise((resolve, reject) => {
            db.get('SELECT * FROM inventory WHERE product_id = ? AND warehouse_id = ?',
                [productId, warehouseCustomId], (err, row) => {
                    if (err) reject(err);
                    else resolve(row);
                });
        });

        if (inventoryRecord) {
            const newQuantity = inventoryRecord.quantity + quantityChange;
            if (newQuantity < 0) {
                throw new Error('Số lượng tồn kho không đủ');
            }

            await new Promise((resolve, reject) => {
                db.run('UPDATE inventory SET quantity = ? WHERE product_id = ? AND warehouse_id = ?',
                    [newQuantity, productId, warehouseCustomId], (err) => {
                        if (err) reject(err);
                        else resolve();
                    });
            });
        } else {
            if (quantityChange < 0) {
                throw new Error('Số lượng tồn kho không đủ');
            }

            await new Promise((resolve, reject) => {
                db.run('INSERT INTO inventory (product_id, warehouse_id, quantity) VALUES (?, ?, ?)',
                    [productId, warehouseCustomId, quantityChange], (err) => {
                        if (err) reject(err);
                        else resolve();
                    });
            });
        }

        await new Promise((resolve, reject) => {
            db.run('INSERT INTO inventory_transactions (product_id, warehouse_id, quantity, type) VALUES (?, ?, ?, ?)',
                [productId, warehouseCustomId, Math.abs(quantityChange), quantityChange > 0 ? 'nhap' : 'xuat'],
                (err) => {
                    if (err) reject(err);
                    else resolve();
                });
        });
    } catch (err) {
        throw err;
    }
};

const deleteTransfer = async (id) => {
    try {
        await new Promise((resolve, reject) => {
            db.run('DELETE FROM transfer_items WHERE transfer_id = ?', [id], (err) => {
                if (err) reject(err);
                else resolve();
            });
        });

        const result = await new Promise((resolve, reject) => {
            db.run('DELETE FROM transfers WHERE id = ?', [id], function (err) {
                if (err) {
                    reject(err);
                } else {
                    resolve({ changes: this.changes });
                }
            });
        });
        return result;
    } catch (err) {
        throw err;
    }
};

module.exports = {
    createTransfer,
    getTransfers,
    getTransferById,
    updateTransferStatus,
    deleteTransfer
};