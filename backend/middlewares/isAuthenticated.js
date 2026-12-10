import jwt from "jsonwebtoken";

const isAuthenticated = async (req, res, next) => {
    try {
        const token = req.cookies?.token;
        if (!token) {
            return res.status(401).json({
                message: "User not authenticated",
                success: false,
                code: "AUTH_TOKEN_MISSING",
            })
        }
        const decode = await jwt.verify(token, process.env.SECRET_KEY);
        if(!decode){
            return res.status(401).json({
                message:"Invalid token",
                success:false,
                code:"INVALID_TOKEN",
            })
        };
        req.id = decode.userId;
        return next();
    } catch (error) {
        const tokenExpired = error?.name === "TokenExpiredError";
        return res.status(401).json({
            message: tokenExpired
                ? "Authentication token expired. Please login again."
                : "Invalid authentication token. Please login again.",
            success: false,
            code: tokenExpired ? "TOKEN_EXPIRED" : "INVALID_TOKEN",
        });
    }
}
export default isAuthenticated;
