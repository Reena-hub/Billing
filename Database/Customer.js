const mongoose = require("mongoose");

const CustomerSchema = new mongoose.Schema({
    createdId: { type: String, required: true },
    customerId: { type: String, index: { unique: true }, required: true },
    name: { type: String, required: true },
    phone: {
        phone: { type: String },
        status: { type: Boolean, default: false },
    },
    status: { type: Boolean, default: true },
    remarks: { type: String }
}, { timestamps: true });

const Customer = mongoose.model("customer", CustomerSchema);
module.exports = Customer