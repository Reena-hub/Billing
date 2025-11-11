const express = require("express");
const app = express();
const SubadminController = require("./SubadminController");
const SubadminValidation = require("./SubadminValidation");
const Middleware = require("../../Helper/Middleware");

// ============================================Admin-Auth======================================================

app.post("/logout", SubadminController?.logout);

app.get('/lead-name', SubadminController.getLeadList);

app.post("/search/:page", SubadminValidation.getSearch(), Middleware?.checkError, SubadminController.getSearch);

app.get('/get-details', SubadminController.getSubAdminDetails);

app.post("/report/:id", SubadminValidation.report(), Middleware?.checkError, SubadminController.getReport);

app.post("/get-report/:id", SubadminValidation.getReportData(), Middleware?.checkError, SubadminController.getReportData);

app.get("/view",SubadminController?.subadminDetails);

app.post('/per/report/:pageNo', SubadminValidation.getBookingsByStaffStage(), Middleware?.checkError, SubadminController?.getSingleStaffReport)

app.post('/dashboard', SubadminValidation.dashboard(), Middleware?.checkError, SubadminController?.dashboard)

module.exports = app;