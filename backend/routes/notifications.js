const express = require('express');
const router = express.Router();
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const db = new sqlite3.Database(path.join(__dirname, '../database.db'), (err) => {
    if (err) {
        console.error('Could not connect to database:', err.message);
    }
});

/**
 * Route lấy danh sách tất cả thông báo
 * Phương thức: GET
 * Đường dẫn: /notifications
 * Hiện tại trả về cảnh báo tồn kho thấp dưới dạng thông báo
 */
router.get('/', async (req, res) => {
    try {
        const notifications = await new Promise((resolve, reject) => {
            db.all(`
                SELECT
                    'warning' as type,
                    'alert-triangle' as icon,
                    'Cảnh báo tồn kho thấp' as title,
                    p.name || ' chỉ còn ' || i.quantity || ' sản phẩm' as message,
                    i.id as id,
                    datetime('now') as created_at
                FROM inventory i
                JOIN products p ON i.product_id = p.custom_id
                WHERE i.quantity <= 10
                ORDER BY i.quantity ASC
                LIMIT 10
            `, (err, rows) => {
                if (err) reject(err);
                else {
                    const notificationsWithReadStatus = rows.map(row => ({
                        ...row,
                        is_read: false
                    }));
                    resolve(notificationsWithReadStatus);
                }
            });
        });

        res.json(notifications);
    } catch (err) {
        res.status(500).json({ error: 'Failed to get notifications' });
    }
});

/**
 * Route lấy số lượng thông báo chưa đọc
 * Phương thức: GET
 * Đường dẫn: /notifications/count
 * Trong triển khai thực tế sẽ đếm từ bảng notifications
 */
router.get('/count', async (req, res) => {
    try {
        const count = await new Promise((resolve, reject) => {
            db.get(`
                SELECT COUNT(*) as count
                FROM inventory i
                WHERE i.quantity <= 10
            `, (err, row) => {
                if (err) reject(err);
                else resolve(row.count);
            });
        });

        res.json({ count });
    } catch (err) {
        res.status(500).json({ error: 'Failed to get notification count' });
    }
});

/**
 * Route đánh dấu một thông báo đã đọc
 * Phương thức: PUT
 * Đường dẫn: /notifications/:id/read
 * Trong triển khai thực tế sẽ cập nhật trường is_read trong bảng notifications
 */
router.put('/:id/read', async (req, res) => {
    try {
        res.json({ message: 'Notification marked as read' });
    } catch (err) {
        res.status(500).json({ error: 'Failed to mark notification as read' });
    }
});

/**
 * Route đánh dấu tất cả thông báo đã đọc
 * Phương thức: PUT
 * Đường dẫn: /notifications/read-all
 * Trong triển khai thực tế sẽ cập nhật tất cả thông báo của user thành đã đọc
 */
router.put('/read-all', async (req, res) => {
    try {
        res.json({ message: 'All notifications marked as read' });
    } catch (err) {
        res.status(500).json({ error: 'Failed to mark all notifications as read' });
    }
});

module.exports = router;