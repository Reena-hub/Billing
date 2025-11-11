const multer = require("multer");
const { validationResult } = require("express-validator");
const Responder = require("./Responder");
const Config = require("./Config");
const Admin = require("../Database/Admin");
const Subadmin = require("../Database/Subadmin");
const Utils = require("./Utils");

function Middleware() {

    this.multerTest = (err, req, res, next) => {
        if (err instanceof multer.MulterError) {
            return Responder.sendFailureMessage(res, err.message);
        }
        return next(err);
    };
    this.checkCustomer = (req, res, next) => {
        if (req?.query?.secret_key === Config?.CUSTOMER_SECRET_KEY) {
            return next();
        } else {
            return Responder?.sendFailureMessage(res, "Unauthorized Access", 401)
        }
    };
    this.checkError = (req, res, next) => {
        let hasErrors = validationResult(req);
        if (!hasErrors.isEmpty()) {
            return Responder.sendFailureMessage(res, "" + hasErrors.errors[0].msg);
        } else {
            return next()
        }
    };
    this.checkSubadminUser = async (req, res, next) => {
        let token = req?.headers?.authorization?.split(" ")[1];
        if (token === undefined) {
            return Responder.sendFailureMessage(res, "Unauthorized Access", 401);
        } else {
            const checkAdmin = await Subadmin.findOne({ token }, { "_id": 0, "__v": 0 }).lean()
            if (checkAdmin?.id) {
                req['ourUserId'] = checkAdmin?.id;
                return next()
            } else {
                return Responder.sendFailureMessage(res, "Unauthorized Access", 401);
            }
        }
    };
    /***************************  User verification **********************/
    this.checkUser = async (req, res, next) => {
        try {
            let checkToken = await Utils.checkToken(req, res);
            if (checkToken?.success) { return next(); }
            else { return Responder.sendFailureMessage(res, checkToken?.msg ?? "Unauthorized Access", 401); }
        } catch (error) {
            return Responder.sendFailureMessage(res, "Something went wrong!");
        }
    };
};
module.exports = new Middleware();