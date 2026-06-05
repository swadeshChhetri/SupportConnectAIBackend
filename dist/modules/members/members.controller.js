import { getOrgMembersService, getOrgAgentsService, inviteMemberService, updateMemberRoleService, deleteMemberService, } from "./members.service.js";
// GET /org/members
export const getOrgMembersController = async (req, res) => {
    try {
        const orgId = req.user?.orgId;
        if (!orgId)
            throw new Error("OrgId is required");
        const members = await getOrgMembersService(orgId);
        return res.json({ success: true, members });
    }
    catch (err) {
        return res.status(err.status || 500).json({ success: false, message: err.message });
    }
};
export const getOrgAgentsController = async (req, res) => {
    try {
        const orgId = req.user?.orgId;
        if (!orgId)
            throw new Error("OrgId is required");
        const agents = await getOrgAgentsService(orgId);
        console.log("Printing all agents", agents);
        return res.json({ success: true, agents });
    }
    catch (err) {
        return res.status(err.status || 500).json({ success: false, message: err.message });
    }
};
// POST /org/members/invite
export const inviteMemberController = async (req, res) => {
    try {
        console.log("Printing Body of the Request", req.body);
        const { email, name } = req.body;
        const orgId = req.user?.orgId;
        if (!orgId)
            throw new Error("OrgId is required");
        const member = await inviteMemberService({
            orgId: orgId,
            requesterRole: req.user.role,
            email,
            name,
        });
        return res.json({ success: true, member });
    }
    catch (err) {
        return res.status(err.status || 500).json({ success: false, message: err.message });
    }
};
// PATCH /org/members/:id
export const updateMemberRoleController = async (req, res) => {
    try {
        const memberId = req.params.id;
        const { role } = req.body;
        const orgId = req.user?.orgId;
        if (!orgId)
            throw new Error("OrgId is required");
        const updated = await updateMemberRoleService({
            orgId: orgId,
            requesterRole: req.user.role,
            memberId,
            newRole: role,
        });
        return res.json({ success: true, member: updated });
    }
    catch (err) {
        return res.status(err.status || 500).json({ success: false, message: err.message });
    }
};
// DELETE /org/members/:id
export const deleteMemberController = async (req, res) => {
    try {
        const orgId = req.user?.orgId;
        if (!orgId)
            throw new Error("OrgId is required");
        await deleteMemberService({
            orgId: orgId,
            requesterRole: req.user.role,
            memberId: req.params.id,
        });
        return res.json({ success: true });
    }
    catch (err) {
        return res.status(err.status || 500).json({ success: false, message: err.message });
    }
};
