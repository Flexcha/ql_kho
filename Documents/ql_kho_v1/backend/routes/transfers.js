const express = require('express');
const router = express.Router();
const { createTransfer, getTransfers, getTransferById, updateTransferStatus, deleteTransfer } = require('../models/transfers');
const jwt = require('jsonwebtoken');

/**
 * Middleware xác thực JWT token
 * Kiểm tra token trong header Authorization
 * Nếu hợp lệ, lưu thông tin user vào req.user
 */
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ error: 'Access token required' });
    }

    jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key', (err, user) => {
        if (err) {
            return res.status(403).json({ error: 'Invalid token' });
        }
        req.user = user;
        next();
    });
};

/**
 * Route lấy danh sách phiếu chuyển kho gần đây
 * Phương thức: GET
 * Đường dẫn: /transfers
 * Query parameters: limit (mặc định 10)
 * Yêu cầu: Xác thực JWT
 */
router.get('/', authenticateToken, async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 10;
        const transfers = await getTransfers(limit);

        const formattedTransfers = transfers.map(transfer => ({
            id: transfer.id,
            code: transfer.code,
            date: new Date(transfer.created_at).toLocaleDateString('vi-VN'),
            from_warehouse: transfer.from_warehouse_name,
            to_warehouse: transfer.to_warehouse_name,
            item_count: transfer.item_count,
            product_names: transfer.product_names,
            status: transfer.status,
            user: transfer.user_name
        }));

        res.json(formattedTransfers);
    } catch (error) {
        console.error('Error fetching transfers:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

/**
 * Route lấy chi tiết một phiếu chuyển kho theo ID
 * Phương thức: GET
 * Đường dẫn: /transfers/:id
 * Yêu cầu: Xác thực JWT
 */
router.get('/:id', authenticateToken, async (req, res) => {
    try {
        const transfer = await getTransferById(req.params.id);
        if (!transfer) {
            return res.status(404).json({ error: 'Transfer not found' });
        }
        res.json(transfer);
    } catch (error) {
        console.error('Error fetching transfer:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

/**
 * Route tạo phiếu chuyển kho mới
 * Phương thức: POST
 * Đường dẫn: /transfers
 * Body: { from_warehouse_id, to_warehouse_id, items: [{product_id, quantity}], notes? }
 * Yêu cầu: Xác thực JWT
 */
router.post('/', authenticateToken, async (req, res) => {
    try {
        const { from_warehouse_id, to_warehouse_id, items, notes } = req.body;

        if (!from_warehouse_id || !to_warehouse_id || !items || !Array.isArray(items) || items.length === 0) {
            return res.status(400).json({ error: 'Vui lòng điền đầy đủ kho xuất, kho nhập và chọn ít nhất một sản phẩm' });
        }

        if (from_warehouse_id === to_warehouse_id) {
            return res.status(400).json({ error: 'Kho xuất và kho nhập không được trùng nhau' });
        }

        const transferData = {
            from_warehouse_id,
            to_warehouse_id,
            items: items.map(item => ({
                product_id: item.product_id,
                quantity: parseInt(item.quantity)
            })),
            user_id: req.user.id,
            notes
        };

        const result = await createTransfer(transferData);
        res.status(201).json({ message: 'Tạo phiếu điều chuyển thành công', transfer: result });
    } catch (error) {
        console.error('Error creating transfer:', error);
        res.status(400).json({ error: error.message || 'Lỗi tạo phiếu điều chuyển' });
    }
});

/**
 * Route cập nhật trạng thái phiếu chuyển kho
 * Phương thức: PUT
 * Đường dẫn: /transfers/:id/status
 * Body: { status: 'pending' | 'in_progress' | 'completed' | 'cancelled' }
 * Yêu cầu: Xác thực JWT
 */
router.put('/:id/status', authenticateToken, async (req, res) => {
    try {
        const { status } = req.body;
        const validStatuses = ['pending', 'in_progress', 'completed', 'cancelled'];

        if (!validStatuses.includes(status)) {
            return res.status(400).json({ error: 'Trạng thái không hợp lệ' });
        }

        const result = await updateTransferStatus(req.params.id, status);
        if (result.changes === 0) {
            return res.status(404).json({ error: 'Không tìm thấy phiếu điều chuyển' });
        }

        res.json({ message: 'Cập nhật trạng thái phiếu điều chuyển thành công' });
    } catch (error) {
        console.error('Error updating transfer status:', error);
        res.status(400).json({ error: error.message || 'Lỗi cập nhật trạng thái' });
    }
});

/**
 * Route xóa phiếu chuyển kho
 * Phương thức: DELETE
 * Đường dẫn: /transfers/:id
 * Yêu cầu: Xác thực JWT
 */
router.delete('/:id', authenticateToken, async (req, res) => {
    try {
        const result = await deleteTransfer(req.params.id);
        if (result.changes === 0) {
            return res.status(404).json({ error: 'Không tìm thấy phiếu điều chuyển' });
        }
        res.json({ message: 'Xóa phiếu điều chuyển thành công' });
    } catch (error) {
        console.error('Error deleting transfer:', error);
        res.status(400).json({ error: error.message || 'Lỗi xóa phiếu điều chuyển' });
    }
});

module.exports = router;