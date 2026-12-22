const express = require('express');
const { createOrderStore, OrderError } = require('../models/order');

function createOrderRouter(store = createOrderStore()) {
    const router = express.Router();
    const handle = (operation, successStatus = 200) => async (req, res) => {
        try {
            if (req.params.id !== undefined && (!/^\d+$/.test(req.params.id) || !Number.isSafeInteger(Number(req.params.id)) || Number(req.params.id) < 1)) {
                throw new OrderError(400, 'Mã đơn hàng không hợp lệ.');
            }
            const result = await operation(req);
            res.status(successStatus).json(result);
        } catch (error) {
            if (error instanceof OrderError) return res.status(error.status).json({ error: error.message });
            console.error('Order operation failed:', error.message);
            res.status(500).json({ error: 'Không thể xử lý đơn hàng. Vui lòng thử lại.' });
        }
    };

    router.get('/', handle(req => {
        const { search = '', status = '', page = '1', limit = '10' } = req.query;
        if (typeof search !== 'string' || typeof status !== 'string' || typeof page !== 'string' || typeof limit !== 'string') {
            throw new OrderError(400, 'Tham số tìm kiếm không hợp lệ.');
        }
        return store.list({ search, status, page: Number(page), limit: Number(limit) });
    }));
    router.get('/:id', handle(req => store.get(Number(req.params.id))));
    router.post('/', handle(req => store.create(req.body, req.user.id), 201));
    router.put('/:id', handle(req => store.updateContact(Number(req.params.id), req.body)));
    const updateStatus = handle(req => store.updateStatus(Number(req.params.id), req.body?.status));
    router.put('/:id/status', updateStatus);
    router.patch('/:id', updateStatus);
    return router;
}

module.exports = createOrderRouter();
module.exports.createOrderRouter = createOrderRouter;
