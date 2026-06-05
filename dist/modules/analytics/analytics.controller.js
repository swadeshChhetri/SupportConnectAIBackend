import { getAnalyticsOverview } from "./analytics.service.js";
export const getOverviewController = async (req, res) => {
    try {
        const orgId = req.orgId;
        if (!orgId) {
            return res
                .status(401)
                .json({ success: false, message: "Missing org context" });
        }
        const { from, to } = req.query;
        let fromDate;
        let toDate;
        if (typeof from === "string" && from.trim()) {
            const d = new Date(from);
            if (!isNaN(d.getTime()))
                fromDate = d;
        }
        if (typeof to === "string" && to.trim()) {
            const d = new Date(to);
            if (!isNaN(d.getTime()))
                toDate = d;
        }
        const data = await getAnalyticsOverview(orgId, {
            from: fromDate,
            to: toDate,
        });
        return res.json({ success: true, data });
    }
    catch (err) {
        console.error("Analytics overview error:", err);
        return res.status(500).json({
            success: false,
            message: err.message || "Failed to load analytics overview",
        });
    }
};
