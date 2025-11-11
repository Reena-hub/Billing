const express = require("express");
const app = express();
const SubadminController = require("./SubadminController");
const SubadminValidation = require("./SubadminValidation");
const Middleware =  require("../../Helper/Middleware")

app.post("/login", SubadminValidation?.signInVerify() , Middleware?.checkError , SubadminController?.signInVerify);

module.exports = app;