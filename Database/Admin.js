const mongoose = require("mongoose");

const AdminSchema = new mongoose.Schema({
    adminId: { type: String, required: true, index: { unique: true }, },
    name: { type: String, required: true },
    phone: { type: String, required: true, unique: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true, },
    token: { type: String }
}, { timestamps: true });

const Admin = mongoose.model("admin", AdminSchema);
module.exports = Admin;
