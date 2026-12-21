const express = require('express');
const router = express.Router();
const productModel = require('../models/product');
const rateLimiter = require('../middleware/rateLimiter');

const createProductLimiter = rateLimiter(100, 60 * 1000);

router.get('/', async (req, res) => {
    try {
        const { search, category, brand, page = 1, limit = 10 } = req.query;
        const pageNum = parseInt(page);
        const limitNum = parseInt(limit);

        if (isNaN(pageNum) || pageNum < 1) {
            return res.status(400).json({ error: 'Invalid page parameter' });
        }
        if (isNaN(limitNum) || limitNum < 1 || limitNum > 100) {
            return res.status(400).json({ error: 'Invalid limit parameter (must be between 1 and 100)' });
        }

        const result = await productModel.getProducts(search, category, brand, pageNum, limitNum);
        res.json(result);
    } catch (err) {
        res.status(500).json({ error: 'Failed to get products' });
    }
});

/**
 * Route lấy tổng số lượng sản phẩm
 * Phương thức: GET
 * Đường dẫn: /products/count
 * Lưu ý: Route này phải được định nghĩa trước /:id để 'count' không bị coi là id
 */
router.get('/count', async (req, res) => {
    try {
        const count = await productModel.getProductsCount();
        res.json({ count });
    } catch (err) {
        res.status(500).json({ error: 'Failed to get products count' });
    }
});

/**
 * Route xuất danh sách sản phẩm ra file CSV
 * Phương thức: GET
 * Đường dẫn: /products/export
 * Query parameters: search, category, brand
 * Lưu ý: Route này phải được định nghĩa trước /:id
 */
router.get('/export', async (req, res) => {
    try {
        const { search, category, brand } = req.query;
        const products = await productModel.getProducts(search, category, brand, 1, 1000);

        const csvHeaders = ['ID', 'Tên sản phẩm', 'Mô tả', 'Giá', 'Danh mục', 'Thương hiệu', 'Số lượng', 'Ngày tạo'];
        let csvContent = csvHeaders.join(',') + '\n';

        products.products.forEach(product => {
            const row = [
                product.id,
                `"${product.name}"`,
                `"${product.description || ''}"`,
                product.price,
                `"${product.category || ''}"`,
                `"${product.brand || ''}"`,
                product.quantity || 0,
                product.created_at
            ];
            csvContent += row.join(',') + '\n';
        });

        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', 'attachment; filename="products.csv"');
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        res.setHeader('Pragma', 'no-cache');
        res.setHeader('Expires', '0');

        res.send('﻿' + csvContent);
    } catch (err) {
        console.error('Export error:', err);
        res.status(500).json({ error: 'Failed to export products' });
    }
});

/**
 * Route lấy danh sách thương hiệu duy nhất
 * Phương thức: GET
 * Đường dẫn: /products/brands
 */
router.get('/brands', async (req, res) => {
    try {
        const brands = await productModel.getUniqueBrands();
        res.json(brands);
    } catch (err) {
        res.status(500).json({ error: 'Failed to get brands' });
    }
});

/**
 * Route lấy thông tin một sản phẩm theo ID
 * Phương thức: GET
 * Đường dẫn: /products/:id
 */
router.get('/:id', async (req, res) => {
    try {
        const product = await productModel.getProductById(req.params.id);
        if (!product) {
            return res.status(404).json({ error: 'Product not found' });
        }
        res.json(product);
    } catch (err) {
        res.status(500).json({ error: 'Failed to get product' });
    }
});

/**
 * Route tạo sản phẩm mới
 * Phương thức: POST
 * Đường dẫn: /products
 * Body: { name, description, price, category, brand, customId }
 */
router.post('/', createProductLimiter, async (req, res) => {
    try {
        const { name, description, price, category, brand, customId } = req.body;
        
        if (price !== undefined) {
            const numPrice = Number(price);
            if (isNaN(numPrice) || numPrice < 0 || typeof price === 'boolean') {
                return res.status(400).json({ error: 'Giá sản phẩm không hợp lệ' });
            }
        }
        
        const product = await productModel.createProduct(name, description, price, category, brand, customId);
        res.status(201).json(product);
    } catch (err) {
        if (err.message === 'Mã sản phẩm đã tồn tại') {
            return res.status(400).json({ error: err.message });
        }
        if (err.message && err.message.includes('NOT NULL constraint failed')) {
            return res.status(500).json({ error: err.message });
        }
        res.status(500).json({ error: 'Failed to create product: ' + err.message });
    }
});

/**
 * Route cập nhật thông tin sản phẩm
 * Phương thức: PUT
 * Đường dẫn: /products/:id
 * Body: { name, description, price, category, brand, customId }
 */
router.put('/:id', async (req, res) => {
    try {
        const { name, description, price, category, brand, customId } = req.body;
        
        if (price !== undefined) {
            const numPrice = Number(price);
            if (isNaN(numPrice) || numPrice < 0 || typeof price === 'boolean') {
                return res.status(400).json({ error: 'Giá sản phẩm không hợp lệ' });
            }
        }
        
        const updates = { name, description, price, category, brand, customId };
        const updatedProduct = await productModel.updateProduct(req.params.id, updates);
        res.json(updatedProduct);
    } catch (err) {
        if (err.message === 'Mã sản phẩm đã tồn tại') {
            return res.status(400).json({ error: err.message });
        }
        if (err.message && err.message.includes('NOT NULL constraint failed')) {
            return res.status(500).json({ error: err.message });
        }
        res.status(500).json({ error: 'Failed to update product: ' + err.message });
    }
});

/**
 * Route xóa sản phẩm
 * Phương thức: DELETE
 * Đường dẫn: /products/:id
 */
router.delete('/:id', async (req, res) => {
    try {
        const result = await productModel.deleteProduct(req.params.id);
        res.json(result);
    } catch (err) {
        if (err.message === 'Product not found') {
            res.status(404).json({ error: 'Product not found' });
        } else {
            res.status(500).json({ error: 'Failed to delete product' });
        }
    }
});

module.exports = router;
