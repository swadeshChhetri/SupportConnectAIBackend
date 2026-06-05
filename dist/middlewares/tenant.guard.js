export const tenantGuard = (req, res, next) => {
    if (!req.user || !req.user.orgId) {
        return res.status(401).json({
            success: false,
            message: "Unauthorized: orgId missing"
        });
    }
    req.orgId = req.user.orgId;
    next();
};
