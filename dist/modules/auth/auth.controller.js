import { loginService, registerOrgOwnerService } from "./auth.service.js";
import { prisma } from "../../config/db.js";
// REGISTER
export const registerOrgOwner = async (req, res) => {
    try {
        const { name, email, password, orgName } = req.body;
        if (!name || !email || !password || !orgName) {
            return res.status(400).json({
                success: false,
                message: "name, email, password, and orgName are required",
            });
        }
        const result = await registerOrgOwnerService({ name, email, password, orgName });
        return res.status(201).json({
            success: true,
            message: "Registration successful",
            data: result,
        });
    }
    catch (err) {
        return res.status(err.status || 400).json({
            success: false,
            message: err.message || "Registration failed",
        });
    }
};
// LOGIN
export const login = async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "email and password are required",
            });
        }
        const result = await loginService({ email, password });
        return res.status(200).json({
            success: true,
            message: "Login successful",
            data: result,
        });
    }
    catch (err) {
        return res.status(err.status || 400).json({
            success: false,
            message: err.message || "Login failed",
        });
    }
};
// GET /me → return full user + full org
export const me = async (req, res) => {
    try {
        const { userId, orgId } = req.user;
        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: { id: true, name: true, email: true, role: true },
        });
        let org = null;
        if (orgId) {
            org = await prisma.org.findUnique({
                where: { id: orgId },
                select: {
                    id: true,
                    name: true,
                    email: true,
                    slug: true,
                    widgetApiKey: true,
                    createdAt: true,
                },
            });
            if (!org && req.user.role !== "SUPER_ADMIN") {
                return res.status(403).json({
                    success: false,
                    message: "Organization not found",
                });
            }
        }
        return res.json({
            success: true,
            user,
            org,
        });
    }
    catch (err) {
        return res.status(500).json({ success: false, message: "Server error" });
    }
};
