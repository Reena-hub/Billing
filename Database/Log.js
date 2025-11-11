const mongoose = require("mongoose");

const LogSchema = new mongoose.Schema({
    id: { type: String, required: true, },
    collectionName: { type: String, required: true, },
    documentName: { type: String, required: true, },
    documentId: { type: String, required: true, },
    action: { type: String, enum: ["Write", "Update"], required: true, },
    previousData: { type: Object, default: null, },
    reason: { type: String }
}, { timestamps: { createdAt: true, updatedAt: false } });

const Log = mongoose.model("log", LogSchema);
module.exports = Log;
