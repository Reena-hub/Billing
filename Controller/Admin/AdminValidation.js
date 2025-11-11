const { body, param, query } = require('express-validator');
const Subadmin = require('../../Database/Subadmin');
const Customer = require('../../Database/Customer');
const Car = require('../../Database/Car');

function Validate() {

    // ============================================Admin-Auth======================================================

    this.signUp = () => {
        return [
            body('name').exists().withMessage('name is not exist').bail()
                .isString().withMessage('name must to be String').bail()
                .trim().not().isEmpty().withMessage('name must not to be empty').bail()
                .isAlpha().withMessage('name must to be Alphabetics').bail()?.toLowerCase(),
            body('phone').exists().withMessage('phone is not exist').bail()
                .isString().withMessage('phone must to be String').bail()
                .trim().not().isEmpty().withMessage('phone must not to be empty').bail()
                .matches(/^[0-9]{10}/).withMessage('phone is need a mixed character and number'),
            body('email').exists().withMessage('email is not exist').bail()
                .isString().withMessage('email must to be String').bail()
                .trim().not().isEmpty().withMessage('email must not to be empty').bail()?.toLowerCase()
                .isEmail().withMessage('email must to be email format').bail(),
            body('password').exists().withMessage('password is not exist').bail()
                .notEmpty().withMessage('password must not to be empty').bail()
                .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[!@#$%^&*])(?=.{8,})/).withMessage('password is need a mixed character and number')
        ]
    }
    this.signInOtp = () => {
        return [
            body('email').exists().withMessage('email is not exist').bail()
                .isString().withMessage('email must to be String').bail()
                .trim().not().isEmpty().withMessage('email must not to be empty').bail()?.toLowerCase()
                .isEmail().withMessage('email must to be email format').bail(),
            body('password').exists().withMessage('password is not exist').bail()
                .notEmpty().withMessage('password must not to be empty').bail()
                .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[!@#$%^&*])(?=.{8,})/).withMessage('password is need a mixed character and number')
        ]
    }
    this.signInVerify = () => {
        return [
            body('email').exists().withMessage('email is not exist').bail()
                .isString().withMessage('email must to be String').bail()
                .trim().not().isEmpty().withMessage('email must not to be empty').bail()
                .isEmail().withMessage('email must to be email format').bail()?.toLowerCase(),
            body('password').exists().withMessage('password is not exist').bail()
                .notEmpty().withMessage('password must not to be empty').bail()
                .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[!@#$%^&*])(?=.{8,})/).withMessage('password is need a mixed character and number'),
            body('otp').exists().withMessage('otp is not exist').bail()
                .notEmpty().withMessage('otp must not to be empty').bail()
                .isNumeric().withMessage('otp must not to be string').bail()
                .isLength(6).withMessage('Invalid Otp Format').bail()
        ]
    }

    // ============================================SubAdmin-Auth======================================================

    this.subadminSignUp = () => {
        return [
            body('name').exists().withMessage('name is not exist').bail()
                .isString().withMessage('name must to be String').bail()
                .trim().not().isEmpty().withMessage('name must not to be empty').bail()?.toLowerCase(),
            body('phone').exists().withMessage('phone is not exist').bail()
                .isString().withMessage('phone must to be String').bail()
                .trim().not().isEmpty().withMessage('phone must not to be empty').bail()
                .matches(/^[0-9]{10}/).withMessage('phone is need a mixed character and number'),
            body('email').exists().withMessage('email is not exist').bail()
                .isString().withMessage('email must to be String').bail()
                .trim().not().isEmpty().withMessage('email must not to be empty').bail()
                .isEmail().withMessage('email must to be email format').bail()?.toLowerCase(),
            body('password').exists().withMessage('password is not exist').bail()
                .notEmpty().withMessage('password must not to be empty').bail()
                .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[!@#$%^&*])(?=.{8,})/).withMessage('password is need a mixed character and number')
        ]
    }
    this.updateStatus = () => {
        return [
            param('id')
                .exists().withMessage("Subadmin ID is required").bail()
                .custom(async (value, { req }) => {
                    const data = await Subadmin?.findOne({ id: value }).lean()
                    if (!data?.id) { throw new Error("Invalid ID") }
                    if (data?.status?.toString() == req.query?.status) { throw new Error("Already upto date") }
                    req['subadmin'] = data
                    return true
                }),
            query('status')
                .exists().withMessage("Status is required").bail()
                .custom(value => value === "true" || value === "false").withMessage("Status must be boolean").bail()
        ]
    }
    this.updatePassword = () => {
        return [
            param('id')
                .exists().withMessage("Subadmin ID is required").bail()
                .custom(async (value, { req }) => {
                    const data = await Subadmin?.findOne({ id: value }).lean()
                    if (!data?.id) {
                        throw new Error("Invalid ID")
                    }
                    req['subadmin'] = data
                    return true
                }),
            body('password').exists().withMessage('password is not exist').bail()
                .notEmpty().withMessage('password must not to be empty').bail()
                .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[!@#$%^&*])(?=.{8,})/).withMessage('password is need a mixed character and number')

        ]
    }
    this.subadminList = () => {
        return [
            param('pageNo')
                .exists().withMessage("Page Number is required").bail()
                .isNumeric().withMessage("Page Number must be a number").bail(),
            query('count')
                .exists().withMessage("Count is required").bail()
                .isNumeric().withMessage("Count must be a number").bail(),
            body("status")
                .optional()
                .notEmpty().withMessage('Status must not be empty').bail(),
            body("searchValue")
                .optional()
                .isString().withMessage("Search Value must be a string").bail().trim(),
            body("sort").optional().bail()
                .isBoolean().withMessage("sort is must to be boolean value").bail()
                .custom(sort => sort === true || sort === false).withMessage('sort must to be true or false')
                .custom(async (value, { req }) => {
                    if (!req?.body?.sortBy) throw new Error("sortBy is required");
                    return true;
                }),
            body("sortBy").optional().bail()
                .isIn(["id", "name", "createdAt"]).withMessage('Invalid sortBy').bail(),
        ]
    }
    this.updatePhone = () => {
        return [
            param('id')
                .exists().withMessage("Subadmin ID is required").bail()
                .custom(async (value, { req }) => {
                    const data = await Subadmin?.findOne({ id: value }).lean()
                    if (!data?.id) {
                        throw new Error("Invalid ID")
                    }
                    req['subadmin'] = data
                    return true
                }),
            body('phone').exists().withMessage('phone is not exist').bail()
                .isString().withMessage('phone must to be String').bail()
                .trim().not().isEmpty().withMessage('phone must not to be empty').bail()
                .matches(/^[0-9]{10}/).withMessage('phone is need a mixed character and number'),
        ]
    }
    this.subadminDetail = () => {
        return [
            param('id')
                .exists().withMessage("Subadmin ID is required").bail()
                .custom(async (value, { req }) => {
                    const data = await Subadmin?.findOne({ id: value }, { "_id": 0, "__v": 0, "password": 0, "token": 0 }).lean()
                    if (!data?.id) { throw new Error("Invalid ID") }
                    req['subadmin'] = data
                    return true
                })
        ]
    }
    this.updateSubadmin = () => {
        return [
            param('id')
                .exists().withMessage("Subadmin ID is required").bail()
                .custom(async (value, { req }) => {
                    const data = await Subadmin?.findOne({ id: value }, { "_id": 0, "__v": 0, "password": 0, "token": 0 }).lean()
                    if (!data?.id) { throw new Error("Invalid ID") }
                    req['subadmin'] = data
                    return true
                }),
            body('name').exists().withMessage('name is not exist').bail()
                .isString().withMessage('name must to be String').bail()
                .trim().not().isEmpty().withMessage('name must not to be empty').bail()?.toLowerCase(),
            body('phone').exists().withMessage('phone is not exist').bail()
                .isString().withMessage('phone must to be String').bail()
                .trim().not().isEmpty().withMessage('phone must not to be empty').bail()
                .matches(/^[0-9]{10}/).withMessage('phone is need a mixed character and number'),
            body('email').exists().withMessage('email is not exist').bail()
                .isString().withMessage('email must to be String').bail()
                .trim().not().isEmpty().withMessage('email must not to be empty').bail()
                .isEmail().withMessage('email must to be email format').bail()?.toLowerCase(),
        ]
    }
    this.updateLead = () => {
        return [
            param('id')
                .exists().withMessage("Subadmin ID is required").bail()
                .custom(async (value, { req }) => {
                    const data = await Subadmin?.findOne({ id: value }).lean()
                    if (!data?.id) {
                        throw new Error("Invalid ID")
                    }
                    req['subadmin'] = data
                    return true
                }),
            query('status')
                .exists().withMessage("Status is required").bail()
                .custom(value => value === "true" || value === "false").withMessage("Status must be boolean").bail()
        ]
    }
    this.report = () => {
        return [
            param('id')
                .exists().withMessage("Subadmin ID is required").bail()
                .custom(async (value, { req }) => {
                    const data = await Subadmin?.findOne({ id: value }).lean()
                    if (!data?.id) {
                        throw new Error("Invalid ID")
                    }
                    req['subadmin'] = data
                    return true
                }),
            body('month')
                .exists().withMessage("Month is required").bail()
                .custom(value => {
                    if (new Date(value) === "Invalid Date") {
                        throw new Error("Month is invalid")

                    }
                    return true
                })
        ]
    }
    this.filterReport = () => {
        return [
            body('from')
                .optional()
                .notEmpty().withMessage("From can't be empty")
                .isDate({ format: "dd-mm-yyyy", delimiters: ["-"], strictMode: true }).withMessage("from must to be Date Format").bail()
                .custom((value, { req }) => {
                    let date = value.split("-");
                    date = new Date(Date.UTC(date[2], date[1] - 1, date[0]));
                    if (isNaN(new Date(date))) throw new Error('Invalid from date');
                    return true
                }),
            body('to')
                .optional()
                .notEmpty().withMessage("To can't be empty")
                .isDate({ format: "dd-mm-yyyy", delimiters: ["-"], strictMode: true }).withMessage("To must to be Date Format").bail()
                .custom((value, { req }) => {
                    let date = value.split("-");
                    date = new Date(Date.UTC(date[2], date[1] - 1, date[0]));
                    if (isNaN(new Date(date))) throw new Error('Invalid To date');
                    return true
                })
        ]
    }

    this.getBookingsByStaffStage = () => {
        return [
            param('pageNo')
                .exists().withMessage("Page no is required").bail()
                .notEmpty().withMessage("Page no can't be empty").bail()
                .isNumeric().withMessage("Page no must be a number"),
            query('count')
                .exists().withMessage("Count is required").bail()
                .notEmpty().withMessage("Count can't be empty").bail()
                .isNumeric().withMessage("Count must be a number"),
            body('staffId').exists().withMessage("Id is required").bail()
                .notEmpty().withMessage("Id can't be empty").bail(),
            body('stage')
                .exists().withMessage("Stage is required").bail()
                .isIn(['Booked', 'Ongoing', 'Cancelled', 'Pending', 'Completed', 'Credit']).withMessage("Invalid Stage").bail(),
            body('from')
                .optional()
                .notEmpty().withMessage("From can't be empty")
                .isDate({ format: "dd-mm-yyyy", delimiters: ["-"], strictMode: true }).withMessage("from must to be Date Format").bail()
                .custom((value, { req }) => {
                    let date = value.split("-");
                    date = new Date(Date.UTC(date[2], date[1] - 1, date[0]));
                    if (isNaN(new Date(date))) throw new Error('Invalid from date');
                    return true
                }),
            body('to')
                .optional()
                .notEmpty().withMessage("To can't be empty")
                .isDate({ format: "dd-mm-yyyy", delimiters: ["-"], strictMode: true }).withMessage("To must to be Date Format").bail()
                .custom((value, { req }) => {
                    let date = value.split("-");
                    date = new Date(Date.UTC(date[2], date[1] - 1, date[0]));
                    if (isNaN(new Date(date))) throw new Error('Invalid To date');
                    return true
                })
        ]
    }

    this.dashboard = () => {
        return [
            body('chosen').exists().withMessage('chosen is not exist').bail()
                .isString().withMessage('chosen must to be String').bail()
                .isIn(['today', 'month', 'week', 'year', 'customize']).withMessage("Chosen is invalid").bail(),
            body('from').optional()
                .notEmpty().withMessage(" date can't be empty").bail()
                .custom(value => {
                    if (new Date(value) === "Invalid Date") {
                        throw new Error("Invalid date")
                    }
                    return true
                }).bail(),
            body('to').optional()
                .notEmpty().withMessage(" date can't be empty").bail()
                .custom(value => {
                    if (new Date(value) === "Invalid Date") {
                        throw new Error("Invalid date")
                    }
                    return true
                }).bail()
        ]
    }

    this.revenue = () => {
        return (
            param('pageNo')
                .exists().withMessage("Page no is required").bail()
                .notEmpty().withMessage("Page no can't be empty").bail()
                .isNumeric().withMessage("Page no must be a number"),
            query('count')
                .exists().withMessage("Count is required").bail()
                .notEmpty().withMessage("Count can't be empty").bail()
                .isNumeric().withMessage("Count must be a number"),
            body('filter')
                .exists().withMessage("filter is required").bail()
                .notEmpty().withMessage("filter can't be empty").bail()
                .isBoolean().withMessage("filter is reqired").bail()
                .isIn(['Month', 'Year', 'Customize']).withMessage("Filter is wrong").bail(),
            body('date').optional()
                .notEmpty().withMessage(" date can't be empty").bail()
                .custom(value => {
                    if (new Date(value) === "Invalid Date") {
                        throw new Error("Invalid date")
                    }
                    return true
                }).bail(),
            body('from').optional()
                .notEmpty().withMessage(" date can't be empty").bail()
                .custom(value => {
                    if (new Date(value) === "Invalid Date") {
                        throw new Error("Invalid date")
                    }
                    return true
                }).bail(),
            body('to').optional()
                .notEmpty().withMessage(" date can't be empty").bail()
                .custom(value => {
                    if (new Date(value) === "Invalid Date") {
                        throw new Error("Invalid date")
                    }
                    return true
                }).bail()
        )
    }
    // ============================================Customer Panel======================================================

    this.createCustomer = () => {
        return [
            body('name').exists().withMessage('name is not exist').bail()
                .isString().withMessage('name must to be String').bail()
                .trim().not().isEmpty().withMessage('name must not to be empty').bail()?.toLowerCase(),
            body('phone').exists().withMessage('phone is not exist').bail()
                .isString().withMessage('phone must to be String').bail()
                .trim().not().isEmpty().withMessage('phone must not to be empty').bail()
                .matches(/^[0-9]{10}/).withMessage('phone is need a mixed character and number'),
        ]
    };
    this.getCustomerDetails = () => {
        return [
            param("pageNo")
                .exists().withMessage("Page Number is required").bail()
                .isNumeric().withMessage("Page Number must be Numeric"),
            body('custStatus')
                .optional()
                .isIn(['Waiting', 'Rejected', 'Accepted']).withMessage("Invalid status").bail()
        ]
    };
    this.acceptCustomer = () => {
        return [
            param("customerId").exists().withMessage("Customer ID is required").bail()
                .isString().withMessage("Customer ID must be string").bail()
        ]
    };
    this.custIdCheck = () => {
        return [
            param("customerId").exists().withMessage("Customer ID is required").bail()
                .isString().withMessage("Customer ID must be string").bail()
        ]
    };
    this.updateProfile = () => {
        return [
            param("customerId").exists().withMessage("Customer ID is required").bail()
                .isString().withMessage("Customer ID must be string").bail(),
            body("name").optional().bail()
                .trim().notEmpty({ ignore_whitespace: true }).withMessage("Name should not be empty").bail()
                .toLowerCase().isString().withMessage("Invalid Name").bail()
                .isAlpha("en-US", { ignore: "\s" }).withMessage("Invalid Name").bail()
                .isLength({ min: 2, max: 30 }).withMessage("Invalid Name").bail(),
            body('cust_type')
                .exists().withMessage("Customer type is required")
                .trim().notEmpty({ ignore_whitespace: true }).withMessage("Customer Type should not be empty").bail()
                .isIn(['Online', 'Offline']).withMessage("Invalid input for customer type"),
            body('dob').exists().withMessage("dob field is required").bail()
                .custom(value => {
                    let date = value.split("-");
                    date = new Date(Date.UTC(date[2], date[1] - 1, date[0]));
                    if (isNaN(new Date(date))) throw new Error('Invalid DOB');
                    if (new Date(new Date().setFullYear(new Date().getFullYear() - 18)) >= new Date(date)) {
                        return true
                    }
                    throw new Error("You are not eligible")
                }),
            body('email').exists().withMessage("Email field is required").bail()
                .isString().withMessage('email must to be String').bail()
                .trim().not().isEmpty().withMessage('email must not to be empty').bail()?.toLowerCase()
                .isEmail().withMessage('email must to be email format').bail(),
            body('mobile_1').optional().bail()
                .isString().withMessage('phone must to be String').bail()
                .trim().not().isEmpty().withMessage('phone must not to be empty').bail()
                .matches(/^[0-9]{10}/).withMessage('phone is need a mixed character and number'),
            body('add1_line_1')
                .exists().withMessage("Line 1 is required").bail()
                .notEmpty().withMessage("Line 1 can;t be empty").bail()
                .isString().withMessage("Line 1 can;t be empty").bail().toLowerCase(),
            body('add1_line_2')
                .exists().withMessage("Line 2 is required").bail()
                .notEmpty().withMessage("Line 2 can;t be empty").bail()
                .isString().withMessage("Line 2 can;t be empty").bail().toLowerCase(),
            body('add1_area')
                .exists().withMessage("area is required").bail()
                .notEmpty().withMessage("area can;t be empty").bail()
                .isString().withMessage("area can;t be empty").bail().toLowerCase(),
            body('add1_city')
                .exists().withMessage("city is required").bail()
                .notEmpty().withMessage("city  can;t be empty").bail()
                .isString().withMessage("city can;t be empty").bail().toLowerCase(),
            body('add1_state')
                .exists().withMessage("state  is required").bail()
                .notEmpty().withMessage("state  can;t be empty").bail()
                .isString().withMessage("state  can;t be empty").bail().toLowerCase(),
            body('add1_country')
                .exists().withMessage("country is required").bail()
                .notEmpty().withMessage("country  can;t be empty").bail()
                .isString().withMessage("country  can;t be empty").bail().toLowerCase(),
            body('add1_pincode')
                .exists().withMessage("pincode is required").bail()
                .notEmpty().withMessage("pincode can;t be empty").bail()
                .isString().withMessage("pincode can;t be empty").bail(),
            body('add2_line_1')
                .exists().withMessage("Line 1 is required").bail()
                .notEmpty().withMessage("Line 1 can;t be empty").bail()
                .isString().withMessage("Line 1 can;t be empty").bail().toLowerCase(),
            body('add2_line_2')
                .exists().withMessage("Line 2 is required").bail()
                .notEmpty().withMessage("Line 2 can;t be empty").bail()
                .isString().withMessage("Line 2 can;t be empty").bail().toLowerCase(),
            body('add2_area')
                .exists().withMessage("area is required").bail()
                .notEmpty().withMessage("area can;t be empty").bail()
                .isString().withMessage("area can;t be empty").bail().toLowerCase(),
            body('add2_city')
                .exists().withMessage("city is required").bail()
                .notEmpty().withMessage("city  can;t be empty").bail()
                .isString().withMessage("city can;t be empty").bail().toLowerCase(),
            body('add2_state')
                .exists().withMessage("state  is required").bail()
                .notEmpty().withMessage("state  can;t be empty").bail()
                .isString().withMessage("state  can;t be empty").bail().toLowerCase(),
            body('add2_country')
                .exists().withMessage("country is required").bail()
                .notEmpty().withMessage("country  can;t be empty").bail()
                .isString().withMessage("country  can;t be empty").bail().toLowerCase(),
            body('add2_pincode')
                .exists().withMessage("pincode is required").bail()
                .notEmpty().withMessage("pincode can;t be empty").bail()
                .isString().withMessage("pincode can;t be empty").bail(),
        ]
    }
    this.dlVerify = () => {
        return [
            param('customerId').exists().withMessage("Customer ID is required").bail()
                .isString().withMessage("Customer ID must be string").bail(),
            body('dl')
                .exists().withMessage("Driving License field is required").bail()
                .notEmpty({ ignore_whitespace: true }).withMessage("Driving License should not be empty").bail()
                .isString().withMessage("Invalid Driving License").bail(),
            body("dob").optional()
                .notEmpty({ ignore_whitespace: true }).withMessage("Driving license Valid date should not be empty").bail(),
        ]
    }
    this.updateDl = () => {
        return [
            param('customerId')
                .exists().withMessage("Customer ID is required").bail()
                .isString().withMessage("Customer ID must be string").bail(),
            body("dl").optional()
                .notEmpty({ ignore_whitespace: true }).withMessage("Driving license should not be empty").bail()
                .isString().withMessage("DL must be a string"),
            body("dob").optional()
                .notEmpty({ ignore_whitespace: true }).withMessage("Driving license Valid date should not be empty").bail(),
            body("dl_date")
                .optional()
                .notEmpty({ ignore_whitespace: true }).withMessage("Driving license Valid date should not be empty").bail(),
            body("dlStatus").optional()
                .notEmpty({ ignore_whitespace: true }).withMessage("Driving license Status should not be empty").bail()
                .isBoolean().withMessage("DL status must be a boolean").bail()
                .custom(value => value === "0" || value === "1").withMessage("Invalid status")
        ]
    };
    this.sendAadharOtp = () => {
        return [
            param('customerId')
                .exists().withMessage("Customer ID is required").bail()
                .isString().withMessage("Customer ID must be string").bail(),
            body('aadhaar')
                .exists().withMessage("Aadhar Number is required").bail()
                .notEmpty({ ignore_whitespace: true }).withMessage("Aadhar number should not be empty").bail()
                .isLength({ min: 12, max: 12 }).withMessage("Aadhar number isn't valid")
        ]
    }
    this.verifyAadharOtp = () => {
        return [
            param('customerId')
                .exists().withMessage("Customer ID is required").bail()
                .isString().withMessage("Customer ID must be string").bail(),
            body("aadhaar")
                .exists().withMessage("Aadhar is required").bail()
                .notEmpty({ ignore_whitespace: true }).withMessage("Aadhar number should not be empty").bail()
                .isLength({ min: 12, max: 12 }).withMessage("Aadhar number isn't valid"),
            body('otp')
                .exists().withMessage("OTP field is required").bail()
                .notEmpty({ ignore_whitespace: true }).withMessage("OTP should not be empty").bail()
                .isLength({ min: 6, max: 6 }).withMessage("OTP must be 6 digit"),
            body('reference_id')
                .exists().withMessage("Reference ID field is required").bail()
                .notEmpty({ ignore_whitespace: true }).withMessage("Reference ID should not be empty").bail(),
            body('decentroId')
                .exists().withMessage("Decentro ID field is required").bail()
                .notEmpty({ ignore_whitespace: true }).withMessage("Decentro ID should not be empty").bail()
        ]
    }
    this.updateAadhaar = () => {
        return [
            param('customerId')
                .exists().withMessage("Customer ID is required").bail()
                .isString().withMessage("Customer ID must be string").bail(),
            body("aadhaar")
                .optional()
                .notEmpty({ ignore_whitespace: true }).withMessage("Aadhar number should not be empty").bail()
                .isLength({ min: 12, max: 12 }).withMessage("Aadhar number isn't valid"),
            body("aadhaarStatus").exists().withMessage("Aadhar status is required").bail()
                .notEmpty({ ignore_whitespace: true }).withMessage("Driving license Status should not be empty").bail()
                .isBoolean().withMessage("DL status must be a boolean").bail()
                .custom(value => value === "0" || value === "1").withMessage("Invalid status")
        ]
    }
    this.updateProof = () => {
        return [
            param('customerId')
                .exists().withMessage("Customer ID is required").bail()
                .isString().withMessage("Customer ID must be string").bail(),
            body("proof")
                .exists().withMessage("Proof Value is required").bail()
                .notEmpty({ ignore_whitespace: true }).withMessage("Proof Value should not be empty").bail(),
        ]
    };
    this.verifyPassport = () => {
        return [
            param('customerId')
                .exists().withMessage("Customer ID is required").bail()
                .isString().withMessage("Customer ID must be string").bail(),
            body("passport")
                .exists().withMessage("Passport field is required").bail()
                .notEmpty({ ignore_whitespace: true }).withMessage("Passport should not be empty").bail(),
            body("passportName")
                .exists().withMessage("Passport Name is required").bail()
                .notEmpty({ ignore_whitespace: true }).withMessage("Passport Name should not be empty").bail(),
            body("passportDate")
                .exists().withMessage("Passport Date is required").bail()
                .notEmpty({ ignore_whitespace: true }).withMessage("Passport Date should not be empty").bail(),
            body("dob").optional()
                .notEmpty({ ignore_whitespace: true }).withMessage("Driving license Valid date should not be empty").bail(),
        ]
    }
    this.updatePassport = () => {
        return [
            param('customerId')
                .exists().withMessage("Customer ID is required").bail()
                .isString().withMessage("Customer ID must be string").bail(),
            body('passport')
                .optional()
                .notEmpty({ ignore_whitespace: true }).withMessage("Passport should not be empty").bail(),
            body("passportDate")
                .optional()
                .notEmpty({ ignore_whitespace: true }).withMessage("Passport Date should not be empty").bail(),
            body("passportName")
                .optional()
                .notEmpty({ ignore_whitespace: true }).withMessage("Passport Name should not be empty").bail(),
            body("passportStatus").exists().withMessage("Passport status is required").bail()
                .isBoolean().withMessage("Aadhaar status must be boolean"),
            body("dob").optional()
                .notEmpty({ ignore_whitespace: true }).withMessage("Driving license Valid date should not be empty").bail(),
        ]
    }
    this.verifyVoter = () => {
        return [
            body("voterId")
                .exists().withMessage("Voter ID field is required").bail()
                .notEmpty({ ignore_whitespace: true }).withMessage("Voter ID should not be empty").bail()
                .isString().withMessage("Voter ID must be string").bail()
        ]
    }
    this.updateVoter = () => {
        return [
            param('customerId')
                .exists().withMessage("Customer ID is required").bail()
                .isString().withMessage("Customer ID must be string").bail(),
            body("voterId")
                .optional()
                .notEmpty({ ignore_whitespace: true }).withMessage("Voter ID should not be empty").bail()
                .isString().withMessage("Voter ID must be string").bail(),
            body("voterStatus").exists().withMessage("Voter status is required").bail()
        ]
    }
    this.reasonCheck = () => {
        return [
            param("customerId").exists().withMessage("Customer ID is required").bail()
                .isString().withMessage("Customer ID must be string").bail(),
            body('reason').exists().withMessage("Reason is required").bail()
                .isString().withMessage("Reason must be string").bail()
                .notEmpty().withMessage("Reason shouldn't be empty")
        ]
    }
    this.list = () => {
        return [
            body('search')
                .optional()
                .isString().withMessage("Search must be a string").bail(),
            body('createdId')
                .optional()
                .isString().withMessage("createdId must be a string").bail(),
            body('carId')
                .optional()
                .isString().withMessage("carId must be a string").bail(),
            body('customerId')
                .optional()
                .isString().withMessage("carId must be a string").bail(),
            body('leadMode')
                .optional()
                .isString().withMessage("leadMode must be a string").bail(),
            body('leadAttendedBy')
                .optional()
                .isString().withMessage("leadAttendedBy must be a string").bail(),
            body('deliveryBy')
                .optional()
                .isString().withMessage("deliveryBy must be a string").bail(),
            body('pickupBy')
                .optional()
                .isString().withMessage("pickupBy must be a string").bail(),
            body('status')
                .optional()
                .isArray({ min: 1 }).withMessage("Status must be an array").bail(),
            body('status.*')
                .isString().withMessage("status must be a string").bail()
                .isIn(['Ongoing', 'Completed', 'Cancelled', 'Booked', 'Pending']).bail(),
            body('from').optional().bail()
                .isDate({ format: "dd-mm-yyyy", delimiters: ["-"], strictMode: true }).withMessage("from must to be Date Format").bail()
                .custom((value, { req }) => {
                    let date = value.split("-");
                    date = new Date(Date.UTC(date[2], date[1] - 1, date[0]));
                    if (isNaN(new Date(date))) throw new Error('Invalid from date');
                    if (!req?.body?.to) { throw new Error("to date is required") }
                    return true
                }),
            body('to').optional().bail()
                .isDate({ format: "dd-mm-yyyy", delimiters: ["-"], strictMode: true }).withMessage("to must to be Date Format").bail()
                .custom((value, { req }) => {
                    let date = value.split("-");
                    date = new Date(Date.UTC(date[2], date[1] - 1, date[0]));
                    if (isNaN(new Date(date))) throw new Error('Invalid to date');
                    if (!req?.body?.from) { throw new Error("from date is required") }
                    return true
                }),
            body('deliveryFrom').optional().bail()
                .isDate({ format: "dd-mm-yyyy", delimiters: ["-"], strictMode: true }).withMessage("from must to be Date Format").bail()
                .custom((value, { req }) => {
                    let date = value.split("-");
                    date = new Date(Date.UTC(date[2], date[1] - 1, date[0]));
                    if (isNaN(new Date(date))) throw new Error('Invalid from date');
                    if (!req?.body?.deliveryTo) { throw new Error("to date is required") }
                    return true
                }),
            body('deliveryTo').optional().bail()
                .isDate({ format: "dd-mm-yyyy", delimiters: ["-"], strictMode: true }).withMessage("to must to be Date Format").bail()
                .custom((value, { req }) => {
                    let date = value.split("-");
                    date = new Date(Date.UTC(date[2], date[1] - 1, date[0]));
                    if (isNaN(new Date(date))) throw new Error('Invalid to date');
                    if (!req?.body?.deliveryFrom) { throw new Error("from date is required") }
                    return true
                }),
            body('pickupFrom').optional().bail()
                .isDate({ format: "dd-mm-yyyy", delimiters: ["-"], strictMode: true }).withMessage("from must to be Date Format").bail()
                .custom((value, { req }) => {
                    let date = value.split("-");
                    date = new Date(Date.UTC(date[2], date[1] - 1, date[0]));
                    if (isNaN(new Date(date))) throw new Error('Invalid from date');
                    if (!req?.body?.pickupTo) { throw new Error("to date is required") }
                    return true
                }),
            body('pickupTo').optional().bail()
                .isDate({ format: "dd-mm-yyyy", delimiters: ["-"], strictMode: true }).withMessage("to must to be Date Format").bail()
                .custom((value, { req }) => {
                    let date = value.split("-");
                    date = new Date(Date.UTC(date[2], date[1] - 1, date[0]));
                    if (isNaN(new Date(date))) throw new Error('Invalid to date');
                    if (!req?.body?.pickupFrom) { throw new Error("from date is required") }
                    return true
                }),
            body("sort").optional().bail()
                .isBoolean().withMessage("sort is must to be boolean value").bail()
                .custom(sort => sort === true || sort === false).withMessage('sort must to be true or false')
                .custom(async (value, { req }) => {
                    if (!req?.body?.sortBy) throw new Error("sortBy is required");
                    return true;
                }),
            body("sortBy").optional().bail(),
            body('booking')
                .optional()
                .isString().withMessage("Booking id must be string").bail(),
            body('remarks')
                .optional()
                .isString().withMessage("Booking id must be string").bail()
                .isIn(['Good', 'Bad']).withMessage("Invalid remarks").bail(),
        ]
    }
    this.customerList = () => {
        return [
            body('status').optional().bail()
                .isString().withMessage("status must be a string").bail()
                .isIn(["Verified", "Partially Verified", "Unverified"]).withMessage("status is invalid").bail(),
            body('search').optional().bail()
                .notEmpty().withMessage("search can;t be empty").bail()
                .isString().withMessage("search can;t be empty").bail().toLowerCase(),
            body('createdId').optional().bail()
                .notEmpty().withMessage("createdId can;t be empty").bail()
                .isString().withMessage("createdId can;t be empty").bail(),
            body('custType').optional().bail()
                .isString().withMessage("custType must be a string").bail()
                .isIn(["local", "nri", "foreigner"]).withMessage("custType is invalid").bail(),
            body('type').optional().bail()
                .isString().withMessage("type must be a string").bail()
                .isIn(["Online", "Offline"]).withMessage("type is invalid").bail(),
            body('from').optional().bail()
                .isDate({ format: "dd-mm-yyyy", delimiters: ["-"], strictMode: true }).withMessage("from must to be Date Format").bail()
                .custom((value, { req }) => {
                    let date = value.split("-");
                    date = new Date(Date.UTC(date[2], date[1] - 1, date[0]));
                    if (isNaN(new Date(date))) throw new Error('Invalid from date');
                    if (!req?.body?.to) { throw new Error("to date is required") }
                    return true
                }),
            body('to').optional().bail()
                .isDate({ format: "dd-mm-yyyy", delimiters: ["-"], strictMode: true }).withMessage("to must to be Date Format").bail()
                .custom((value, { req }) => {
                    let date = value.split("-");
                    date = new Date(Date.UTC(date[2], date[1] - 1, date[0]));
                    if (isNaN(new Date(date))) throw new Error('Invalid to date');
                    if (!req?.body?.from) { throw new Error("from date is required") }
                    return true
                }),
            body("custStatus").optional().bail()
                .isBoolean().withMessage("custStatus is must to be boolean value").bail()
                .custom(sort => sort === true || sort === false).withMessage('custStatus must to be true or false'),
            body("sort").optional().bail()
                .isBoolean().withMessage("sort is must to be boolean value").bail()
                .custom(sort => sort === true || sort === false).withMessage('sort must to be true or false')
                .custom(async (value, { req }) => {
                    if (!req?.body?.sortBy) throw new Error("sortBy is required");
                    return true;
                }),
            body("sortBy").optional().bail()
                .isIn(["firstName", "customerId", "createdAt", "status"]).withMessage('Invalid sortBy').bail(),
        ]
    }

    this.changeVehicecond = () => {
        return [
            param('bookingId')
                .exists().withMessage("Booking ID is required").bail()
                .isString().withMessage("Booking ID must be string").bail(),
            body('carId')
                .exists().withMessage("Car ID is required").bail()
                .notEmpty({ ignore_whitespace: true }).withMessage("Car ID should not be empty").bail()
                .custom(async (value, { req }) => {
                    const car = await Car?.findOne({ "id": value }, { "_id": 0, "__v": 0 }).lean();
                    if (!car?.status) {
                        throw new Error("Car is deactive")
                    } else if (car) {
                        req['car'] = car
                        return true
                    }
                    throw new Error("car not found");
                })
        ]
    };
    this.carSearch = () => {
        return [
            param('bookingId')
                .exists().withMessage("Booking ID is required").bail()
                .isString().withMessage("Booking ID must be string").bail()
        ]
    };
    this.changStatuscond = () => {
        return [
            param('bookingId')
                .exists().withMessage("Booking ID is required").bail()
                .isString().withMessage("Booking ID must be string").bail(),
            body('status')
                .exists().withMessage("status is required").bail()
                .notEmpty({ ignore_whitespace: true }).withMessage("Status should not be empty").bail()
                .isIn(['Booked', 'Ongoing', 'Pending', 'Completed', 'Cancelled']).withMessage("Invalid Status")
        ]
    }
}

module.exports = new Validate()