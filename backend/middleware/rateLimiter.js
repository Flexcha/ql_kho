const rateLimits = new Map();

/**
 * Middleware Rate Limiter (Thuật toán Fixed-Window)
 * @param {number} limit - Số lượng request tối đa
 * @param {number} windowMs - Khoảng thời gian giới hạn (milliseconds)
 */
function rateLimiter(limit, windowMs) {
    return (req, res, next) => {
        const ip = req.ip || req.headers['x-forwarded-for'] || req.socket.remoteAddress;
        const now = Date.now();

        if (!rateLimits.has(ip)) {
            rateLimits.set(ip, {
                requests: 1,
                resetTime: now + windowMs
            });
            return next();
        }

        const rateData = rateLimits.get(ip);

        if (now > rateData.resetTime) {
            rateData.requests = 1;
            rateData.resetTime = now + windowMs;
            return next();
        }

        if (rateData.requests >= limit) {
            const retryAfter = Math.ceil((rateData.resetTime - now) / 1000);
            res.setHeader('Retry-After', retryAfter);
            return res.status(429).json({
                error: 'Too Many Requests',
                message: `Bạn đã gửi quá nhiều yêu cầu. Vui lòng thử lại sau ${retryAfter} giây.`
            });
        }

        rateData.requests += 1;
        next();
    };
}

setInterval(() => {
    const now = Date.now();
    for (const [ip, data] of rateLimits.entries()) {
        if (now > data.resetTime) {
            rateLimits.delete(ip);
        }
    }
}, 5 * 60 * 1000);

module.exports = rateLimiter;
