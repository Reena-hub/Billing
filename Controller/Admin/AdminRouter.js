const express = require("express");
const app = express();
const AdminController = require("./AdminController");
const AdminValidation = require("./AdminValidation");
const Middleware = require("../../Helper/Middleware");

const multer = require('multer');
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
});
const fileUploads = upload.fields([{ name: 'photo', maxCount: 1 }, { name: 'dl_back_photo', maxCount: 1 }, { name: 'voter_photo', maxCount: 1 }, { name: 'voter_photo1', maxCount: 1 }, { name: 'dl_photo', maxCount: 1 }, { name: 'cust_photo', maxCount: 1 }, { name: 'passport_photo', maxCount: 1 }, { name: 'passport_photo_1', maxCount: 1 }, { name: 'passport_photo_2', maxCount: 1 }, { name: 'aadhaar_photo', maxCount: 1 }, { name: 'aadhaar_back_photo', maxCount: 1 }])


// ============================================Admin-Auth======================================================

app.post("/logout", AdminController?.logout);

app.get("/view", AdminController?.admindDetails);

// ============================================SubAdmin-Auth======================================================

app.post("/subadmin/signup", AdminValidation?.subadminSignUp(), Middleware?.checkError, AdminController?.subadminSignUp);

app.patch("/subadmin/status/:id", AdminValidation?.updateStatus(), Middleware?.checkError, AdminController?.updateStatus);

app.patch("/changepassword/:id", AdminValidation?.updatePassword(), Middleware?.checkError, AdminController?.updatePassword);

app.post("/subadmin/:pageNo", AdminValidation?.subadminList(), Middleware?.checkError, AdminController?.subadminList)

app.get("/subadmin/view/:id", AdminValidation?.subadminDetail(), Middleware?.checkError, AdminController?.subadminDetail)

app.patch("/subadmin/update/:id", AdminValidation?.updateSubadmin(), Middleware?.checkError, AdminController?.updateSubadmin)

app.patch("/subadmin/phone/:id", AdminValidation?.updatePhone(), Middleware?.checkError, AdminController?.updatePhone);

app.get("/lead", AdminController?.getLeadList)

app.patch("/lead/status/:id", AdminValidation?.updateLead(), Middleware?.checkError, AdminController?.updateLead)

app.post("/subadmin/report/:id", AdminValidation?.report(), Middleware?.checkError, AdminController?.report)

app.post('/subadmin/year/report', AdminValidation.filterReport(), Middleware?.checkError, AdminController?.filterReport)

app.post('/subadmin/per/report/:pageNo', AdminValidation.getBookingsByStaffStage(), Middleware?.checkError, AdminController?.getSingleStaffReport)

app.get('/total', AdminController?.getTotal)

app.post('/dashboard', AdminValidation.dashboard(), Middleware?.checkError, AdminController?.dashboard)

app.post('/revenue/:pageNo', AdminValidation.revenue(), Middleware?.checkError, AdminController?.revenue)

// ============================================Customer Panel======================================================

app.post("/create/customer", AdminValidation?.createCustomer(), Middleware?.checkError, AdminController?.createCustomer);

app.post("/customer/details/:pageNo", AdminValidation?.getCustomerDetails(), Middleware?.checkError, AdminController?.getCustomerDetails);

// app.get("/rejected-customer/details/:pageNo", AdminValidation?.getCustomerDetails(), Middleware?.checkError, AdminController?.getRejectedList);

app.post("/accept/customer/:customerId", AdminValidation?.acceptCustomer(), Middleware?.checkError, AdminController?.acceptCustomer);

app.get("/customer/detail/:customerId", AdminValidation?.custIdCheck(), Middleware?.checkError, AdminController?.getCustomerDetail);

app.patch("/update/customer-profile/:customerId", fileUploads, AdminValidation?.updateProfile(), Middleware?.checkError, AdminController?.updateProfile);

app.patch("/verify/customer-dl/:customerId", fileUploads, AdminValidation?.dlVerify(), Middleware?.checkError, AdminController?.dlVerify);

app.patch("/update/customer-dl/:customerId", fileUploads, AdminValidation?.updateDl(), Middleware?.checkError, AdminController?.updateDl);

app.patch("/send-otp/customer-aadhaar/:customerId", AdminValidation?.sendAadharOtp(), Middleware?.checkError, AdminController?.sendAadharOtp);

app.patch("/verify/customer-aadhaar/:customerId", fileUploads, AdminValidation?.verifyAadharOtp(), Middleware?.checkError, AdminController?.verifyAadharOtp);

app.patch("/update/customer-aadhaar/:customerId", fileUploads, AdminValidation?.updateAadhaar(), Middleware?.checkError, AdminController?.updateAadhaar);

app.patch("/update/proof/:customerId", AdminValidation?.updateProof(), Middleware?.checkError, AdminController?.updateProof);

app.patch("/verify/customer-passport/:customerId", fileUploads, AdminValidation?.verifyPassport(), Middleware?.checkError, AdminController?.verifyPassport);

app.patch("/update/customer-passport/:customerId", fileUploads, AdminValidation?.updatePassport(), Middleware?.checkError, AdminController?.updatePassport);

app.patch("/verify/customer-voter/:customerId", fileUploads, AdminValidation?.verifyVoter(), Middleware?.checkError, AdminController?.verifyVoter);

app.patch("/update/customer-voter/:customerId", fileUploads, AdminValidation?.updateVoter(), Middleware?.checkError, AdminController?.updateVoter);

app.post("/update/customer-status/:customerId", AdminValidation?.reasonCheck(), Middleware?.checkError, AdminController?.updateCustStatus)

app.post("/download/booking", AdminValidation.list(), Middleware?.checkError, AdminController.list)

app.post("/download/customer", AdminValidation.customerList(), Middleware?.checkError, AdminController.customerList)

app.patch(`/changeVehicle/:bookingId`, AdminValidation?.changeVehicecond(), Middleware?.checkError, AdminController.changeVehicle);

app.get(`/changeVehicle/car/:bookingId`, AdminValidation?.carSearch(), Middleware?.checkError, AdminController.carSearch);

app.patch(`/changeStatus/:bookingId`, AdminValidation?.changStatuscond(), Middleware?.checkError, AdminController.changeStatus)

module.exports = app;