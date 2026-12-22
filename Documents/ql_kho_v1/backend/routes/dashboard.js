const express = require('express');
const router = express.Router();
const db = require('../db');
const path = require('path');

/**
 * Route lấy dữ liệu biểu đồ cho dashboard (7 ngày gần nhất hoặc theo kỳ)
 */
router.get('/chart-data-v2', async (req, res) => {
    try {
        const { period = 'week' } = req.query;
        let dateFilter = "transaction_date >= date('now', '-7 days')";

        if (period === 'today') {
            dateFilter = "transaction_date >= date('now')";
        } else if (period === 'month') {
            dateFilter = "transaction_date >= date('now', '-30 days')";
        } else if (period === 'year') {
            dateFilter = "transaction_date >= date('now', '-365 days')";
        }

        const chartData = await new Promise((resolve, reject) => {
            db.all(`
                SELECT
                    date(transaction_date) as date,
                    SUM(CASE WHEN type = 'nhap' THEN quantity ELSE 0 END) as nhap,
                    SUM(CASE WHEN type = 'xuat' THEN quantity ELSE 0 END) as xuat
                FROM inventory_transactions
                WHERE ${dateFilter}
                GROUP BY date(transaction_date)
                ORDER BY date ASC
            `, (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            });
        });
        res.json(chartData);
    } catch (err) {
        res.status(500).json({ error: 'Failed to get chart data' });
    }
});

/**
 * Hàm kiểm tra sức khỏe tổng thể của hệ thống
 * Thực hiện các kiểm tra về database, logs, tồn kho, và đơn hàng
 * Trả về object chứa trạng thái và chi tiết các vấn đề phát hiện
 */
async function checkSystemHealth() {
    const healthStatus = {
        status: 'healthy',
        message: 'Hệ thống hoạt động ổn định',
        details: []
    };

    try {
        await new Promise((resolve, reject) => {
            db.get('SELECT 1', (err, row) => {
                if (err) {
                    healthStatus.status = 'critical';
                    healthStatus.message = 'Lỗi kết nối cơ sở dữ liệu';
                    healthStatus.details.push('Database connection failed');
                    reject(err);
                } else {
                    healthStatus.details.push('Database connection: OK');
                    resolve();
                }
            });
        });

        const fs = require('fs').promises;
        const path = require('path');
        const logPath = path.join(__dirname, '../server.log');

        try {
            const logContent = await fs.readFile(logPath, 'utf8');
            const recentLogs = logContent.split('\n').slice(-50);
            const errorCount = recentLogs.filter(line =>
                line.toLowerCase().includes('error') ||
                line.toLowerCase().includes('critical') ||
                line.toLowerCase().includes('failed')
            ).length;

            if (errorCount > 5) {
                healthStatus.status = 'warning';
                healthStatus.message = 'Hệ thống có nhiều lỗi gần đây';
                healthStatus.details.push(`Found ${errorCount} error entries in recent logs`);
            } else {
                healthStatus.details.push('Log analysis: OK');
            }
        } catch (logErr) {
            healthStatus.details.push('Log file not accessible');
        }

        const lowStockProducts = await new Promise((resolve, reject) => {
            db.all(`
                SELECT p.name, COALESCE(SUM(i.quantity), 0) as total_quantity
                FROM products p
                LEFT JOIN inventory i ON p.custom_id = i.product_id
                GROUP BY p.custom_id, p.name
                HAVING total_quantity <= 10 AND total_quantity > 0
                ORDER BY total_quantity ASC
                LIMIT 5
            `, (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            });
        });

        if (lowStockProducts.length > 0) {
            if (healthStatus.status === 'healthy') {
                healthStatus.status = 'warning';
                healthStatus.message = 'Một số sản phẩm sắp hết hàng';
            }
            healthStatus.details.push(`${lowStockProducts.length} products with low stock`);
        }

        const outOfStockProducts = await new Promise((resolve, reject) => {
            db.get(`
                SELECT COUNT(*) as count
                FROM (
                    SELECT p.custom_id
                    FROM products p
                    LEFT JOIN inventory i ON p.custom_id = i.product_id
                    GROUP BY p.custom_id
                    HAVING COALESCE(SUM(i.quantity), 0) = 0
                )
            `, (err, row) => {
                if (err) reject(err);
                else resolve(row.count || 0);
            });
        });

        if (outOfStockProducts > 0) {
            if (healthStatus.status === 'healthy') {
                healthStatus.status = 'warning';
                healthStatus.message = 'Một số sản phẩm đã hết hàng';
            }
            healthStatus.details.push(`${outOfStockProducts} products out of stock`);
        }

        const serverStartTime = process.uptime();
        const uptimeHours = Math.floor(serverStartTime / 3600);
        healthStatus.details.push(`Server uptime: ${uptimeHours} hours`);

        const pendingTransfers = await new Promise((resolve, reject) => {
            db.get(`
                SELECT COUNT(*) as count
                FROM transfers
                WHERE status = 'pending' AND created_at < datetime('now', '-1 day')
            `, (err, row) => {
                if (err) reject(err);
                else resolve(row ? row.count : 0);
            });
        });

        if (pendingTransfers > 0) {
            if (healthStatus.status === 'healthy') {
                healthStatus.status = 'warning';
                healthStatus.message = 'Có phiếu điều chuyển đang chờ xử lý';
            }
            healthStatus.details.push(`${pendingTransfers} transfers pending for more than 1 day`);
        }

    } catch (error) {
        healthStatus.status = 'critical';
        healthStatus.message = 'Lỗi kiểm tra hệ thống';
        healthStatus.details.push(`Health check error: ${error.message}`);
    }

    return healthStatus;
}

