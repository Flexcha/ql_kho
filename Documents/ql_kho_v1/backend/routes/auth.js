const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const dotenv = require('dotenv');
dotenv.config();

const { createUser, findUserByUsername } = require('../models/user');
const rateLimiter = require('../middleware/rateLimiter');

const router = express.Router();

const authLimiter = rateLimiter(15, 60 * 1000);

/**
 * Hàm kiểm tra độ mạnh của mật khẩu
 * Ràng buộc: Độ dài > 8 ký tự, bao gồm cả chữ và số
 */
const isValidPassword = (password) => {
    const passwordRegex = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;
    return passwordRegex.test(password);
};

/**
 * Route xử lý đăng ký tài khoản người dùng mới
 * Phương thức: POST
 * Đường dẫn: /auth/register
 * Thân yêu cầu (request body): { username: string, password: string, role?: string }
 * Mô tả: Tạo tài khoản mới với thông tin được cung cấp, hash mật khẩu trước khi lưu
 */
router.post('/register', authLimiter, async (req, res) => {
    try {
        const { username, password, confirmPassword, role } = req.body;

        if (!username) {
            return res.status(400).json({ error: 'Tên đăng nhập không được để trống' });
        }
        if (!password) {
            return res.status(400).json({ error: 'Mật khẩu không được để trống' });
        }
        if (confirmPassword === undefined || confirmPassword === '') {
            return res.status(400).json({ error: 'Xác nhận mật khẩu không được để trống' });
        }
        if (password.length < 8) {
            return res.status(400).json({ error: 'Độ dài mật khẩu phải lớn hơn 8 ký tự' });
        }
        if (!isValidPassword(password)) {
            return res.status(400).json({ error: 'Mật khẩu phải chứa cả chữ và số' });
        }
        if (password !== confirmPassword) {
            return res.status(400).json({ error: 'Mật khẩu xác nhận không trùng khớp' });
        }

        await createUser(username, password, role || 'staff');

        res.status(201).json({ message: 'User created successfully' });
    } catch (err) {
        if (err.message.includes('UNIQUE constraint failed') || err.message === 'Username already exists') {
            return res.status(400).json({ error: 'Username already exists' });
        }

        console.error('Registration error:', err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

/**
 * Route xử lý đăng nhập của người dùng
 * Phương thức: POST
 * Đường dẫn: /auth/login
 * Thân yêu cầu (request body): { username: string, password: string }
 * Mô tả: Xác thực thông tin đăng nhập, tạo JWT token nếu thành công
 */
router.post('/login', authLimiter, async (req, res) => {
    try {
        const { username, password } = req.body;

        if (!username) {
            return res.status(400).json({ error: 'Tên đăng nhập không được để trống' });
        }
        if (!password) {
            return res.status(400).json({ error: 'Mật khẩu không được để trống' });
        }
        if (password.length < 8) {
            return res.status(400).json({ error: 'Độ dài mật khẩu phải lớn hơn 8 ký tự' });
        }
        if (!isValidPassword(password)) {
            return res.status(400).json({ error: 'Mật khẩu phải chứa cả chữ và số' });
        }

        const user = await findUserByUsername(username);
        if (!user) {
            return res.status(401).json({ error: 'Tài khoản hoặc mật khẩu không chính xác' });
        }

        if (user.status !== 'active') {
            return res.status(403).json({ error: 'Tài khoản đã bị tạm khóa' });
        }

        const isPasswordValid = await bcrypt.compare(password, user.password);
        if (!isPasswordValid) {
            return res.status(401).json({ error: 'Tài khoản hoặc mật khẩu không chính xác' });
        }

        const token = jwt.sign(
            { id: user.id, username: user.username, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: '24h' }
        );

        res.json({ token });
    } catch (err) {
        console.error('Login error:', err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

/**
 * Route xử lý đăng xuất của người dùng
 * Phương thức: POST
 * Đường dẫn: /auth/logout
 * Thân yêu cầu: Không yêu cầu
 * Mô tả: Xử lý yêu cầu đăng xuất từ phía client
 */
router.post('/logout', (req, res) => {
    res.status(200).json({ message: 'Logged out successfully' });
});

module.exports = router;