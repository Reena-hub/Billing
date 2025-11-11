const express = require("express");
const app = express();
const AdminController = require("./AdminController");
const AdminValidation = require("./AdminValidation");
const Middleware =  require("../../Helper/Middleware")

app.post("/signup",AdminValidation?.signUp() , Middleware?.checkError , AdminController?.signUp);

app.post("/signin/send-otp", AdminValidation?.signInOtp() , Middleware?.checkError , AdminController?.signInOtp);

app.post("/signin/verify-otp", AdminValidation?.signInVerify() , Middleware?.checkError , AdminController?.signInVerify);

module.exports = app;