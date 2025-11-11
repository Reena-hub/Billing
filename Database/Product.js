const mongoose = require("mongoose");

const ProductSchema = new mongoose.Schema({
    createdAt: { type: String },
    productId: { type: String, required: true, index: { unique: true }, },
    name: { type: String, required: true },
    discount: { type: Number },
    price: { type: Number },
    category: { type: String, },
    subCategory: { type: String, },
    description: { type: String, },
    status: { type: Boolean, default: true }
}, { timestamps: true });

const Product = mongoose.model("product", ProductSchema);
module.exports = Product;
