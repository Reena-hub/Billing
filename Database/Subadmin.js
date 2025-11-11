const mongoose = require("mongoose");

const StaffSchema = new mongoose.Schema({
    staffId: { type: String, required: true, index: { unique: true }, },
    name: { type: String, required: true },
    phone: { type: String, required: true, index: { unique: true } },
    password: { type: String, required: true, },
    email: { type: String, required: true, },
    token: { type: String, default: "" },
    aadhaar: {
        id: { type: String, index: { unique: true } },
        photo: [String]
    },
    status: { type: Boolean, required: true, default: true }
}, { timestamps: true });

const Staff = mongoose.model("subadmin", StaffSchema);
module.exports = Staff;
