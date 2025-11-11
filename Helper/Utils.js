const Config = require("./Config");
const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const axios = require('axios');
const shortid = require('shortid');
const cloudinary = require('cloudinary').v2
const streamifier = require('streamifier');
const ejs = require("ejs");
cloudinary.config({
    cloud_name: Config?.CLOUDINARY?.CLOUD_NAME,
    api_key: Config?.CLOUDINARY?.API_KEY,
    api_secret: Config?.CLOUDINARY?.API_SECRET,
})
const admin = require("../Database/Admin");
const subadmin = require("../Database/Subadmin");
const AWS = require("aws-sdk");
const OTPCollection = require("../Database/OTP");
const Customer = require("../Database/Customer");
const Booking = require("../Database/Booking");

AWS.config.update({
    accessKeyId: Config?.AWS?.AWS_ACCESS_KEY_ID,
    secretAccessKey: Config?.AWS?.AWS_SECRET_ACCESS_KEY,
    region: "ap-south-1",
});

const ses = new AWS.SES({ apiVersion: "2010-12-01" });

function Utils() {
    this.createHashPwd = (input) => {
        return crypto.createHash("md5").update(input).digest("hex");
    };
    this.sendMobileOTP = async (number, template) => {
        try {
            const sms = await axios.post(
                `${Config?.URL?.SMS_URL}${Config?.KEY?.SMS}/SMS/${number}/AUTOGEN/${template}`,
                {}
            );
            if (sms?.data?.Status === "Success") {
                return { msg: "OTP sent successfully", success: true };
            } else {
                return { msg: "Invalid Phone number", success: false };
            }
        } catch (error) {
            return { msg: "try after some time", success: false }
        }
    };
    this.verifyMobileOTP = async (mobile, otp) => {
        try {
            const sms = await axios.get(`${Config?.URL?.SMS_URL}${Config?.KEY?.SMS}/SMS/VERIFY3/${mobile}/${otp}`);
            if (sms?.data?.Status === "Success") {
                return { msg: "OTP is verified", success: true };
            } else {
                return { msg: "Invalid Mobile OTP", success: false };
            }
        } catch (error) {
            return { msg: "try after some time", success: false }
        }
    };

    this.verifyWhatsappOtp = async (phone, otp) => {
        try {
            const verify = await OTPCollection.findOne({ type: "phone", userId: phone }).lean();
            if (verify) {
                if (Number(verify.otp) === Number(otp)) {
                    return { success: true, msg: "Verified" };
                } else {
                    return { success: false, msg: "Invalid OTP" };
                }
            } else {
                return { success: false, msg: "OTP expired or not found" };
            }
        } catch (error) {
            return { success: false, msg: error.message };
        }
    };
    this.sendWhatsappTemplateOtp = async (phone) => {
        try {
            const otpPin = Math.floor(100000 + Math.random() * 900000).toString();
            const otp = await OTPCollection?.create({ type: "phone", userId: phone, otp: otpPin })
            if (otp) {
                const response = await axios.post(Config?.URL?.WHATSAPP_URL,
                    {
                        messaging_product: "whatsapp",
                        to: phone,
                        type: "template",
                        template: {
                            name: "otp_message",
                            language: {
                                code: "en"
                            },
                            components: [
                                {
                                    type: "body",
                                    parameters: [
                                        {
                                            type: "text",
                                            text: otpPin
                                        }
                                    ]
                                },
                                {
                                    type: "button",
                                    sub_type: "url",
                                    index: 0,
                                    parameters: [
                                        {
                                            type: "text",
                                            text: otpPin
                                        }
                                    ]
                                }
                            ]
                        }
                    },
                    {
                        headers: {
                            Authorization: `Bearer ${Config?.KEY?.WHATSAPP_KEY}`,
                            "Content-Type": "application/json"
                        }
                    }
                );
                return { success: true, data: response.data };
            } else {
                return { success: false, msg: "Failed to store OTP" };
            }
        } catch (error) {
            return { success: false, msg: error.response?.data || error.message };
        }
    };
    this.getShortId = () => {
        return shortid.generate();
    };
    this.isEmptyObject = (obj) => {
        return !Object.keys(obj).length;
    };
    this.getRandomNumber = () => {
        return Math.floor(10000 + Math.random() * 90000);
    };
    this.checkStatus = async (customerData) => {
        try {
            if (customerData?.customerId) {
                let mobileStatus = customerData?.custType === "local" ? (customerData?.phone?.length ? customerData?.phone?.filter((phone) => phone?.status)?.length >= 3 : false) : (customerData?.phone?.length ? customerData?.phone?.filter((phone) => phone?.status)?.length >= 2 : false)
                let kycStatus = customerData?.kyc?.length ? customerData?.kyc?.filter((element) => (element?.type === "aadhaar" && element?.status) || (element?.type === "dl" && element?.status) || (element?.type === "passport" && element?.status))?.length >= 3 : false
                let status = mobileStatus && kycStatus ? "Verified" : (mobileStatus || kycStatus ? "Partially Verified" : "Unverified")
                await Customer?.updateOne({ customerId: customerData?.customerId }, { status, ...(status === "Verified" ? { type: "Online" } : {}) })
                return { error: false, status }
            } else {
                return { error: true, message: "Customer data not found", status: "Unverified" }
            }
        } catch (err) {
            return { error: true, message: "Something went wrong", status: "Unverified" }
        }
    }
    this.getDashboardCounts = async (chosen, from, to) => {
        try {
            const now = new Date();
            let start, end;
            switch (chosen) {
                case 'today':
                    start = new Date(now.setHours(0, 0, 0, 0));
                    end = new Date(now.setHours(23, 59, 59, 999));
                    break;
                case 'week':
                    const weekStart = new Date();
                    weekStart.setDate(now.getDate() - now.getDay());
                    start = new Date(weekStart.setHours(0, 0, 0, 0));
                    const weekEnd = new Date();
                    weekEnd.setDate(now.getDate() - now.getDay() + 6);
                    end = new Date(weekEnd.setHours(23, 59, 59, 999));
                    break;
                case 'month':
                    start = new Date(now.getFullYear(), now.getMonth(), 1);
                    end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
                    break;
                case 'year':
                    start = new Date(now.getFullYear(), 0, 1);
                    end = new Date(now.getFullYear(), 11, 31, 23, 59, 59, 999);
                    break;
                case 'customize':
                    if (!from || !to) throw new Error('Custom range requires "from" and "to" dates');
                    start = new Date(new Date(from).setHours(0, 0, 0, 0));
                    end = new Date(new Date(to).setHours(23, 59, 59, 999));
                    break;
                default:
                    throw new Error('Invalid chosen value');
            }
            const dateFilter = { createdAt: { $gte: start, $lte: end } };
            const [
                customer,
                booking,
                collectionAgg,
                delivery,
                pickup,
                cancelled,
                pending,
                verified,
                unverified,
                partial
            ] = await Promise.all([
                Customer.countDocuments(dateFilter),
                Booking.countDocuments(dateFilter),
                Booking.aggregate([
                    { $match: dateFilter },
                    { $group: { _id: null, total: { $sum: '$totalCostCollected' } } }
                ]),
                Booking.countDocuments({ ...dateFilter, status: 'Ongoing' }),
                Booking.countDocuments({ ...dateFilter, status: 'Completed' }),
                Booking.countDocuments({ ...dateFilter, status: 'Cancelled' }),
                Booking.countDocuments({ ...dateFilter, status: 'Pending' }),
                Customer.countDocuments({ ...dateFilter, status: 'Verified' }),
                Customer.countDocuments({ ...dateFilter, status: 'Unverified' }),
                Customer.countDocuments({ ...dateFilter, status: 'Partially Verified' })
            ]);
            return {
                data: {
                    customer,
                    booking,
                    collection: collectionAgg[0]?.total || 0,
                    delivery,
                    pickup,
                    cancelled,
                    pending,
                    verified,
                    unverified,
                    partial
                }, success: true, message: "Count"
            };
        } catch (err) {
            return { data: {}, success: "false", message: "Something went wrong" }
        }
    };


    //======================================= Clouinary Utils =======================================

    this.uploadFiles = async (file) => {
        try {
            const uploadPromise = new Promise((result, reject) => {
                let cld_upload_stream = cloudinary.uploader.upload_stream({ folder: file?.folderName, public_id: file?.fileName }, (error, value) => {
                    if (error) {
                        return result({ status: false, msg: error })
                    } else {
                        return result({ status: true, url: value.secure_url })
                    }
                });
                return streamifier.createReadStream(file?.source).pipe(cld_upload_stream);
            })
            return await uploadPromise
        } catch (error) {
            return { status: false, msg: "Something went wrong!" }
        }
    };
    this.destroyFiles = async (file) => {
        try {
            const uploadPromise = await new Promise((result, reject) => {
                cloudinary.uploader
                    .destroy(file)
                    .then((value) => {
                        result(value);
                    })
                    .catch((err) => {
                        result(err);
                    });
            });
            return uploadPromise;
        } catch (error) {
            return error
        }
    };

    /******************************************* Email **********************************************/
    this.sendEmailOtp = async (data, email, template) => {
        try {
            const msgData = { user: { verification_code: data.code, name: data.name } };
            const html = await ejs.renderFile(template, msgData);
            const params = {
                Source: Config?.EMAIL?.EMAIL_ID,
                Destination: { ToAddresses: [email] },
                Message: {
                    Subject: { Data: "OTP Verification" },
                    Body: { Html: { Data: html } },
                },
            };
            const result = await ses.sendEmail(params).promise();
            return { success: true, msg: "Email sent successfully" };
        } catch (error) {
            return { success: false, msg: error.message };
        }
    };
    this.verifyEmail = async (data) => {
        try {
            const email = await OTPCollection.findOne({
                userId: data?.userId?.toLowerCase(),
                type: "email"
            }).lean();
            if (email) {
                if (email?.otp === data?.otp) {
                    return { success: true, msg: "verified" };
                } else {
                    return { success: false, msg: "Invalid Email Otp" };
                }
            } else {
                return { success: false, msg: "Invalid request for email" };
            }
        } catch (error) {
            return { success: false, msg: error };
        }
    };
    //======================================= Customer Panel =======================================

    this.createCustomer = async (data) => {
        try {
            const response = await axios.post(`${Config?.CUSTOMER_URL}create?secret_key=${Config?.ADMIN_SECRET_KEY}`, data)
            if (response?.data?.success) {
                return { error: false, message: response?.data?.message, data: response?.data?.data?.cust_id }
            } else {
                return { error: true, message: response?.data?.message || "Error" }
            }
        } catch (err) {
            return { error: true, message: "Something went wrong" }
        }
    };
    this.testCustomer = async (phone) => {
        try {
            const response = await axios.post(`${Config?.CUSTOMER_URL}customer/number?secret_key=${Config?.ADMIN_SECRET_KEY}`, {
                "mobile_1": phone
            })
            if (response?.data?.success) {
                return { success: true, message: response?.data?.message }
            } else {
                return { success: false, message: response?.data?.message || "Error" }
            }
        } catch (err) {
            return { error: true, message: "Something went wrong" }
        }
    };

    /**************************** User Authentication check and verification **************/

    this.generateAuthToken = function (userId, time) {
        try {
            let token = jwt?.sign(
                {
                    iss: userId?.toString(),
                    time: time?.toString(),
                },
                Config?.ACCESS_TOKEN
            );
            return { success: true, token: token };
        } catch (error) {
            return { msg: "Something went wrong!", success: false }
        }
    };
    this.checkToken = async (req, res, next) => {
        try {
            let token = req?.headers?.authorization?.split(" ")[1];
            if (token) {
                return jwt.verify(token, Config?.ACCESS_TOKEN, async (err, decode) => {
                    if (decode) {
                        if (req.baseUrl.split('/')[1] === "admin") {
                            const checkUser = await admin.findOne({ "token": decode?.iss }, "-_id -__v -password -token").lean()
                            if (checkUser) { req["ourUserId"] = checkUser?.adminId; req["user"] = checkUser; return { success: true } }
                            else { return { msg: "Unauthorized Access", success: false } }
                        } else if (req.baseUrl.split('/')[1] === "subadmin") {
                            const checkStaff = await subadmin.findOne({ "token": decode?.iss }, "-_id -__v -password -token").lean()
                            if (!checkStaff?.status) { return { msg: "contect support", success: false } }
                            if (checkStaff) { req["ourUserId"] = checkStaff?.id; req["user"] = checkStaff; return { success: true } }
                            else { return { msg: "Unauthorized Access", success: false } }
                        } else {
                            const checkUser = await admin.findOne({ "token": decode?.iss }, "-_id -__v -password -token").lean();
                            if (checkUser) {
                                req["ourUserId"] = checkUser?.adminId; req["user"] = checkUser; return { success: true }
                            } else {
                                const checkStaff = await subadmin.findOne({ "token": decode?.iss }, "-_id -__v -password -token").lean()
                                if (!checkStaff?.status) { return { msg: "contect support", success: false } }
                                if (checkStaff) { req["ourUserId"] = checkStaff?.id; req["user"] = checkStaff; return { success: true } }
                                else { return { msg: "Unauthorized Access", success: false } }
                            }
                        }
                    } else {
                        return { msg: "Unauthorized Access", success: false }
                    }
                });
            } else {
                return { msg: "Unauthorized Access", success: false }
            }
        } catch (error) {
            return { msg: "Something went wrong!", success: false }
        }
    };
    this.convertUTCDate = (date) => {
        try {
            if (date === undefined || date === null || date.trim() === "" || date === "-") return false;
            const convert = date.split("-");
            return new Date(Date.UTC(convert[2], convert[1] - 1, convert[0]));
        } catch (error) {
            return { msg: "Something went wrong!", success: false }
        }
    };
    this.convertUTCEndDate = (date) => {
        try {
            if (date === undefined || date === null || date.trim() === "" || date === "-") return false;
            const convert = date.split("-");
            return new Date(Date.UTC(convert[2], convert[1] - 1, convert[0], 23, 59, 59, 999));
        } catch (error) {
            return { msg: "Something went wrong!", success: false }
        }
    };
    //======================================= KYC Utils =======================================

    this.aadharOtp = async (aadharNo) => {
        try {
            const referenceId = this.getShortId() + this.getRandomNumber();
            const aadharData = await axios.post(
                `${Config?.DECENTRO?.DECENTRO_URL}/v2/kyc/aadhaar/otp`,
                {
                    reference_id: referenceId,
                    consent: true,
                    purpose: "for aadhar account verification",
                    aadhaar_number: `${aadharNo}`,
                },
                {
                    headers: {
                        client_id: Config?.DECENTRO?.DECENTRO_CLIENT_ID,
                        client_secret: Config?.DECENTRO?.DECENTRO_CLIENT_SECRET,
                        module_secret: Config?.DECENTRO?.DECENTRO_MODULE_SECRET,
                        "Content-Type": "application/json",
                    },
                }
            );
            const data = aadharData?.data;
            if (data?.status === "SUCCESS") {
                const aadhaarVerify = {
                    reference_id: referenceId,
                    mobileNumber: data?.last3DigitsOfLinkedMobileNumber,
                    decentroTxnId: data?.decentroTxnId,
                };
                return { success: true, msg: "Otp Sended to register mobile number", data: aadhaarVerify };
            } else {
                if (data?.message === "UIDAI responded with an unexpected response. Please try again.") {
                    return { success: false, msg: "Try After Some Time" };
                } else {
                    return { success: false, msg: "Invalid Aadhar No" };
                }
            }
        } catch (error) {
            return { success: false, msg: "Try After Some Time" };
        }
    };
    this.aadharVerify = async (data) => {
        try {
            const aadharVerify = await axios.post(
                `${Config?.DECENTRO?.DECENTRO_URL}/v2/kyc/aadhaar/otp/validate`,
                {
                    "reference_id": data?.reference_id,
                    "consent": true,
                    "purpose": "for aadhar account verification",
                    "initiation_transaction_id": data?.decentroTxnId,
                    "otp": `${data?.otp}`,
                    "share_code": "1111",
                    "generate_pdf": true,
                    "generate_xml": true,
                },
                {
                    headers: {
                        client_id: Config?.DECENTRO?.DECENTRO_CLIENT_ID,
                        client_secret: Config?.DECENTRO?.DECENTRO_CLIENT_SECRET,
                        module_secret: Config?.DECENTRO?.DECENTRO_MODULE_SECRET,
                        "Content-Type": "application/json",
                    },
                }
            );
            const aadharData = aadharVerify?.data;
            if (aadharData?.status === "SUCCESS") {
                return { success: true, msg: "Aadhaar Verification Completed.", data: aadharData };
            } else {
                return { success: false, msg: "Invalid Otp" };
            }
        } catch (error) {
            return { success: false, msg: "Try After Some Time" };
        }
    };
    this.rcBookCheck = async (rcNumber) => {
        try {
            const reference_id = this.getShortId() + this.getRandomNumber();
            const rcData = await axios.post(
                `${Config?.DECENTRO?.DECENTRO_URL}/kyc/public_registry/validate`,
                {
                    reference_id: reference_id,
                    document_type: "RC",
                    id_number: rcNumber,
                    consent: "Y",
                    consent_purpose: "For insurance purposes only",
                },
                {
                    headers: {
                        client_id: Config?.DECENTRO?.DECENTRO_CLIENT_ID,
                        client_secret: Config?.DECENTRO?.DECENTRO_CLIENT_SECRET,
                        module_secret: Config?.DECENTRO?.DECENTRO_MODULE_SECRET,
                        "Content-Type": "application/json",
                    },
                }
            );
            if (rcData?.data?.kycStatus === "SUCCESS") {
                return { success: true, data: rcData?.data?.kycResult };
            } else {
                return { success: false };
            }
        } catch (error) {
            return { success: false };
        }
    };
    this.dlValidation = async (driving_license, dob) => {
        try {
            const reference_id = this.getShortId() + this.getRandomNumber();
            const dlData = await axios.post(
                `${Config?.DECENTRO?.DECENTRO_URL}/kyc/public_registry/validate`,
                {
                    reference_id: reference_id,
                    "document_type": "DRIVING_LICENSE",
                    "id_number": driving_license,
                    "dob": dob,
                    consent: "Y",
                    consent_purpose: "For insurance purposes only",
                },
                {
                    headers: {
                        client_id: Config?.DECENTRO?.DECENTRO_CLIENT_ID,
                        client_secret: Config?.DECENTRO?.DECENTRO_CLIENT_SECRET,
                        module_secret: Config?.DECENTRO?.DECENTRO_MODULE_SECRET,
                        "Content-Type": "application/json",
                    },
                }
            );
            if (dlData?.data?.status === "SUCCESS") {
                if (dlData?.data?.kycStatus === "SUCCESS") {
                    return { success: true, data: dlData?.data?.kycResult };
                } else {
                    if (dlData?.data?.responseKey === "error_kyc_check_failed") {
                        return { success: false, msg: "Try after some time" };
                    } else {
                        return { success: false, msg: "Check Details" };
                    }
                }
            } else {
                return { success: false, msg: "Invalid DL Information" };
            }
        } catch (error) {
            return { success: false, msg: "Try After Some Time" }
        }
    };
    this.aadharLink = async (id, aadharNo, customerId) => {
        try {
            const referenceId = this.getShortId() + this.getRandomNumber();
            const response = await axios.post(
                `${Config?.DECENTRO?.DECENTRO_URL}/v2/common/uistream/session`,
                {
                    reference_id: referenceId,
                    consent: true,
                    purpose: "To perform KYC of the user",
                    uistream: "AADHAAR",
                    callback_url: `https://webapp.madrasselfdrivecars.com/webhook/aadhar/${id}/${customerId}/${aadharNo}`,
                    redirect_url: `https://www.madrasselfdrivecars.com/`
                },
                {
                    headers: {
                        client_id: Config?.DECENTRO?.DECENTRO_CLIENT_ID,
                        client_secret: Config?.DECENTRO?.DECENTRO_CLIENT_SECRET,
                        module_secret: Config?.DECENTRO?.DECENTRO_MODULE_SECRET,
                        "Content-Type": "application/json",
                    }
                }
            );
            if (response) {
                return { success: true, data: response.data };
            } else {
                return { success: false };
            }
        } catch (error) {
            return { success: false };
        }
    }
    this.secaadharLink = async (id, aadharNo, customerId) => {
        try {
            const referenceId = this.getShortId() + this.getRandomNumber();
            const response = await axios.post(
                `${Config?.DECENTRO?.DECENTRO_URL}/v2/common/uistream/session`,
                {
                    reference_id: referenceId,
                    consent: true,
                    purpose: "To perform KYC of the user",
                    uistream: "AADHAAR",
                    callback_url: `https://webapp.madrasselfdrivecars.com/webhook/secaadhar/${id}/${customerId}/${aadharNo}`,
                    redirect_url: `https://www.madrasselfdrivecars.com/`
                },
                {
                    headers: {
                        client_id: Config?.DECENTRO?.DECENTRO_CLIENT_ID,
                        client_secret: Config?.DECENTRO?.DECENTRO_CLIENT_SECRET,
                        module_secret: Config?.DECENTRO?.DECENTRO_MODULE_SECRET,
                        "Content-Type": "application/json",
                    }
                }
            );
            if (response) {
                return { success: true, data: response.data };
            } else {
                return { success: false };
            }
        } catch (error) {
            return { success: false };
        }
    }
    this.panVerify = async (pan) => {
        try {
            const reference_id = this.getShortId() + this.getRandomNumber();
            const panData = await axios.post(
                `${Config?.DECENTRO?.DECENTRO_URL}/kyc/public_registry/validate`,
                {
                    reference_id: reference_id,
                    document_type: "PAN",
                    id_number: pan,
                    consent: "Y",
                    consent_purpose: "For bank account purpose only",
                },
                {
                    headers: {
                        client_id: Config?.DECENTRO?.DECENTRO_CLIENT_ID,
                        client_secret: Config?.DECENTRO?.DECENTRO_CLIENT_SECRET,
                        module_secret: Config?.DECENTRO?.DECENTRO_MODULE_SECRET,
                        "Content-Type": "application/json",
                    },
                }
            );
            if (panData?.data?.kycStatus === "SUCCESS") {
                return { success: true, data: panData?.data?.kycResult };
            } else {
                return { success: false, msg: "Invalid Pan No" };
            }
        } catch (error) {
            return { success: false, msg: "Try After Some Time" };
        }
    };
    this.voterIdVerify = async (voterId) => {
        try {
            const reference_id = this.getShortId() + this.getRandomNumber();
            const voterData = await axios.post(
                `${Config?.DECENTRO?.DECENTRO_URL}/kyc/public_registry/validate`,
                {
                    reference_id: reference_id,
                    document_type: "VOTER_ID",
                    id_number: voterId,
                    consent: "Y",
                    consent_purpose: "For verification purposes only",
                },
                {
                    headers: {
                        client_id: Config?.DECENTRO?.DECENTRO_CLIENT_ID,
                        client_secret: Config?.DECENTRO?.DECENTRO_CLIENT_SECRET,
                        module_secret: Config?.DECENTRO?.DECENTRO_MODULE_SECRET,
                        "Content-Type": "application/json",
                    },
                }
            );
            if (voterData?.data?.kycStatus === "SUCCESS") {
                return { success: true, data: voterData?.data?.kycResult };
            } else {
                return { success: false, msg: "Voter Id Not Verified" };
            }
        } catch (error) {
            return { success: false, msg: "Invalid Voter Id" }
        }
    };
    this.passportVerify = async (data) => {
        try {
            const reference_id = this.getShortId() + this.getRandomNumber();
            const passportData = await axios.post(`${Config?.DECENTRO?.DECENTRO_URL}/kyc/public_registry/validate`,
                {
                    reference_id: reference_id,
                    document_type: "PASSPORT",
                    id_number: data?.passportNo,
                    name: data?.name,
                    dob: data?.dob,
                    consent: "Y",
                    consent_purpose: "For verification purposes only",
                },
                {
                    headers: {
                        client_id: Config?.DECENTRO?.DECENTRO_CLIENT_ID,
                        client_secret: Config?.DECENTRO?.DECENTRO_CLIENT_SECRET,
                        module_secret: Config?.DECENTRO?.DECENTRO_MODULE_SECRET,
                        "Content-Type": "application/json",
                    },
                }
            );
            if (passportData?.data?.kycStatus === "SUCCESS") {
                return { success: true, data: passportData?.data?.kycResult };
            } else {
                return { success: false, msg: "Passport is not valid" };
            }
        } catch (error) {
            return { success: false, msg: "Invalid Passport Details" }
        }
    };


    this.checkNumber = async (data) => {
        try {
            const getDetail = await axios.post(
                `${Config?.CUSTOMER_URL}customer/number?secret_key=${Config?.ADMIN_SECRET_KEY}`,
                data,
                {
                    headers: {
                        'secret_key': Config?.CUSTOMER_SECRET_KEY
                    }
                }
            );
            return { success: true, message: getDetail?.data?.message, data: getDetail?.data?.data }
        } catch (error) {
            return { success: false, message: "Something Went Wrong" };
        }
    };
    this.getDetails = async (pageNo, data) => {
        try {
            const getDetail = await axios.post(
                `${Config?.CUSTOMER_URL}customer/list/${pageNo}?secret_key=${Config?.ADMIN_SECRET_KEY}`,
                { ...(data ? { cust_status: data } : {}) },
                {
                    headers: {
                        'secret_key': Config?.CUSTOMER_SECRET_KEY
                    }
                }
            );
            if (getDetail?.data?.success) {
                return { success: true, message: getDetail?.data?.message, data: getDetail?.data?.data }
            } else {
                return { success: false, message: getDetail?.data?.message, data: null }
            }
        } catch (error) {
            return { success: false, message: "Something Went Wrong" };
        }
    };
    this.updateStatus = async (custId, verifiedBy) => {
        try {
            const getDetail = await axios.patch(
                `${Config?.CUSTOMER_URL}status-change/${custId}?secret_key=${Config?.ADMIN_SECRET_KEY}`,
                { verifiedBy: verifiedBy },
                {
                    headers: {
                        'secret_key': Config?.CUSTOMER_SECRET_KEY
                    }
                }
            );
            if (getDetail?.data?.success) {
                return { success: true, message: getDetail?.data?.message, data: getDetail?.data?.data }
            } else {
                return { success: false, message: getDetail?.data?.message, data: null }
            }
        } catch (error) {
            return { success: false, message: "Something Went Wrong" };
        }
    };
    this.getCustomerDetail = async (cust_id) => {
        try {
            const getDetail = await axios.get(
                `${Config?.CUSTOMER_URL}details/${cust_id}?secret_key=${Config?.ADMIN_SECRET_KEY}`,
                {
                    headers: {
                        'secret_key': Config?.CUSTOMER_SECRET_KEY
                    }
                }
            );
            if (getDetail?.data?.success) {
                return { success: true, message: getDetail?.data?.message, data: getDetail?.data?.data };
            } else {
                return { success: false, message: getDetail?.data?.message, data: null };
            }
        } catch (error) {
            return { success: false, message: "Something Went Wrong" };
        }
    };
    this.updateProfile = async (cust_id, formData) => {
        try {
            const options = await axios.patch(
                `${Config?.CUSTOMER_URL}update/${cust_id}?secret_key=${Config?.ADMIN_SECRET_KEY}`,
                formData,
                {
                    headers: {
                        'secret_key': Config?.CUSTOMER_SECRET_KEY,
                        'Content-Type': 'application/form-data',
                        ...formData?.getHeaders()
                    }
                }
            );
            if (options?.data?.success) {
                return { success: true, message: options?.data?.message };
            } else {
                return { success: false, message: options?.data?.message };
            }
        } catch (error) {
            return { success: false, message: "Something Went Wrong" };
        }
    };
    this.dlVerify = async (cust_id, formData) => {
        try {
            const options = await axios.post(
                `${Config?.CUSTOMER_URL}dl/verify/${cust_id}?secret_key=${Config?.ADMIN_SECRET_KEY}`,
                formData,
                {
                    headers: {
                        'secret_key': Config?.CUSTOMER_SECRET_KEY,
                        'Content-Type': 'application/form-data',
                        ...formData?.getHeaders()
                    }
                }
            );
            if (options?.data?.success) {
                return { success: true, message: options?.data?.message, data: options?.data?.data };
            } else {
                return { success: false, message: options?.data?.message }
            }
        } catch (error) {
            return { success: false, message: "Something Went Wrong" };
        }
    };
    this.updateDl = async (cust_id, formData) => {
        try {
            const options = await axios.patch(
                `${Config?.CUSTOMER_URL}dl/update/${cust_id}?secret_key=${Config?.ADMIN_SECRET_KEY}`,
                formData,
                {
                    headers: {
                        'secret_key': Config?.CUSTOMER_SECRET_KEY,
                        'Content-Type': 'application/form-data',
                        ...formData?.getHeaders()
                    }
                }
            );
            if (options?.data?.success) {
                return { success: true, message: options?.data?.message, data: options?.data?.data };
            } else {
                return { success: false, message: options?.data?.message };
            }
        } catch (error) {
            return { success: false, message: "Something Went Wrong" };
        }
    };
    this.aadhaarSendOtp = async (cust_id, aadhaar) => {
        try {
            const options = await axios.post(
                `${Config?.CUSTOMER_URL}aadhaar/send/otp/${cust_id}?secret_key=${Config?.ADMIN_SECRET_KEY}`,
                {
                    aadhaar: aadhaar
                },
                {
                    headers: {
                        'Content-Type': 'application/json'
                    }
                }
            );
            if (options?.data?.success) {
                return { success: true, message: options?.data?.message, data: options?.data?.data }
            } else {
                return { success: false, message: options?.data?.message, data: null }
            }
        } catch (error) {
            return { success: false, message: "Something Went Wrong" };
        }
    };
    this.verifyAadharOtp = async (cust_id, formData) => {
        try {
            const options = await axios.post(
                `${Config?.CUSTOMER_URL}aadhaar/verify/otp/${cust_id}?secret_key=${Config?.ADMIN_SECRET_KEY}`,
                formData,
                {
                    headers: {
                        'secret_key': Config?.CUSTOMER_SECRET_KEY,
                        'Content-Type': 'application/form-data',
                        ...formData?.getHeaders()
                    }
                }
            );
            if (options?.data?.success) {
                return { success: false, message: options?.data?.message, data: options?.data?.data }
            } else {
                return { success: true, message: options?.data?.message, data: null }
            }
        } catch (error) {
            return { success: false, message: "Something Went Wrong" };
        }
    };
    this.updateAadhaar = async (cust_id, formData) => {
        try {
            const options = await axios.patch(
                `${Config?.CUSTOMER_URL}aadhaar/update/${cust_id}?secret_key=${Config?.ADMIN_SECRET_KEY}`,
                formData,
                {
                    headers: {
                        'secret_key': Config?.CUSTOMER_SECRET_KEY,
                        'Content-Type': 'application/form-data',
                        ...formData?.getHeaders()
                    }
                }
            );
            if (options?.data?.success) {
                return { success: true, message: options?.data?.message, data: options?.data?.data }
            } else {
                return { success: false, message: options?.data?.message, data: null }
            }
        } catch (error) {
            return { success: false, message: "Something Went Wrong" };
        }
    };
    this.updateProof = async (cust_id, proof) => {
        try {
            const options = await axios.patch(
                `${Config?.CUSTOMER_URL}proof/update/${cust_id}?secret_key=${Config?.ADMIN_SECRET_KEY}`,
                {
                    proof: proof
                },
                {
                    headers: {
                        'Content-Type': 'application/json'
                    }
                }
            );
            if (options?.data?.success) {
                return { success: true, message: options?.data?.message }
            } else {
                return { success: false, message: options?.data?.message }
            }
        } catch (error) {
            return { success: false, message: "Something Went Wrong" };
        }
    };
    this.passportVerifyCust = async (cust_id, formData) => {
        try {
            const options = await axios.post(
                `${Config?.CUSTOMER_URL}passport/verify/${cust_id}?secret_key=${Config?.ADMIN_SECRET_KEY}`,
                formData,
                {
                    headers: {
                        'secret_key': Config?.CUSTOMER_SECRET_KEY,
                        'Content-Type': 'application/form-data',
                        ...formData?.getHeaders()
                    }
                }
            );
            if (options?.data?.success) {
                return { success: true, message: options?.data?.message, data: options?.data?.data }
            } else {
                return { success: false, message: options?.data?.message, data: null }
            }
        } catch (error) {
            return { success: false, message: "Something Went Wrong" };
        }
    };
    this.updatePassport = async (cust_id, formData) => {
        try {
            const options = await axios.patch(
                `${Config?.CUSTOMER_URL}passport/update/${cust_id}?secret_key=${Config?.ADMIN_SECRET_KEY}`,
                formData,
                {
                    headers: {
                        'secret_key': Config?.CUSTOMER_SECRET_KEY,
                        'Content-Type': 'application/form-data',
                        ...formData?.getHeaders()
                    }
                }
            );
            if (options?.data?.success) {
                return { success: true, message: options?.data?.message, data: options?.data?.data }
            } else {
                return { success: false, message: options?.data?.message, data: null }
            }
        } catch (error) {
            return { success: false, message: "Something Went Wrong" };
        }
    };
    this.verifyVoter = async (cust_id, formData) => {
        try {
            const options = await axios.post(
                `${Config?.CUSTOMER_URL}voter/verify/${cust_id}?secret_key=${Config?.ADMIN_SECRET_KEY}`,
                formData,
                {
                    headers: {
                        'secret_key': Config?.CUSTOMER_SECRET_KEY,
                        'Content-Type': 'application/form-data',
                        ...formData?.getHeaders()
                    }
                }
            );
            if (options?.data?.success) {
                return { success: true, message: options?.data?.message, data: options?.data?.data }
            } else {
                return { success: false, message: options?.data?.message, data: null }
            }
        } catch (error) {
            return { success: false, message: "Something Went Wrong" };
        }
    };
    this.updateVoter = async (cust_id, formData) => {
        try {
            const options = await axios.patch(
                `${Config?.CUSTOMER_URL}voter/update/${cust_id}?secret_key=${Config?.ADMIN_SECRET_KEY}`,
                formData,
                {
                    headers: {
                        'secret_key': Config?.CUSTOMER_SECRET_KEY,
                        'Content-Type': 'application/form-data',
                        ...formData?.getHeaders()
                    }
                }
            );
            if (options?.data?.success) {
                return { success: true, message: options?.data?.message, data: options?.data?.data }
            } else {
                return { success: false, message: options?.data?.message, data: null }
            }
        } catch (error) {
            return { success: false, message: "Something Went Wrong" };
        }
    };
    this.updateCustStatus = async (res, reason, cust_id) => {
        try {
            const options = await axios.post(
                `${Config?.CUSTOMER_URL}cust-status/update/${cust_id}?secret_key=${Config?.ADMIN_SECRET_KEY}`,
                { reason: reason },
                {
                    headers: {
                        'Content-Type': 'application/json'
                    }
                }
            );
            if (options?.data?.success) {
                return { success: true, message: options?.data?.message }
            } else {
                return { success: false, message: options?.data?.message }
            }
        } catch (error) {
            return { success: false, message: "Something Went Wrong" };
        }
    };
    this.getRejectedDetails = async (res, pageNo, data) => {
        try {
            const options = await axios.get(
                `${Config?.CUSTOMER_URL}/customer/list/${pageNo}?secret_key=${Config?.ADMIN_SECRET_KEY}`,
                data,
                {
                    headers: {
                        'Content-Type': 'application/json'
                    }
                }
            );
            if (options?.data?.success) {
                return { success: true, message: options?.data?.message, data: options?.data?.data }
            } else {
                return { success: false, message: options?.data?.message, data: null }
            }
        } catch (error) {
            return { success: false, message: "Something Went Wrong" };
        }
    };

    this.otherKycImageUpload = async (customerId, data, files) => {
        try {
            const {
                dl_photo = [],
                dl_back_photo = [],
                aadhaar_photo = [],
                aadhaar_back_photo = [],
                passport_photo = [],
                passport_photo_1 = [],
                passport_photo_2 = []
            } = files || {};
            const valuedFiles = [
                ...dl_photo,
                ...dl_back_photo,
                ...aadhaar_photo,
                ...aadhaar_back_photo,
                ...passport_photo,
                ...passport_photo_1,
                ...passport_photo_2
            ].filter(Boolean);
            const updatedData = [...data];
            const indexes = {
                dl_photo: 0,
                dl_back_photo: 1,
                aadhaar_photo: 0,
                aadhaar_back_photo: 1,
                passport_photo: 0,
                passport_photo_1: 1,
                passport_photo_2: 2
            };

            for (const val of valuedFiles) {
                const fieldName = val?.fieldname;
                const type = fieldName?.split("_")[0];
                const index = indexes[fieldName];
                const fileBuffer = val?.buffer;
                const custUrl = await this.uploadFiles({
                    fileName: "Customer",
                    folderName: `${type}/${customerId?.toUpperCase()}/Photo`,
                    source: fileBuffer
                });
                if (custUrl?.url) {
                    let kycItem = updatedData.find(item => item?.type === type);
                    if (!kycItem) {
                        kycItem = { type, id: "", photo: [] };
                        updatedData.push(kycItem);
                    }
                    if (!Array.isArray(kycItem.photo)) {
                        kycItem.photo = [];
                    }
                    if (index > 0) {
                        for (let i = 0; i < index; i++) {
                            kycItem.photo[i] = kycItem.photo[i] || "";
                        }
                    }
                    kycItem.photo[index] = custUrl.url;
                }
            }
            return { success: true, data: updatedData };
        } catch (error) {
            return { success: false, message: "Something went wrong during image upload" };
        }
    };

};

module.exports = new Utils()