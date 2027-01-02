import jwt from "jsonwebtoken";

/**
 * Reads the auth cookie when present and attaches req.id, but never blocks
 * public requests. Useful for endpoints that behave differently for signed-in users.
 */
const optionalAuth = async (req, res, next) => {
    try {
        const token = req.cookies?.token;
        if (token) {
            const decoded = jwt.verify(token, process.env.SECRET_KEY);
            if (decoded?.userId) req.id = decoded.userId;
        }
    } catch (error) {
        // Invalid / expired token is treated as a guest request.
    }
    return next();
};

export default optionalAuth;
