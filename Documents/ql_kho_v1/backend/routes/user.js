const express = require('express');
const router = express.Router();
const userModel = require('../models/user');
const { authorizeAdmin } = require('../middleware/auth');

/**
 * Lấy danh sách tất cả người dùng
 * GET /users?search=...&role=...&status=...
 * Query params:
 * - search: Tìm kiếm theo username hoặc email
 * - role: Lọc theo vai trò (admin, staff)
 * - status: Lọc theo trạng thái (active, inactive)
 */
router.get('/', async (req, res) => {
    try {
        const { search, role, status } = req.query;
        let users = await userModel.getAllUsers();

        if (role) {
            users = users.filter(u => u.role === role);
        }

        if (status) {
            users = users.filter(u => u.status === status);
        }

        if (search) {
            const searchLower = search.toLowerCase();
            users = users.filter(u => 
                u.username.toLowerCase().includes(searchLower) ||
                (u.email && u.email.toLowerCase().includes(searchLower))
            );
        }

        const safeUsers = users.map(u => {
            const { password, ...safeUser } = u;
            return safeUser;
        });

        res.json(safeUsers);
    } catch (err) {
        console.error('Error getting users:', err);
        res.status(500).json({ error: 'Failed to get users' });
    }
});

/**
 * Lấy số lượng người dùng
 * GET /users/count
 */
router.get('/count', async (req, res) => {
    try {
        const count = await userModel.getUsersCount();
        res.json({ count });
    } catch (err) {
        console.error('Error getting users count:', err);
        res.status(500).json({ error: 'Failed to get users count' });
    }
});

/**
 * Lấy thông tin người dùng theo ID
 * GET /users/:id
 */
router.get('/:id', async (req, res) => {
    try {
        const user = await userModel.getUserById(req.params.id);
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }
        const { password, ...safeUser } = user;
        res.json(safeUser);
    } catch (err) {
        console.error('Error getting user:', err);
        res.status(500).json({ error: 'Failed to get user' });
    }
});

/**
 * Tạo người dùng mới
 * POST /users
 * Body: { username, password, role?, email?, status? }
 * Chỉ admin mới có quyền tạo
 */
router.post('/', authorizeAdmin, async (req, res) => {
    try {
        const { username, password, role, email, status } = req.body;
        const newUser = await userModel.createUser(username, password, role, email, status);
        const { password: pw, ...safeUser } = newUser;
        res.status(201).json(safeUser);
    } catch (err) {
        console.error('Error creating user:', err);
        res.status(500).json({ error: 'Failed to create user' });
    }
});

/**
 * Cập nhật thông tin người dùng
 * PUT /users/:id
 * Body: { username?, password?, role?, email?, status? }
 * Chỉ admin mới có thể khóa tài khoản (set status = 'inactive')
 */
router.put('/:id', authorizeAdmin, async (req, res) => {
    try {
        const userIdToUpdate = req.params.id;

        const userToUpdate = await userModel.getUserById(userIdToUpdate);

        if (!userToUpdate) {
            return res.status(404).json({ error: 'User not found' });
        }

        if (userToUpdate.username === 'admin' && userToUpdate.id != req.user.id) {
             return res.status(403).json({ error: 'Không thể chỉnh sửa tài khoản quản trị viên mặc định.' });
        }

        if (userToUpdate.username === 'admin' && req.body.role && req.body.role !== 'admin') {
            return res.status(403).json({ error: 'Không thể thay đổi vai trò của quản trị viên mặc định.' });
        }
        
        const { username, password, role, email, status } = req.body;

        const updatedUser = await userModel.updateUser(req.params.id, {
            username,
            password,
            role,
            email,
            status
        });

        const { password: pw, ...safeUser } = updatedUser;
        res.json(safeUser);
    } catch (err) {
        console.error('Error updating user:', err);
        res.status(500).json({ error: 'Failed to update user' });
    }
});

/**
 * Xóa người dùng
 * DELETE /users/:id
 * Chỉ admin mới có quyền xóa
 */
router.delete('/:id', authorizeAdmin, async (req, res) => {
    try {
        const userIdToDelete = req.params.id;
        const requestingUserId = req.user.id;

        if (userIdToDelete == requestingUserId) {
            return res.status(403).json({ error: 'Bạn không thể tự xóa tài khoản của mình.' });
        }

        const userToDelete = await userModel.getUserById(userIdToDelete);

        if (!userToDelete) {
            return res.status(404).json({ error: 'User not found' });
        }
        
        if (userToDelete.username === 'admin') {
            return res.status(403).json({ error: 'Không thể xóa tài khoản quản trị viên mặc định.' });
        }

        const result = await userModel.deleteUser(userIdToDelete);
        res.json(result);
    } catch (err) {
        console.error('Error deleting user:', err);
        res.status(500).json({ error: 'Failed to delete user' });
    }
});

module.exports = router;