/**
 * Route lấy dữ liệu cảnh báo cho dashboard
 * Phương thức: GET
 * Đường dẫn: /dashboard/alerts
 * Trả về: Số đơn hàng mới và trạng thái sức khỏe hệ thống
 */
router.get('/alerts', async (req, res) => {
    try {
        const newOrders = await new Promise((resolve, reject) => {
            db.all(`
                SELECT COUNT(*) as count
                FROM transfers
                WHERE status = 'pending' AND created_at >= datetime('now', '-24 hours')
            `, (err, rows) => {
                if (err) reject(err);
                else resolve(rows[0] ? rows[0].count : 0);
            });
        });

        const systemHealth = await checkSystemHealth();

        res.json({
            newOrders,
            systemStatus: systemHealth.message,
            systemHealth: systemHealth.status,
            systemDetails: systemHealth.details
        });
    } catch (err) {
        res.status(500).json({ error: 'Failed to get alerts' });
    }
});

/**
 * Route lấy dữ liệu thống kê cho dashboard
 * Phương thức: GET
 * Đường dẫn: /dashboard/stats
 * Trả về: Các chỉ số thống kê như tổng sản phẩm, nhập/xuất theo kỳ, giá trị tồn kho
 */
router.get('/stats', async (req, res) => {
    try {
        const { period = 'month' } = req.query;
        let dateFilter = "";

        switch (period) {
            case 'today':
                dateFilter = "date(transaction_date) = date('now')";
                break;
            case 'week':
                dateFilter = "transaction_date >= date('now', '-7 days')";
                break;
            case 'month':
            default:
                dateFilter = "strftime('%Y-%m', transaction_date) = strftime('%Y-%m', 'now')";
                break;
        }

        const totalProducts = await new Promise((resolve, reject) => {
            db.get('SELECT COUNT(*) as total FROM products', (err, row) => {
                if (err) reject(err);
                else resolve(row.total || 0);
            });
        });

        const monthlyImports = await new Promise((resolve, reject) => {
            db.get(`
                SELECT SUM(quantity) as total
                FROM inventory_transactions
                WHERE type = 'nhap' AND ${dateFilter}
            `, (err, row) => {
                if (err) reject(err);
                else resolve(row.total || 0);
            });
        });

        const monthlyExports = await new Promise((resolve, reject) => {
            db.get(`
                SELECT SUM(quantity) as total
                FROM inventory_transactions
                WHERE type = 'xuat' AND ${dateFilter}
            `, (err, row) => {
                if (err) reject(err);
                else resolve(row.total || 0);
            });
        });

        const totalValue = await new Promise((resolve, reject) => {
            db.get(`
                SELECT COALESCE(SUM(products.price * COALESCE(inventory.quantity, 0)), 0) as total
                FROM products
                LEFT JOIN inventory ON products.custom_id = inventory.product_id
                WHERE products.price IS NOT NULL AND products.price > 0
            `, (err, row) => {
                if (err) reject(err);
                else resolve(row.total || 0);
            });
        });

        res.json({
            totalProducts,
            monthlyImports,
            monthlyExports,
            totalValue
        });
    } catch (err) {
        res.status(500).json({ error: 'Failed to get stats' });
    }
});

/**
 * Route lấy danh sách hoạt động gần đây
 * Phương thức: GET
 * Đường dẫn: /dashboard/recent-activities
 * Trả về: 5 hoạt động nhập/xuất kho gần nhất với thông tin chi tiết
 */
router.get('/recent-activities', async (req, res) => {
    try {
        const activities = await new Promise((resolve, reject) => {
            db.all(`
                SELECT
                    it.reference_id,
                    it.type,
                    CASE
                        WHEN type = 'nhap' THEN 'Nhập kho'
                        WHEN type = 'xuat' THEN 'Xuất kho'
                        ELSE 'Giao dịch kho'
                    END as title,
                    CASE
                        WHEN type = 'nhap' THEN p.name || ' - Nhập ' || quantity || ' đơn vị'
                        WHEN type = 'xuat' THEN p.name || ' - Xuất ' || quantity || ' đơn vị'
                        ELSE p.name || ' - Giao dịch ' || quantity || ' đơn vị'
                    END as description,
                    CASE
                        WHEN type = 'nhap' THEN 'log-in'
                        WHEN type = 'xuat' THEN 'log-out'
                        ELSE 'package'
                    END as icon,
                    CASE
                        WHEN type = 'nhap' THEN 'green'
                        WHEN type = 'xuat' THEN 'red'
                        ELSE 'blue'
                    END as color,
                    transaction_date as time
                FROM inventory_transactions it
                JOIN products p ON it.product_id = p.custom_id
                ORDER BY transaction_date DESC
                LIMIT 5
            `, (err, rows) => {
                if (err) reject(err);
                else {
                    const formattedRows = rows.map(row => ({
                        ...row,
                        time: new Date(row.time).toLocaleString('vi-VN')
                    }));
                    resolve(formattedRows);
                }
            });
        });

        res.json(activities);
    } catch (err) {
        res.status(500).json({ error: 'Failed to get recent activities' });
    }
});

module.exports = router;
