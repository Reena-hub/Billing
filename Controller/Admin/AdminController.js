const Admin = require('../../Database/Admin');
const Utils = require('../../Helper/Utils');
const Responder = require("../../Helper/Responder");
const Config = require('../../Helper/Config');
const Subadmin = require('../../Database/Subadmin');
const Lead = require('../../Database/Lead');
const Booking = require('../../Database/Booking');
const DBOperations = require('../../Helper/DBOperations');
const Customer = require('../../Database/Customer');
const uniqid = require('uniqid');
const FormData = require('form-data');
const moment = require('moment')
const Count = require('../../Database/Count');
const Car = require('../../Database/Car');

function Controller() {
    // ============================================Admin-Auth======================================================

    this.signUp = async (req, res) => {
        try {
            const data = req.body
            const token = uniqid()
            const findData = await Admin.findOne({ $or: [{ email: data?.email }, { phone: data?.phone }] }).lean();
            if (!findData) {
                const kongUser = Utils?.generateAuthToken(token, new Date().getTime())
                if (kongUser?.success) {
                    const newUser = await Admin.create({ adminId: Utils?.getShortId(), token: token, name: data?.name, phone: data?.phone, email: data?.email.toLowerCase(), password: Utils?.createHashPwd(data?.password) })
                    if (newUser) {
                        return Responder.sendSuccessData(res, "Account created", kongUser?.token);
                    } else {
                        return Responder.sendFailureMessage(res, "Failed to Add Admin");
                    }
                } else {
                    return Responder.sendFailureMessage(res, "User Authentication Failed");
                }
            } else {
                if (findData?.email === data?.email) {
                    return Responder.sendFailureMessage(res, "Email already exist");
                } else {
                    return Responder.sendFailureMessage(res, "Phone no already exist");
                }
            }
        } catch (error) {
            return Responder.sendFailureMessage(res, "Something Went Wrong");
        }
    };
    this.signInOtp = async (req, res) => {
        try {
            const data = req.body
            const findData = await Admin.findOne({ "email": data?.email }, { "_id": 0, "__v": 0 }).lean();
            if (findData) {
                if (findData?.password === Utils?.createHashPwd(data?.password)) {
                    const otpSend = await Utils.sendMobileOTP(Number(findData?.phone), Config?.TEMPLATE?.SMS?.ADMIN?.OTP);
                    if (otpSend?.success) {
                        return Responder.sendSuccessMessage(res, otpSend?.msg);
                    } else {
                        return Responder.sendFailureMessage(res, otpSend?.msg);
                    }
                } else {
                    return Responder.sendFailureMessage(res, "Incorrect Password");
                }
            } else {
                return Responder.sendFailureMessage(res, "email is not found");
            }
        } catch (error) {
            return Responder.sendFailureMessage(res, "Something Went Wrong");
        }

    };
    this.signInVerify = async (req, res) => {
        try {
            const data = req.body
            const token = uniqid()
            const findData = await Admin.findOne({ email: data?.email }).lean();
            if (findData) {
                if (findData?.password === Utils?.createHashPwd(data?.password)) {
                    const phoneVerify = await Utils.verifyMobileOTP(Number(findData?.phone), data?.otp);
                    if (phoneVerify?.success) {
                        const newToken = Utils?.generateAuthToken(token, new Date().getTime())
                        if (newToken?.success) {
                            const updateAdmin = await Admin?.updateOne({ adminId: findData?.adminId }, { token: token })
                            if (updateAdmin?.modifiedCount) {
                                return Responder.sendSuccessData(res, "Login Successfull", newToken?.token);
                            } else {
                                return Responder?.sendFailureMessage(res, "Unable to login")
                            }
                        } else {
                            return Responder.sendFailureMessage(res, newToken?.message || "Something went wrong!");
                        }
                    } else {
                        return Responder.sendFailureMessage(res, phoneVerify?.msg || "Invalid OTP");
                    }
                } else {
                    return Responder.sendFailureMessage(res, "Incorrect Password");
                }
            } else {
                return Responder.sendFailureMessage(res, "Invalid Email Id");
            }
        } catch (error) {
            return Responder.sendFailureMessage(res, "Something Went Wrong");
        }

    };
    this.logout = async (req, res) => {
        try {
            const updateAdmin = await Admin?.updateOne({ "adminId": req.ourUserId }, { "token": "" })
            if (updateAdmin?.modifiedCount) {
                return Responder.sendSuccessMessage(res, "Successfully Logout");
            } else {
                return Responder?.sendFailureMessage(res, "Unable to logout")
            }
        } catch (error) {
            return Responder.sendFailureMessage(res, "Something Went Wrong");
        }

    };
    this.admindDetails = async (req, res) => {
        try {
            return Responder.sendSuccessData(res, "Details", req?.user)
        } catch (error) {
            return Responder.sendFailureMessage(res, "Something Went Wrong");
        }
    };

    // ============================================Sub-Admin======================================================

    this.subadminSignUp = async (req, res) => {
        try {
            const data = req.body;
            const findData = await Subadmin.findOne({ phone: data?.phone }).lean();
            if (!findData) {
                const id = Utils?.getShortId()
                const createdData = await DBOperations?.CreateOperation({
                    userId: req?.ourUserId,
                    collection: Subadmin,
                    document: { documentName: "id", documentId: id },
                    previousData: { msg: "Register Subadmin" },
                    currentData: {
                        createdId: req.ourUserId,
                        id, name: data?.name, phone: data?.phone, password: Utils?.createHashPwd(data?.password), email: data?.email
                    }
                })
                if (createdData?.status) {
                    return Responder?.sendSuccessMessage(res, "Subadmin Created Successfully")
                } else {
                    return Responder?.sendFailureMessage(res, "Unable to Create Subadmin")
                }
            } else {
                return Responder.sendFailureMessage(res, "Phone no already exist");

            }
        } catch (error) {
            return Responder.sendFailureMessage(res, "Something Went Wrong");
        }
    };
    this.updateStatus = async (req, res) => {
        try {
            const status = req?.query?.status;
            const id = req?.params?.id
            const operationData = {
                userId: req?.ourUserId,
                collection: Subadmin,
                document: { documentName: "id", documentId: id },
                previousData: {
                    msg: "Status Update",
                    data: {
                        status: req?.subadmin?.status
                    }
                },
                currentData: { status: status === "true" }
            }
            const updateDoc = await DBOperations?.UpdateOperation(operationData)
            if (updateDoc?.status) {
                return Responder.sendSuccessMessage(res, "Status Update Successfully");
            } else {
                return Responder.sendFailureMessage(res, "Already upto date")
            }
        } catch (error) {
            return Responder?.sendFailureMessage(res, "Something went wrong")
        }
    };
    this.updatePassword = async (req, res) => {
        try {
            const password = req?.body?.password;
            const id = req?.params?.id
            const operationData = {
                userId: req?.ourUserId,
                collection: Subadmin,
                document: { documentName: "id", documentId: id },
                previousData: {
                    msg: "Password Update",
                    data: {
                        status: req?.subadmin?.password
                    }
                },
                currentData: { password: Utils?.createHashPwd(password) }
            }
            const updateDoc = await DBOperations?.UpdateOperation(operationData)
            if (updateDoc?.status) {
                return Responder.sendSuccessMessage(res, "Password Update Successfully");
            } else {
                return Responder.sendFailureMessage(res, "Already upto date")
            }

        } catch (error) {
            return Responder?.sendFailureMessage(res, "Something went wrong")
        }
    };
    this.subadminList = async (req, res) => {
        try {
            const data = req?.body;
            const pageNo = Number(req?.params?.pageNo);
            const count = Number(req?.query?.count);
            const search = {
                ...(data?.status === true || data?.status === false ? { status: data?.status } : {}),
                ...(data?.searchValue ? { $or: [{ id: { $regex: data?.searchValue?.toString(), $options: 'i' } }, { name: { $regex: data?.searchValue?.toString(), $options: 'i' } }, { email: { $regex: data?.searchValue?.toString(), $options: 'i' } }, { phone: { $regex: (data?.searchValue)?.toString(), $options: 'i' } }] } : {})
            }
            const sortStage = {
                status: -1,
                ...(req?.body?.sortBy === "name" ? { name: req?.body?.sort ? -1 : 1 } : {}),
                ...(req?.body?.sortBy === "id" ? { id: req?.body?.sort ? -1 : 1 } : {}),
                ...(req?.body?.sortBy === "createdAt" ? { createdAt: req?.body?.sort ? -1 : 1 } : {}),
            };
            const subadmin = await Subadmin?.find(search, { "_id": 0, "__v": 0 }).sort(sortStage).skip(pageNo * count).limit(count + 1).lean()
            if (subadmin?.length) {
                return Responder?.sendSuccessData(res, "Subadmin list", { privious: Boolean(pageNo), result: subadmin?.slice(0, 10), next: subadmin?.length > count })
            } else {
                return Responder?.sendFailureMessage(res, "No data found")
            }
        } catch (err) {
            return Responder?.sendFailureMessage(res, "Something went wrong")
        }
    };
    this.subadminDetail = async (req, res) => {
        try {
            return Responder?.sendSuccessData(res, "Data", req?.subadmin)
        } catch (err) {
            return Responder?.sendFailureMessage(res, "Something went wrong")
        }
    };
    this.updateSubadmin = async (req, res) => {
        try {
            const data = req.body;
            const id = req?.params?.id
            const findData = await Subadmin.findOne({ id: { $nin: [id] }, $or: [{ phone: data?.phone }, { email: data?.email }] }).lean();
            if (!findData) {
                const operationData = {
                    userId: req?.ourUserId,
                    collection: Subadmin,
                    document: { documentName: "id", documentId: id },
                    previousData: {
                        msg: "Update Subadmin",
                        data: {
                            ...(data?.name !== req?.subadmin?.name ? { name: req?.subadmin?.name } : {}),
                            ...(data?.phone !== req?.subadmin?.phone ? { phone: req?.subadmin?.phone } : {}),
                            ...(data?.email !== req?.subadmin?.email ? { email: req?.subadmin?.email } : {}),
                        }
                    },
                    currentData: {
                        name: data?.name || req?.subadmin?.name,
                        phone: data?.phone || req?.subadmin?.phone,
                        email: data?.email || req?.subadmin?.email
                    }
                }
                const updateDoc = await DBOperations?.UpdateOperation(operationData)
                if (updateDoc?.status) {
                    return Responder?.sendSuccessMessage(res, "Subadmin Updated Successfully")
                } else {
                    return Responder?.sendFailureMessage(res, "Unable to Create Subadmin")
                }
            } else {
                if (findData?.email === data?.email) {
                    return Responder.sendFailureMessage(res, "Email ID already exist");
                } else {
                    return Responder.sendFailureMessage(res, "Phone no already exist");
                }
            }
        } catch (error) {
            return Responder.sendFailureMessage(res, "Something Went Wrong");
        }
    }
    this.getLeadList = async (req, res) => {
        try {
            const lead = await Lead?.find({}, { "_id": 0, "__v": 0 }).lean();
            if (lead?.length) {
                return Responder?.sendSuccessData(res, "Subadmin list", lead)
            } else {
                return Responder?.sendFailureMessage(res, "No data found")
            }
        } catch (err) {
            return Responder?.sendFailureMessage(res, "Something went wrong")
        }
    };
    this.updateLead = async (req, res) => {
        try {
            const leadId = req?.params?.id
            const lead = await Lead?.findOne({ leadId }, { "_id": 0 }).lean()
            if (lead) {
                const operationData = {
                    userId: req?.ourUserId,
                    collection: Lead,
                    document: { documentName: "leadId", documentId: leadId },
                    previousData: {
                        msg: "Lead Status Update",
                        data: {
                            status: lead?.status
                        }
                    },
                    currentData: { status: req?.query?.status === "true" }
                }
                const updateDoc = await DBOperations?.UpdateOperation(operationData)
                if (updateDoc?.status) {
                    return Responder.sendSuccessMessage(res, "Status Update Successfully");
                } else {
                    return Responder.sendFailureMessage(res, "Already upto date")
                }
            } else {
                const createdData = await DBOperations?.CreateOperation({
                    userId: req?.ourUserId,
                    collection: Lead,
                    document: { documentName: "leadId", documentId: leadId },
                    previousData: { msg: "Register Lead" },
                    currentData: {
                        createdId: req?.ourUserId,
                        leadId,
                        name: req?.subadmin?.name
                    }
                })
                if (createdData?.status) {
                    return Responder?.sendSuccessMessage(res, "Subadmin Created Successfully")
                } else {
                    return Responder?.sendFailureMessage(res, "Unable to Create Subadmin")
                }
            }
        } catch (err) {
            return Responder?.sendFailureMessage(res, "Something went wrong")
        }
    };
    this.report = async (req, res) => {
        try {
            const id = req?.params?.id;
            let date = req?.body?.month ? new Date(req.body.month) : new Date();
            const firstDay = new Date(date.getFullYear(), date.getMonth(), 1);
            const lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 1);
            const filter = { createdBy: id, createdAt: { $gte: firstDay, $lt: lastDay } }
            const [customer, completed, pending, cancelled, amountBooking] = await Promise.all([
                Customer.countDocuments({ createdId: id, createdAt: { $gte: firstDay, $lt: lastDay } }),
                Booking.countDocuments({ ...filter, status: "Completed" }),
                Booking.countDocuments({ ...filter, status: "Pending" }),
                Booking.countDocuments({ ...filter, status: "Cancelled" }),
                Booking.find({ ...filter, status: "Completed" }, { totalCostCollected: 1 }).lean()
            ]);
            const amount = amountBooking?.reduce((sum, b) => { return sum + (Number(b.totalCostCollected) || 0); }, 0);
            return Responder.sendSuccessData(res, "Count", { customer, pending, completed, cancelled, amount });
        } catch (err) {
            return Responder.sendFailureMessage(res, "Something went wrong");
        }
    };
    this.updatePhone = async (req, res) => {
        try {
            const phone = req?.body?.phone;
            const id = req?.params?.id
            const operationData = {
                userId: req?.ourUserId,
                collection: Subadmin,
                document: { documentName: "id", documentId: id },
                previousData: {
                    msg: "Phone Update",
                    data: {
                        phone: req?.subadmin?.phone
                    }
                },
                currentData: { phone: phone }
            }
            const updateDoc = await DBOperations?.UpdateOperation(operationData)
            if (updateDoc?.status) {
                return Responder.sendSuccessMessage(res, "Phone Number Update Successfully");
            } else {
                return Responder.sendFailureMessage(res, "Already upto date")
            }
        } catch (error) {
            return Responder?.sendFailureMessage(res, "Something went wrong")
        }
    };
    this.filterReport = async (req, res) => {
        try {
            const data = req?.body;
            let dateFilter = {};
            if (data?.from) {
                const fromDate = Utils.convertUTCDate(data.from);
                const toDate = data?.to
                    ? Utils.convertUTCEndDate(data.to)
                    : Utils.convertUTCEndDate(data.from);
                dateFilter.createdAt = { $gte: fromDate, $lt: toDate };
            }
            const result = await Booking.aggregate([
                { $match: { ...dateFilter } },
                { $unwind: "$stageHistory" },
                {
                    $match: {
                        "stageHistory.staffId": { $ne: null },
                        $expr: {
                            $eq: ["$status", "$stageHistory.stage"]
                        }
                    }
                },
                {
                    $group: {
                        _id: {
                            staffId: "$stageHistory.staffId",
                            stage: "$stageHistory.stage"
                        },
                        count: { $sum: 1 }
                    }
                },
                {
                    $group: {
                        _id: "$_id.staffId",
                        stages: {
                            $push: {
                                stage: "$_id.stage",
                                count: "$count"
                            }
                        }
                    }
                },
                {
                    $project: {
                        _id: 0,
                        staffId: "$_id",
                        stages: 1
                    }
                }
            ]);
            const creditAgg = await Booking.aggregate([
                { $match: { ...dateFilter, status: "Completed" } },
                { $unwind: "$stageHistory" },
                {
                    $match: {
                        "stageHistory.staffId": { $ne: null },
                        "stageHistory.stage": "Ongoing"
                    }
                },
                {
                    $group: {
                        _id: "$stageHistory.staffId",
                        creditCount: { $sum: 1 }
                    }
                }
            ]);

            const creditMap = creditAgg.reduce((acc, cur) => {
                acc[cur._id] = cur.creditCount;
                return acc;
            }, {});
            const admins = await Admin.find({}, { adminId: 1, name: 1, _id: 0 });
            const subadmins = await Subadmin.find({}, { id: 1, name: 1, _id: 0 });

            const allStaff = [
                ...admins.map(a => ({ staffId: a.adminId, name: a.name })),
                ...subadmins.map(s => ({ staffId: s.id, name: s.name }))
            ];
            const finalResult = allStaff.map(staff => {
                const stageData = result.find(r => r.staffId === staff.staffId)?.stages || [];

                const stageCountMap = stageData.reduce((acc, s) => {
                    acc[s.stage] = s.count;
                    return acc;
                }, {});

                return {
                    staffId: staff.staffId,
                    name: staff.name,
                    Booked: stageCountMap?.Booked || 0,
                    Ongoing: stageCountMap?.Ongoing || 0,
                    Pending: stageCountMap?.Pending || 0,
                    Cancelled: stageCountMap?.Cancelled || 0,
                    Completed: stageCountMap?.Completed || 0,
                    Credit: creditMap[staff.staffId] || 0,
                    total:
                        (stageCountMap?.Booked || 0) +
                        (stageCountMap?.Ongoing || 0) +
                        (stageCountMap?.Pending || 0) +
                        (stageCountMap?.Cancelled || 0) +
                        (stageCountMap?.Completed || 0)
                };
            });

            if (finalResult?.length) {
                return Responder?.sendSuccessData(res, "Staff report generated", finalResult);
            } else {
                return Responder?.sendFailureMessage(res, "No staff found");
            }
        } catch (err) {
            console.error("Error in filterReport:", err);
            return Responder?.sendFailureMessage(res, "Something went wrong");
        }
    };
    this.getSingleStaffReport = async (req, res) => {
        try {
            const { staffId, from, to, stage } = req.body;
            const page = Number(req.query.page || 1);
            const limit = Number(req.query.limit || 10);
            const skip = (page - 1) * limit;
            let dateFilter = {};
            if (from) {
                const fromDate = Utils.convertUTCDate(from);
                const toDate = to ? Utils.convertUTCEndDate(to) : Utils.convertUTCEndDate(from);
                dateFilter.createdAt = { $gte: fromDate, $lt: toDate };
            }
            const stageCountsAgg = await Booking.aggregate([
                { $match: { ...dateFilter } },
                { $unwind: "$stageHistory" },
                {
                    $match: {
                        "stageHistory.staffId": staffId,
                        $expr: {
                            $eq: ["$status", "$stageHistory.stage"]
                        }
                    }
                },
                {
                    $group: {
                        _id: "$stageHistory.stage",
                        count: { $sum: 1 }
                    }
                }
            ]);

            const stageCounts = {
                Booked: 0,
                Ongoing: 0,
                Pending: 0,
                Cancelled: 0,
                Completed: 0,
                Credit: 0
            };

            for (const item of stageCountsAgg) {
                if (stageCounts[item._id] !== undefined) {
                    stageCounts[item._id] = item.count;
                }
            }
            const creditCount = await Booking.countDocuments({
                status: "Completed",
                ...dateFilter,
                stageHistory: {
                    $elemMatch: {
                        staffId: staffId,
                        stage: "Ongoing"
                    }
                }
            });
            stageCounts.Credit = creditCount;

            const [admin, subadmin] = await Promise.all([
                Admin.findOne({ adminId: staffId }, { name: 1, _id: 0 }),
                Subadmin.findOne({ id: staffId }, { name: 1, _id: 0 })
            ]);
            const name = subadmin?.name || admin?.name || "Unknown";

            let bookings = [];
            if (stage) {
                if (stage === "Credit") {
                    bookings = await Booking.aggregate([
                        { $lookup: { from: "cars", localField: "carId", foreignField: "id", as: "CarData" } },
                        { $unwind: "$CarData" },
                        {
                            $match: {
                                status: "Completed",
                                ...dateFilter,
                                stageHistory: {
                                    $elemMatch: {
                                        staffId,
                                        stage: "Ongoing"
                                    }
                                }
                            }
                        },
                        {
                            $project: {
                                bookingId: 1,
                                customerId: 1,
                                carid: '$CarData.carId',
                                carId: 1,
                                status: 1,
                                createdAt: 1,
                                deliveryDetails: 1,
                                pickupDetails: 1
                            }
                        },
                        { $sort: { createdAt: -1 } },
                        { $skip: skip },
                        { $limit: limit + 1 }
                    ]);
                } else {
                    bookings = await Booking.aggregate([
                        { $unwind: "$stageHistory" },
                        {
                            $match: {
                                "stageHistory.staffId": staffId,
                                "stageHistory.stage": stage,
                                status: stage,
                                ...dateFilter
                            }
                        },
                        { $lookup: { from: "cars", localField: "carId", foreignField: "id", as: "CarData" } },
                        { $unwind: "$CarData" },
                        {
                            $project: {
                                bookingId: 1,
                                customerId: 1,
                                carid: "$CarData.carId",
                                carId: 1,
                                status: 1,
                                createdAt: 1,
                                deliveryDetails: 1,
                                pickupDetails: 1
                            }
                        },
                        { $sort: { createdAt: -1 } },
                        { $skip: skip },
                        { $limit: limit + 1 }
                    ]);

                }
            }

            return Responder.sendSuccessData(res, "Single staff report", {
                staffId,
                name,
                stageCounts,
                total:
                    stageCounts.Booked +
                    stageCounts.Ongoing +
                    stageCounts.Pending +
                    stageCounts.Cancelled +
                    stageCounts.Completed,
                current: bookings?.length ? bookings?.slice(0, limit) : [],
                next: bookings?.length > limit
            });
        } catch (err) {
            console.error("Error in getSingleStaffReport:", err);
            return Responder.sendFailureMessage(res, "Something went wrong");
        }
    };
    this.getTotal = async (req, res) => {
        try {
            const customer = await Customer.countDocuments({}).lean()
            const booking = await Booking.countDocuments({}).lean()
            return Responder?.sendSuccessData(res, "Total", { booking, customer })
        } catch (err) {
            return Responder?.sendFailureMessage(res, "Something went wrong")
        }
    }
    this.dashboard = async (req, res) => {
        try {
            const count = await Utils?.getDashboardCounts(req?.body?.chosen, req?.body?.from, req?.body?.to)
            if (count?.success) {
                return Responder?.sendSuccessData(res, "Count", count?.data)
            } else {
                return Responder?.sendFailureMessage(res, count?.message)
            }
        } catch (err) {
            return Responder?.sendFailureMessage(res, "Something went wrong")
        }
    }
    this.revenue = async (req, res) => {
        try {
            let date = req?.body?.date ? new Date(req.body.date) : new Date();
            const from = req?.body?.from ? new Date(new Date(req?.body?.from)?.setHours(0, 0, 0, 0)) : new Date()
            const to = req?.body?.to ? new Date(new Date(req?.body?.to)?.setHours(23, 59, 59, 999)) : new Date()
            const page = Number(req.params.pageNo || 1);
            const limit = Number(req.query.count || 10);
            const skip = (page - 1) * limit;
            const firstDay = req?.body?.filter === "Customize" ? new Date(from) : (req?.body?.filter === "Month" ? new Date(date.getFullYear(), date?.getMonth() - 1, 25) : new Date(date.getFullYear(), 0, 1));
            const lastDay = req?.body?.filter === "Customize" ? new Date(to) : (req?.body?.filter === "Month" ? new Date(date.getFullYear(), date?.getMonth(), 25) : new Date(date.getFullYear(), 11, 31));
            const filter = { 'deliveryDetails.delivery': { $gte: firstDay, $lt: lastDay } }
            const findData = await Booking?.aggregate([
                { $match: filter },
                { $lookup: { from: "customers", localField: "customerId", foreignField: "customerId", as: "CustomerData" } },
                { $unwind: "$CustomerData" },
                { $lookup: { from: "cars", localField: "carId", foreignField: "id", as: "CarData" } },
                { $unwind: "$CarData" },
                {
                    $project: {
                        _id: 0,
                        bookingId: 1,
                        customerId: 1,
                        carId: '$CarData.carId',
                        name: '$CustomerData.firstName',
                        delivery: '$deliveryDetails.delivery',
                        pickup: '$pickupDetails.pickup',
                        refund: '$refund.amount',
                        totalDays: 1,
                        gst: 1,
                        totalCostCollected: 1
                    }
                },
                { $sort: { 'bookingId': -1 } },
                { $skip: skip },
                { $limit: limit + 1 }

            ])
            if (findData?.length) {
                const findAmount = await Booking?.find(filter).lean();
                const amount = findAmount?.reduce((sum, b) => { return sum + (Number(b.totalCostCollected) || 0); }, 0);
                return Responder.sendSuccessData(res, "Count", { result: findData?.slice(0, limit), next: findData?.length > limit, amount });
            } else {
                return Responder?.sendFailureMessage(res, "No data found")
            }
        } catch (err) {
            return Responder?.sendFailureMessage(res, "Something went wrong")
        }
    }

    // ============================================Customer Panel======================================================
    this.createCustomer = async (req, res) => {
        try {
            const data = req?.body;
            const customer = await Customer.findOne({ phone: { $elemMatch: { phone: data?.phone, priority: 1 } } }, { "_id": 1 }).lean();
            if (!customer?.customerId) {
                const referral = await Customer.findOne({ phone: { $elemMatch: { phone: data?.phone, priority: { $in: [2, 3] } } } }, { "_id": 1 }).lean();
                const customerInfo = {
                    reference_id: referral?.customerId || "", cust_name: data?.name, phone: data?.phone, created_by: req?.ourUserId
                }
                const response = await Utils?.createCustomer(customerInfo);
                if (!response?.error) {
                    return Responder?.sendSuccessMessage(res, "Customer created Successfully")
                } else {
                    return Responder?.sendFailureMessage(res, response?.message || "invalid response")
                }
            } else {
                return Responder?.sendFailureMessage(res, "Customer already exists")
            }
        } catch (err) {
            return Responder?.sendFailureMessage(res, "Something went wrong")
        }
    };
    this.getCustomerDetails = async (req, res) => {
        try {
            const getDetail = await Utils?.getDetails(req?.params?.pageNo, req?.body?.custStatus)
            if (getDetail?.success) {
                return Responder?.sendSuccessData(res, "Customer List", getDetail?.data);
            } else {
                return Responder?.sendFailureMessage(res, getDetail?.message)
            }
        } catch (err) {
            return Responder?.sendFailureMessage(res, "Something went wrong")
        }
    };
    this.acceptCustomer = async (req, res) => {
        try {
            const data = await Utils?.getCustomerDetail(req?.params?.customerId);
            if (data?.success) {
                const count = await Count.findOne({ dbName: "customer" }).lean()
                const customerId = 'MS' + String(Number(count?.count))?.padStart(4, "0")
                const getCust = await Customer?.findOne({ customerId }).lean()
                if (getCust) {
                    await Count?.updateOne({ dbName: 'customer' }, { count: Number(count?.count) + 1 })
                    return Responder?.sendFailureMessage(res, "Please try again")
                } else {
                    const value = data?.data
                    const check = { status: true }
                    let condition = []
                    value?.driving_license && condition?.push({ 'kyc.id': value?.driving_license })
                    value?.aadhaar && condition?.push({ 'kyc.id': value?.aadhaar })
                    value?.passport && condition?.push({ 'kyc.id': value?.passport })
                    value?.mobile_1 && condition?.push({ phone: { $elemMatch: { phone: value?.mobile_1, priority: 1 } } })
                    let checkKyc = await Customer?.findOne({ $or: condition }).lean()
                    if (checkKyc?.customerId) { check['status'] = false, check['custId'] = checkKyc?.customerId }
                    if (check?.status) {
                        const dl = { type: "dl", ...(value?.driving_license ? { id: value?.driving_license } : {}), ...(value?.dl_date ? { detail: { validTo: (new Date((value?.dl_date?.split("/")[2]) + "-" + (value?.dl_date?.split("/")[1]) + "-" + (value?.dl_date?.split("/")[0])) !== "Invalid Date" ? moment(new Date((value?.dl_date?.split("/")[2]) + "-" + (value?.dl_date?.split("/")[1]) + "-" + (value?.dl_date?.split("/")[0]))).format("DD/MM/YYYY") : "") } } : {}), status: value?.dl_status === 1, ...(value?.dl_photo || value?.dl_back_photo ? { photo: [value?.dl_photo || "", value?.dl_back_photo || ""] } : {}) }
                        const aadhaar = { type: "aadhaar", ...(value?.aadhaar ? { id: value?.aadhaar } : {}), status: value?.aadhaar_status === 1, ...(value?.aadhaar_photo || value?.aadhaar_back_photo ? { photo: [value?.aadhaar_photo || "", value?.aadhaar_back_photo || ""] } : {}) }
                        const passport = { type: "passport", ...(value?.passport ? { id: value?.passport } : {}), status: value?.passport_status === 1, ...(value?.passport_photo || value?.passport_photo_1 || value?.passport_photo_1 ? { photo: [value?.passport_photo || "", value?.passport_photo_1 || "", value?.passport_photo_2 || ""] } : {}), ...(value?.passport_date || value?.passport_name ? { detail: { ...(value?.passport_date ? { passportDate: new Date(value?.passport_date) !== "Invalid Date" ? moment(new Date(value?.passport_date)).format("DD-MM-YYYY") : "" } : {}), ...(value?.passport_name ? { passportName: value?.passport_name } : {}) } } : {}) }
                        const voter = { type: "voter", ...(value?.voter_id ? { id: value?.voter_id } : {}), status: value?.voter_status === 1, ...(value?.voter_photo || value?.voter_photo1 ? { photo: [value?.voter_photo || "", value?.voter_photo1 || ""] } : {}) }
                        const kyc = []
                        if (dl?.id || dl?.detail || dl?.photo) { kyc.push(dl) }
                        if (aadhaar?.id || aadhaar?.photo) { kyc?.push(aadhaar) }
                        if (passport?.id || passport?.photo || passport?.detail) { kyc?.push(passport) }
                        let otherKyc = []
                        if (voter?.id || voter?.photo) { otherKyc?.push(voter) }
                        const createData = {
                            createdId: req?.ourUserId,
                            customerId,
                            createdAt: new Date(value?.register_date) !== "Invalid Date" ? new Date(value?.register_date) : new Date(),
                            type: value?.cust_type,
                            firstName: value?.cust_name ? value?.cust_name?.toLowerCase() : "",
                            lastName: "",
                            photo: value?.cust_photo,
                            dob: value?.dob ? new Date(value?.dob) : "",
                            email: {
                                emailId: value?.email ? value?.email?.toLowerCase() : "",
                                status: false
                            },
                            phone: [{
                                phone: value?.mobile_1,
                                status: true,
                                type: 'normal',
                                code: "+91",
                                both: false,
                                priority: 1
                            }],
                            kyc,
                            otherKyc,
                            tempAddress: {
                                line1: value?.add1_line_1 || "",
                                line2: value?.add1_line_2 || "",
                                area: value?.add1_area || "",
                                city: value?.add1_city || "",
                                state: value?.add1_state || "",
                                pincode: value?.add1_pincode || "",
                                country: value?.add1_country || ""
                            },
                            perAddress: {
                                line1: value?.add2_line_1 || "",
                                line2: value?.add2_line_2 || "",
                                area: value?.add2_area || "",
                                city: value?.add2_city || "",
                                state: value?.add2_state || "",
                                pincode: value?.add2_pincode || "",
                                country: value?.add2_country || ""
                            },
                            status: value?.dl_status === 1 && value?.aadhaar_status === 1 && value?.passport_status === 1 ? "Verified" : value?.dl_status === 1 || value?.aadhaar_status === 1 || value?.passport_status === 1 ? "Partially Verified" : "Unverified",
                            token: '',
                        }
                        const createdData = await DBOperations?.CreateOperation({
                            userId: req?.ourUserId,
                            collection: Customer,
                            document: { documentName: "customerId", documentId: customerId },
                            previousData: { msg: "Register Customer" },
                            currentData: createData
                        });
                        if (createdData?.status) {
                            await Count?.updateOne({ dbName: 'customer' }, { count: Number(count?.count) + 1 })
                            const update = await Utils?.updateStatus(req?.params?.customerId, req?.ourUserId);
                            return Responder?.sendSuccessData(res, "Customer Created Successfully", { customerId, success: update?.success })
                        } else {
                            return Responder?.sendFailureMessage(res, "Unable to Create Customer")
                        }
                    } else {
                        return Responder?.sendFailureMessage(res, `KYC or Phone number already exists: ${check?.custId}`)
                    }
                }

            } else {
                return Responder?.sendFailureMessage(res, data?.message)
            }

        } catch (err) {
            return Responder?.sendFailureMessage(res, "Something went wrong")
        }
    };
    this.getCustomerDetail = async (req, res) => {
        try {
            const getDetail = await Utils?.getCustomerDetail(req?.params?.customerId);
            if (getDetail?.success) {
                return Responder?.sendSuccessData(res, "Detail", getDetail?.data);
            } else {
                return Responder?.sendFailureMessage(res, getDetail?.message)
            }
        } catch (err) {
            return Responder?.sendFailureMessage(res, "Something went wrong")
        }
    };
    this.updateProfile = async (req, res) => {
        try {
            const data = req?.body;
            const files = req?.files;
            const checkId = await Customer.findOne({ "$or": [{ "email.emailId": data?.email }, { phone: { $elemMatch: { phone: data?.phone, priority: 1 } } }] }).lean();
            if (!checkId) {
                const formData = new FormData()
                files?.photo && formData.append('cust_photo', files?.photo ? files?.photo[0]?.buffer : data?.cust_photo, files?.photo ? files?.photo[0]?.fieldname : "")
                formData.append('cust_name', data?.name)
                formData.append('cust_type', data?.cust_type)
                formData.append('dob', data?.dob)
                formData.append('email', data?.email)
                formData.append('mobile_1', data?.mobile_1)
                formData.append('add1_line_1', data?.add1_line_1)
                formData.append('add1_line_2', data?.add1_line_2)
                formData.append('add1_area', data?.add1_area)
                formData.append('add1_city', data?.add1_city)
                formData.append('add1_state', data?.add1_state)
                formData.append('add1_country', data?.add1_country)
                formData.append('add1_pincode', data?.add1_pincode)
                formData.append('add2_line_1', data?.add2_line_1)
                formData.append('add2_line_2', data?.add2_line_2)
                formData.append('add2_area', data?.add2_area)
                formData.append('add2_city', data?.add2_city)
                formData.append('add2_state', data?.add2_state)
                formData.append('add2_country', data?.add2_country)
                formData.append('add2_pincode', data?.add2_pincode)
                const update = await Utils?.updateProfile(req?.params?.customerId, formData);
                if (update?.success) {
                    return Responder?.sendSuccessMessage(res, update?.message)
                } else {
                    return Responder?.sendFailureMessage(res, update?.message)
                }
            } else {
                if (checkId?.email?.emailId === data?.email) {
                    return Responder?.sendFailureMessage(res, "Email ID already exists")
                } else {
                    return Responder?.sendFailureMessage(res, "Phone Number already exists")
                }
            }
        } catch (err) {
            return Responder?.sendFailureMessage(res, "Something went wrong")
        }
    };
    this.dlVerify = async (req, res) => {
        try {
            const files = req?.files;
            const data = req?.body
            const checkDl = await Customer.findOne({ "kyc.id": data?.dl?.toUpperCase() }).lean();
            if (!checkDl) {
                const formData = new FormData()
                data?.dl && formData.append('driving_license', data?.dl);
                files?.dl_photo && formData.append('dl_photo', files?.dl_photo ? files?.dl_photo[0]?.buffer : data?.dl_photo, files?.dl_photo ? files?.dl_photo[0]?.fieldname : "")
                files?.dl_back_photo && formData.append('dl_back_photo', files?.dl_back_photo ? files?.dl_back_photo[0]?.buffer : data?.dl_back_photo, files?.dl_back_photo ? files?.dl_back_photo[0]?.fieldname : "")
                data?.dob && formData?.append('dob', data?.dob)
                const result = await Utils?.dlVerify(req?.params?.customerId, formData);
                if (result?.success) {
                    return Responder?.sendSuccessData(res, result?.message, result?.data)
                } else {
                    return Responder?.sendFailureMessage(res, result?.message)
                }
            } else {
                return Responder?.sendFailureMessage(res, "Driving License already exists")
            }
        } catch (err) {
            return Responder?.sendFailureMessage(res, "Something went wrong")
        }
    };
    this.updateDl = async (req, res) => {
        try {
            const files = req?.files;
            const data = req?.body;
            const check = { status: false }
            if (data?.dl) { let value = (await Customer.findOne({ "kyc.id": data?.dl?.toUpperCase() }).lean())?.customerId; check['status'] = value ? true : false }
            if (!check?.status) {
                const formData = new FormData()
                data?.dl && formData.append('driving_license', data?.dl);
                data?.dl_date && formData.append('dl_date', data?.dl_date)
                files?.dl_photo && formData.append('dl_photo', files?.dl_photo ? files?.dl_photo[0]?.buffer : data?.dl_photo, files?.dl_photo ? files?.dl_photo[0]?.fieldname : "")
                files?.dl_back_photo && formData.append('dl_back_photo', files?.dl_back_photo ? files?.dl_back_photo[0]?.buffer : data?.dl_back_photo, files?.dl_back_photo ? files?.dl_back_photo[0]?.fieldname : "")
                formData.append('dl_status', data?.dlStatus || 0);
                data?.dob && formData?.append('dob', data?.dob)
                const result = await Utils.updateDl(req?.params?.customerId, formData);
                if (result?.success) {
                    return Responder?.sendSuccessData(res, result?.message, result?.data)
                } else {
                    return Responder?.sendFailureMessage(res, result?.message)
                }
            } else {
                return Responder?.sendFailureMessage(res, "Driving License already exists")
            }
        } catch (err) {
            return Responder?.sendFailureMessage(res, "Something went wrong")
        }
    };
    this.sendAadharOtp = async (req, res) => {
        try {
            const checkId = await Customer.findOne({ "kyc.id": req?.body?.aadhaar }).lean();
            if (checkId) {
                const result = await Utils.aadhaarSendOtp(req?.params?.customerId, req?.body?.aadhaar);
                if (result?.success) {
                    return Responder?.sendSuccessData(res, result?.message, result?.data);
                } else {
                    return Responder?.sendFailureMessage(res, result?.message);
                }
            } else {
                return Responder?.sendFailureMessage(res, "Aadhaar already exists")
            }
        } catch (err) {
            return Responder?.sendFailureMessage(res, "Something went wrong")
        }
    };
    this.verifyAadharOtp = async (req, res) => {
        try {
            const files = req?.files;
            const checkId = await Customer.findOne({ "kyc.id": req?.body?.aadhaar }).lean();
            if (checkId) {
                const formData = new FormData()
                formData.append('aadhaar', data?.aadhaar);
                formData.append('otp', data?.otp);
                formData.append('reference_id', data?.reference_id);
                formData.append('decentroId', data?.decentroId);
                files?.aadhaar_photo && formData.append('aadhaar_photo', files?.aadhaar_photo ? files?.aadhaar_photo[0]?.buffer : data?.aadhaar_photo, files?.aadhaar_photo ? files?.aadhaar_photo[0]?.fieldname : "")
                files?.aadhaar_back_photo && formData.append('aadhaar_back_photo', files?.aadhaar_back_photo ? files?.aadhaar_back_photo[0]?.buffer : data?.aadhaar_back_photo, files?.aadhaar_back_photo ? files?.aadhaar_back_photo[0]?.fieldname : "")
                const result = await Utils.verifyAadharOtp(req?.params?.customerId, formData);
                if (result?.success) {
                    return Responder?.sendSuccessData(res, result?.message, result?.data)
                } else {
                    return Responder?.sendFailureMessage(res, result?.message)
                }
            } else {
                return Responder?.sendFailureMessage(res, "Aadhaar already exists")
            }
        } catch (err) {
            return Responder?.sendFailureMessage(res, "Something went wrong")
        }
    };
    this.updateAadhaar = async (req, res) => {
        try {
            const files = req?.files;
            const data = req?.body
            const checkDl = await Customer.findOne({ "kyc.id": data?.aadhaar }).lean();
            if (!checkDl) {
                const formData = new FormData()
                formData.append('aadhaar', data?.aadhaar);
                formData.append('aadhaar_status', data?.aadhaarStatus || 0);
                files?.aadhaar_photo && formData.append('aadhaar_photo', files?.aadhaar_photo ? files?.aadhaar_photo[0]?.buffer : data?.aadhaar_photo, files?.aadhaar_photo ? files?.aadhaar_photo[0]?.fieldname : "")
                files?.aadhaar_back_photo && formData.append('aadhaar_back_photo', files?.aadhaar_back_photo ? files?.aadhaar_back_photo[0]?.buffer : data?.aadhaar_back_photo, files?.aadhaar_back_photo ? files?.aadhaar_back_photo[0]?.fieldname : "")
                const result = await Utils.updateAadhaar(req?.params?.customerId, formData);
                if (result?.success) {
                    return Responder?.sendSuccessData(res, result?.message, result?.data)
                } else {
                    return Responder?.sendFailureMessage(res, result?.message)
                }
            } else {
                return Responder?.sendFailureMessage(res, "Driving License already exists")
            }
        } catch (err) {
            return Responder?.sendFailureMessage(res, "Something went wrong")
        }
    };
    this.updateProof = async (req, res) => {
        try {
            const result = await Utils?.updateProof(req?.params?.customerId, req?.body?.proof);
            if (result?.success) {
                return Responder?.sendSuccessMessage(res, result?.message);
            } else {
                return Responder?.sendFailureMessage(res, result?.message);
            }
        } catch (err) {
            return Responder?.sendFailureMessage(res, "Something went wrong")
        }
    };
    this.verifyPassport = async (req, res) => {
        try {
            const data = req?.body;
            const files = req?.files;
            const checkPassport = await Customer.findOne({ "kyc.id": data?.passport?.toUpperCase() }).lean();
            if (!checkPassport) {
                const formData = new FormData()
                data?.passport && formData.append('passport', data?.passport);
                data?.passportName && formData.append('passport_name', data?.passportName)
                data?.passportDate && formData.append('passport_date', data?.passportDate)
                data?.dob && formData?.append('dob', data?.dob)
                files?.passport_photo && formData.append('passport_photo', files?.passport_photo ? files?.passport_photo[0]?.buffer : data?.passport_photo, files?.passport_photo ? files?.passport_photo[0]?.fieldname : "")
                files?.passport_photo_1 && formData.append('passport_photo_1', files?.passport_photo_1 ? files?.passport_photo_1[0]?.buffer : data?.passport_photo_1, files?.passport_photo_1 ? files?.passport_photo_1[0]?.fieldname : "")
                files?.passport_photo_2 && formData.append('passport_photo_2', files?.passport_photo_2 ? files?.passport_photo_2[0]?.buffer : data?.passport_photo_2, files?.passport_photo_2 ? files?.passport_photo_2[0]?.fieldname : "")
                const result = await Utils?.passportVerifyCust(req?.params?.customerId, formData);
                if (result?.success) {
                    return Responder?.sendSuccessData(res, result?.message, result?.data)
                } else {
                    return Responder?.sendFailureMessage(res, result?.message)
                }
            } else {
                return Responder?.sendFailureMessage(res, "Passport already exists")
            }
        } catch (err) {
            return Responder?.sendFailureMessage(res, "Something went wrong")
        }
    };
    this.updatePassport = async (req, res) => {
        try {
            const data = req?.body;
            const files = req?.files;
            const checkPassport = await Customer.findOne({ "kyc.id": data?.passport?.toUpperCase() }).lean();
            if (!checkPassport) {
                const formData = new FormData()
                data?.passport && formData.append('passport', data?.passport);
                data?.passportName && formData.append('passport_name', data?.passportName)
                data?.passportDate && formData.append('passport_date', data?.passportDate)
                formData.append('passport_status', data?.passportStatus)
                data?.dob && formData?.append('dob', data?.dob)
                files?.passport_photo && formData.append('passport_photo', files?.passport_photo ? files?.passport_photo[0]?.buffer : data?.passport_photo, files?.passport_photo ? files?.passport_photo[0]?.fieldname : "")
                files?.passport_photo_1 && formData.append('passport_photo_1', files?.passport_photo_1 ? files?.passport_photo_1[0]?.buffer : data?.passport_photo_1, files?.passport_photo_1 ? files?.passport_photo_1[0]?.fieldname : "")
                files?.passport_photo_2 && formData.append('passport_photo_2', files?.passport_photo_2 ? files?.passport_photo_2[0]?.buffer : data?.passport_photo_2, files?.passport_photo_2 ? files?.passport_photo_2[0]?.fieldname : "")
                const result = await Utils?.updatePassport(req?.params?.customerId, formData);

                if (result?.success) {
                    return Responder?.sendSuccessData(res, result?.message, result?.data)
                } else {
                    return Responder?.sendFailureMessage(res, result?.message)
                }
            } else {
                return Responder?.sendFailureMessage(res, "Passport already exists")
            }
        } catch (err) {
            return Responder?.sendFailureMessage(res, "Something went wrong")
        }
    };
    this.verifyVoter = async (req, res) => {
        try {
            const data = req?.body;
            const files = req?.files
            const formData = new FormData()
            data?.voterId && formData.append('voter_id', data?.voterId);
            files?.voter_photo && formData.append('voter_photo', files?.voter_photo ? files?.voter_photo[0]?.buffer : data?.voter_photo, files?.voter_photo ? files?.voter_photo[0]?.fieldname : "")
            files?.voter_photo1 && formData.append('voter_photo1', files?.voter_photo1 ? files?.voter_photo1[0]?.buffer : data?.voter_photo1, files?.voter_photo1 ? files?.voter_photo1[0]?.fieldname : "")
            const result = await Utils?.verifyVoter(req?.params?.customerId, formData);
            if (result?.success) {
                return Responder?.sendSuccessData(res, result?.message, result?.data)
            } else {
                return Responder?.sendFailureMessage(res, result?.message)
            }

        } catch (err) {
            return Responder?.sendFailureMessage(res, "Something went wrong")
        }
    };
    this.updateVoter = async (req, res) => {
        try {
            const data = req?.body;
            const files = req?.files
            const formData = new FormData()
            data?.voterId && formData.append('voter_id', data?.voterId);
            formData.append('voter_status', data?.voterStatus);
            files?.voter_photo && formData.append('voter_photo', files?.voter_photo ? files?.voter_photo[0]?.buffer : data?.voter_photo, files?.voter_photo ? files?.voter_photo[0]?.fieldname : "")
            files?.voter_photo1 && formData.append('voter_photo1', files?.voter_photo1 ? files?.voter_photo1[0]?.buffer : data?.voter_photo1, files?.voter_photo1 ? files?.voter_photo1[0]?.fieldname : "")
            const result = await Utils?.updateVoter(req?.params?.customerId, formData);
            if (result?.success) {
                return Responder?.sendSuccessData(res, result?.message, result?.data)
            } else {
                return Responder?.sendFailureMessage(res, result?.message)
            }

        } catch (err) {
            return Responder?.sendFailureMessage(res, "Something went wrong")
        }
    };
    this.updateCustStatus = async (req, res) => {
        try {
            const update = await Utils?.updateCustStatus(res, req?.body?.reason, req?.params?.customerId);
            if (update?.success) {
                return Responder?.sendSuccessMessage(res, "Customer got rejected")
            } else {
                return Responder?.sendFailureMessage(res, update?.message)
            }
        } catch (err) {
            return Responder?.sendFailureMessage(res, "Something went wrong")
        }
    };
    this.list = async (req, res) => {
        try {
            const matchStage = {
                ...(req?.body?.search ? {
                    $or: [
                        { bookingId: { $regex: req?.body?.search, $options: 'i' } },
                        { formNo: { $regex: req?.body?.search, $options: 'i' } },
                        { "CarData.carId": { $regex: req?.body?.search, $options: 'i' } },
                        { "CarData.id": { $regex: req?.body?.search, $options: 'i' } },
                        { customerId: { $regex: req?.body?.search, $options: 'i' } },
                        { "CustomerData.firstName": { $regex: req?.body?.search, $options: 'i' } },
                        { "CustomerData.lastName": { $regex: req?.body?.search, $options: 'i' } },
                        { "CustomerData.phone.phone": { $regex: req?.body?.search, $options: 'i' } },
                        { "CustomerData.kyc.id": { $regex: req?.body?.search, $options: 'i' } },
                        { "CustomerData.otherKyc.id": { $regex: req?.body?.search, $options: 'i' } },
                        { "CustomerData.email.emailId": { $regex: req?.body?.search, $options: 'i' } },
                    ]
                } : {}),
                ...(req?.body?.booking ? { bookingId: { $nin: [req?.body?.booking] } } : {}),
                ...(req?.body?.status?.length ? { status: { $in: req?.body?.status } } : {}),
                ...(req?.body?.createdId ? { createdId: req?.body?.createdId } : {}),
                ...(req?.body?.carId ? { carId: req?.body?.carId } : {}),
                ...(req?.body?.customerId ? { customerId: req?.body?.customerId } : {}),
                ...(req?.body?.leadMode ? { 'lead.mode': req?.body?.leadMode } : {}),
                ...(req?.body?.leadAttendedBy ? { 'lead.staffId': req?.body?.leadAttendedBy } : {}),
                ...(req?.body?.deliveryBy ? { 'stageHistory.staffId': req?.body?.deliveryBy, 'stageHistory.stage': 'Ongoing' } : {}),
                ...(req?.body?.pickupBy ? { 'stageHistory.staffId': req?.body?.pickupBy, 'stageHistory.stage': 'Completed' } : {}),
                ...(req?.body?.from && req?.body?.to
                    ? {
                        createdAt: {
                            $gte: Utils?.convertUTCDate(req?.body?.from),
                            $lte: Utils?.convertUTCEndDate(req?.body?.to)
                        }
                    }
                    : {}
                ),
                ...(req?.body?.deliveryFrom && req?.body?.deliveryTo
                    ? {
                        'deliveryDetails.delivery': {
                            $gte: Utils?.convertUTCDate(req?.body?.deliveryFrom),
                            $lte: Utils?.convertUTCEndDate(req?.body?.deliveryTo)
                        }
                    }
                    : {}),
                ...(req?.body?.pickupFrom && req?.body?.pickupTo
                    ? {
                        'pickupDetails.pickup': {
                            $gte: Utils?.convertUTCDate(req?.body?.pickupFrom),
                            $lte: Utils?.convertUTCEndDate(req?.body?.pickupTo)
                        }
                    }
                    : {}),
                ...(req?.body?.deliveryBy && req?.body?.pickupBy
                    ? {
                        $and: [
                            { stageHistory: { $elemMatch: { staffId: req.body.deliveryBy, stage: "Ongoing" } } },
                            { stageHistory: { $elemMatch: { staffId: req.body.pickupBy, stage: "Completed" } } }
                        ]
                    }
                    : req?.body?.deliveryBy
                        ? {
                            stageHistory: {
                                $elemMatch: {
                                    staffId: req.body.deliveryBy,
                                    stage: "Ongoing"
                                }
                            }
                        }
                        : req?.body?.pickupBy
                            ? {
                                stageHistory: {
                                    $elemMatch: {
                                        staffId: req.body.pickupBy,
                                        stage: "Completed"
                                    }
                                }
                            }
                            : {}
                )
            };
            const pipeline = [
                { $lookup: { from: "customers", localField: "customerId", foreignField: "customerId", as: "CustomerData" } },
                { $unwind: "$CustomerData" },
                { $lookup: { from: "cars", localField: "carId", foreignField: "id", as: "CarData" } },
                { $unwind: "$CarData" },
                { $match: matchStage },
                { $unwind: { path: "$stageHistory", preserveNullAndEmptyArrays: true } },
                { $lookup: { from: "subadmins", localField: "stageHistory.staffId", foreignField: "id", as: "staffData" } },
                { $lookup: { from: "admins", localField: "stageHistory.staffId", foreignField: "adminId", as: "adminData" } },
                {
                    $addFields: {
                        "stageHistory.staffName": {
                            $cond: [
                                { $gt: [{ $size: "$staffData" }, 0] },
                                {
                                    $concat: [
                                        { $arrayElemAt: ["$staffData.name", 0] }
                                    ]
                                },
                                {
                                    $cond: [
                                        { $gt: [{ $size: "$adminData" }, 0] },
                                        {
                                            $concat: [
                                                { $arrayElemAt: ["$adminData.name", 0] }
                                            ]
                                        },
                                        null
                                    ]
                                }
                            ]
                        }
                    }
                },
                {
                    $project: {
                        staffData: 0,
                        adminData: 0
                    }
                },
                {
                    $set: {
                        phone: {
                            $sortArray: {
                                input: '$CustomerData.phone',
                                sortBy: { priority: 1 }
                            }
                        }
                    }
                },
                {
                    $group: {
                        _id: "$_id",
                        bookingId: { $first: "$bookingId" },
                        proofCollected: { $first: "$proofCollected" },
                        createdAt: { $first: "$createdAt" },
                        formNo: { $first: "$formNo" },
                        customerId: { $first: "$customerId" },
                        advance: { $first: "$advance" },
                        firstName: { $first: "$CustomerData.firstName" },
                        lastName: { $first: "$CustomerData.lastName" },
                        rentalFee: { $first: "$rentalFee" },
                        halfDayOffer: { $first: "$halfDayOffer" },
                        totalCostCollected: { $first: "$totalCostCollected" },
                        offerPerDay: { $first: "$offerPerDay" },
                        remarks: { $first: "$CustomerData.remarks" },
                        carId: { $first: "$CarData.carId" },
                        deliveryDetails: { $first: "$deliveryDetails" },
                        pickupDetails: { $first: "$pickupDetails" },
                        status: { $first: "$status" },
                        km: { $first: "$km" },
                        totalDays: { $first: "$totalDays" },
                        refund: { $first: "$refund" },
                        fuel: { $first: "$fuel" },
                        fastTag: { $first: "$fastTag" },
                        lead: { $first: "$lead" },
                        package: { $first: "$package" },
                        excessCharges: { $first: "$excessCharges" },
                        excess: { $first: "$excess" },
                        stageHistory: { $push: "$stageHistory" },
                        phone: { $first: "$CustomerData.phone" },
                        securityDeposit: { $first: "$securityDeposit" },
                    }
                },
                {
                    $project: {
                        _id: 0,
                        'VEHICLE': "$carId",
                        'STATUS': '$status',
                        'FORM NO': '$formNo',
                        'CUS-ID': "$customerId",
                        'CUSTOMER NAME': { $concat: [{ $ifNull: ["$firstName", ""] }, " ", { $ifNull: ["$lastName", ""] }] },
                        'BTB': "$lead.staffId",
                        'SRC': "$lead.mode",
                        'OPEN DATE & TIME': {
                            $dateToString: {
                                format: "%Y-%m-%d %H:%M",
                                date: "$createdAt",
                                timezone: "+05:30"
                            }
                        },
                        'CLOSED DATE & TIME': {
                            $dateToString: {
                                format: "%Y-%m-%d %H:%M",
                                date: { $ifNull: ["$pickupDetails.pickup", new Date(0)] },
                                timezone: "+05:30"
                            }
                        }
                        ,
                        'MOBILE 1': { $ifNull: [{ $arrayElemAt: ['$phone.phone', 0] }, ''] },
                        'MOBILE 2': { $ifNull: [{ $arrayElemAt: ['$phone.phone', 1] }, ''] },
                        'MOBILE 3': { $ifNull: [{ $arrayElemAt: ['$phone.phone', 2] }, ''] },
                        'MSD RENT': "$rentalFee",
                        'OFFER': "$offerPerDay",
                        'DEPOSIT': '$securityDeposit',
                        'DELI CHARGE': '$deliveryDetails.price',
                        'DELIVERY LOCATION': '$deliveryDetails.location',
                        'DELIVERY DETAILS': {
                            $dateToString: {
                                format: "%Y-%m-%d %H:%M",
                                date: { $ifNull: ["$deliveryDetails.delivery", new Date(0)] },
                                timezone: "+05:30"
                            }
                        },
                        'DELIVERY PERSON': {
                            $let: {
                                vars: {
                                    ongoing: {
                                        $first: {
                                            $filter: {
                                                input: "$stageHistory",
                                                as: "stage",
                                                cond: { $eq: ["$$stage.stage", "Ongoing"] }
                                            }
                                        }
                                    }
                                },
                                in: "$$ongoing.staffName"
                            }
                        },
                        'ADVANCE AMT': '$advance.amount',
                        'ADVANCE MODE': '$advance.mode',
                        'START KMS': '$km.start',
                        'START FUEL': '$fuel.start',
                        'END KMS': '$km.end',
                        'END FUEL': '$fuel.end',
                        'TOTAL RUNNED KMS': { $subtract: [{ $ifNull: ['$km.end', 0] }, { $ifNull: ['$km.start', 0] }] },
                        'CONSUMED FUEL': {
                            $cond: [
                                { $gt: [{ $subtract: [{ $ifNull: ['$fuel.end', 0] }, { $ifNull: ['$fuel.start', 0] }] }, 0] },
                                { $subtract: [{ $ifNull: ['$fuel.end', 0] }, { $ifNull: ['$fuel.start', 0] }] },
                                0
                            ]
                        },
                        'EXTRA KMS': '$excess.kmDriven',
                        'EXTRA KMS CHARGE': '$excess.kmCharges',
                        'NO OF LTRS': '$excess.fuelConsumed',
                        'EXTRA FUEL CHARGE': '$excess.fuelCharges',
                        'EXTRA HRS': '$excess.timeUsed',
                        'EXTRA HRS CHARGES': '$excess.timeCharges',
                        'PICKUP CHARGE': '$pickupDetails.price',
                        'PICKUP LOCATION': '$pickupDetails.location',
                        'PICKUP DETAILS': {
                            $dateToString: {
                                format: "%Y-%m-%d %H:%M",
                                date: { $ifNull: ["$pickupDetails.pickup", new Date(0)] },
                                timezone: "+05:30"
                            }
                        },
                        'PICKUP EXECUTIVE': {
                            $let: {
                                vars: {
                                    completed: {
                                        $first: {
                                            $filter: {
                                                input: "$stageHistory",
                                                as: "stage",
                                                cond: { $eq: ["$$stage.stage", "Completed"] }
                                            }
                                        }
                                    }
                                },
                                in: "$$completed.staffName"
                            }
                        },
                        'EXTENSION/CANCELL CHARGE': {
                            $let: {
                                vars: {
                                    charge: {
                                        $first: {
                                            $filter: {
                                                input: "$excessCharges",
                                                as: "item",
                                                cond: { $eq: ["$$item.name", "other"] }
                                            }
                                        }
                                    }
                                },
                                in: "$$charge.amount"
                            }
                        },
                        'FINE': {
                            $let: {
                                vars: {
                                    fine: {
                                        $first: {
                                            $filter: {
                                                input: "$excessCharges",
                                                as: "item",
                                                cond: { $eq: ["$$item.name", "fine"] }
                                            }
                                        }
                                    }
                                },
                                in: "$$fine.amount"
                            }
                        },
                        'DAMAGE CHARGE': {
                            $let: {
                                vars: {
                                    damage: {
                                        $first: {
                                            $filter: {
                                                input: "$excessCharges",
                                                as: "item",
                                                cond: { $eq: ["$$item.name", "damage"] }
                                            }
                                        }
                                    }
                                },
                                in: "$$damage.amount"
                            }
                        },
                        'DAMAGE DESC': {
                            $let: {
                                vars: {
                                    damage: {
                                        $first: {
                                            $filter: {
                                                input: "$excessCharges",
                                                as: "item",
                                                cond: { $eq: ["$$item.name", "damage"] }
                                            }
                                        }
                                    }
                                },
                                in: "$$damage.remarks"
                            }
                        },
                        'TOTAL AMT NEED TO COLLECT FROM CUSTOMER': '$totalCostCollected',
                        'FASTTAG OPEN': '$fastTag.start',
                        'FASTTAG CLOSE': '$fastTag.end',
                        'FASTTAG REFUND': {
                            $max: [
                                { $subtract: [{ $ifNull: ['$fastTag.end', 0] }, { $ifNull: ['$fastTag.start', 0] }] },
                                0
                            ]
                        },
                        'WAIVE OFF': { $ifNull: ['$refund.offer', ''] },
                        'REFUND AMT': '$refund.amount',
                        'REFUND MODE': '$refund.mode',
                        'REFUND DATE': {
                            $dateToString: {
                                format: "%Y-%m-%d %H:%M",
                                date: { $ifNull: ["$pickupDetails.pickup", new Date(0)] },
                                timezone: "+05:30"
                            }
                        },
                        'COST TO COMPANY': '$totalCostCollected',
                        'REMARKS': "$remarks",
                        'FINAL PRICE': { $subtract: [{ $ifNull: ['$rentalFee', 0] }, { $ifNull: ['$offerPerDay', 0] }] },
                        'DAYS': "$totalDays",
                        'TRIP START AMT COLLECTED': {
                            $add: [
                                {
                                    $multiply: [
                                        { $subtract: [{ $ifNull: ['$rentalFee', 0] }, { $ifNull: ['$offerPerDay', 0] }] },
                                        { $floor: '$totalDays' }
                                    ]
                                },
                                {
                                    $cond: [
                                        {
                                            $gte: [
                                                { $subtract: [{ $ifNull: ['$totalDays', 0] }, { $ifNull: [{ $floor: '$totalDays' }, 0] }] },
                                                0.2
                                            ]
                                        },
                                        { $subtract: [{ $divide: [{ $ifNull: ['$rentalFee', 0] }, 2] }, { $ifNull: ['$halfDayOffer', 0] }] },
                                        0
                                    ]
                                },
                                '$securityDeposit'
                            ]
                        },
                        'FREE KMS': {
                            $add: [
                                { $multiply: [{ $floor: { $ifNull: ['$totalDays', 0] } }, { $ifNull: ['$package', 0] }] },
                                {
                                    $cond: [
                                        {
                                            $gte: [
                                                { $subtract: [{ $ifNull: ['$totalDays', 0] }, { $floor: { $ifNull: ['$totalDays', 0] } }] },
                                                0.2
                                            ]
                                        },
                                        { $divide: [{ $ifNull: ['$package', 0] }, 2] },
                                        0
                                    ]
                                }
                            ]
                        },
                        'TOTAL RENT': {
                            $add: [
                                {
                                    $multiply: [
                                        { $subtract: [{ $ifNull: ['$rentalFee', 0] }, { $ifNull: ['$offerPerDay', 0] }] },
                                        { $floor: '$totalDays' }
                                    ]
                                },
                                {
                                    $cond: [
                                        {
                                            $gte: [
                                                { $subtract: [{ $ifNull: ['$totalDays', 0] }, { $floor: { $ifNull: ['$totalDays', 0] } }] },
                                                0.2
                                            ]
                                        },
                                        { $subtract: [{ $divide: [{ $ifNull: ['$rentalFee', 0] }, 2] }, { $ifNull: ['$halfDayOffer', 0] }] },
                                        0
                                    ]
                                }
                            ]
                        },
                        'PROOF': { $ifNull: ['$proofCollected', ''] }
                    }
                }
            ];
            const result = await Booking.aggregate(pipeline);
            if (result?.length) {
                return Responder.sendSuccessData(res, "Customer List", result);
            } else {
                return Responder.sendFailureMessage(res, "No Data Found")
            }
        } catch (error) {
            return Responder.sendFailureMessage(res, "Something went wrong");
        }
    }
    this.customerList = async (req, res) => {
        try {
            const matchStage = {
                ...(req?.body?.search ? {
                    $or: [
                        { customerId: { $regex: req?.body?.search, $options: 'i' } },
                        { firstName: { $regex: req?.body?.search, $options: 'i' } },
                        { "phone.phone": { $regex: req?.body?.search, $options: 'i' } },
                        { "kyc.id": { $regex: req?.body?.search, $options: 'i' } },
                        { "otherKyc.id": { $regex: req?.body?.search, $options: 'i' } },
                        { "email.emailId": { $regex: req?.body?.search, $options: 'i' } },
                    ]
                } : {}),
                ...(req?.body?.status ? { status: req?.body?.status } : {}),
                ...(req?.body?.createdId ? { createdId: req?.body?.createdId } : {}),
                ...(req?.body?.custStatus ? { custStatus: req?.body?.custStatus } : {}),
                ...(req?.body?.custType ? { custType: req?.body?.custType } : {}),
                ...(req?.body?.type ? { type: req?.body?.type } : {}),
                ...(req?.body?.remarks ? { remarks: req?.body?.remarks } : {}),
                ...(req?.body?.from && req?.body?.to
                    ? {
                        createdAt: {
                            $gte: Utils?.convertUTCDate(req?.body?.from),
                            $lte: Utils?.convertUTCEndDate(req?.body?.to)
                        }
                    }
                    : {}
                )
            };
            const sortStage = {
                ...(req?.body?.sortBy === "customerId" ? { customerId: req?.body?.sort ? -1 : 1 } : {}),
                ...(req?.body?.sortBy === "firstName" ? { firstName: req?.body?.sort ? -1 : 1 } : {}),
                ...(req?.body?.sortBy === "createdAt" ? { createdAt: req?.body?.sort ? -1 : 1 } : {}),
            };
            const pipeline = [
                { $match: matchStage },
                {
                    $lookup: {
                        from: 'admins',
                        localField: 'createdId',
                        foreignField: 'adminId',
                        as: 'adminInfo'
                    }
                },
                {
                    $lookup: {
                        from: 'subadmins',
                        localField: 'createdId',
                        foreignField: 'id',
                        as: 'subadminInfo'
                    }
                },
                {
                    $addFields: {
                        createdBy: {
                            $cond: {
                                if: { $gt: [{ $size: "$adminInfo" }, 0] },
                                then: { $arrayElemAt: ["$adminInfo.name", 0] },
                                else: { $arrayElemAt: ["$subadminInfo.name", 0] }
                            }
                        }
                    }
                },
                { $sort: sortStage },
                {
                    $set: {
                        phone: {
                            $sortArray: {
                                input: '$phone',
                                sortBy: { priority: 1 }
                            }
                        }
                    }
                },
                {
                    $project:
                    {
                        _id: 0,
                        CustomerId: '$customerId',
                        CreatedBy: '$createdBy',
                        ReferredBy: '$refferedBy',
                        Type: '$type',
                        CustType: '$custType',
                        FirstName: '$firstName',
                        LastName: '$lastName',
                        // DOB: {
                        //     $dateToString: {
                        //         format: "%Y-%m-%d %H:%M",
                        //         date: "$dob",
                        //         timezone: "+05:30"
                        //     }
                        // },
                        phone1: { $ifNull: [{ $arrayElemAt: ['$phone.phone', 0] }, ''] },
                        phone2: { $ifNull: [{ $arrayElemAt: ['$phone.phone', 1] }, ''] },
                        phone3: { $ifNull: [{ $arrayElemAt: ['$phone.phone', 2] }, ''] },
                        Email: '$email.emailId',
                        DOB: '$dob',
                        Status: '$status',
                        CustStatus: '$custStatus',
                        Remarks: '$remarks',
                    }
                },
            ];
            const result = await Customer.aggregate(pipeline);
            if (result) {
                return Responder.sendSuccessData(res, "Customer List", result);
            } else {
                return Responder.sendFailureMessage(res, "No Data Found")
            }
        } catch (error) {
            return Responder?.sendFailureMessage(res, "Something went wrong");
        }
    };
    this.changeVehicle = async (req, res) => {
        try {
            const data = req?.body;
            const booking = await Booking.findOne({ "bookingId": req?.params?.bookingId }).lean();
            if (booking && booking?.status !== "") {
                if (booking?.carId !== data?.carId) {
                    const checkCar = await Booking.find({ carId: data?.carId, bookingId: { $nin: [req?.params?.bookingId] }, status: { $nin: ['Cancelled', 'Completed'] } }).sort({ bookingId: -1 }).lean();
                    const checkedBooking = checkCar?.filter((element) => {
                        const existingStart = new Date(element.deliveryDetails.delivery);
                        const existingEnd = new Date(element.pickupDetails.pickup);
                        return new Date(booking?.deliveryDetails?.delivery) < existingEnd && new Date(booking?.pickupDetails?.pickup) > existingStart;
                    });
                    if (!checkedBooking?.length) {
                        const bookingUpdate = await DBOperations.UpdateOperation({
                            userId: req?.ourUserId,
                            collection: Booking,
                            document: { documentName: "bookingId", documentId: req?.params?.bookingId },
                            previousData: {
                                msg: "CAR Update",
                                data: { carId: booking?.carId }
                            },
                            currentData: { carId: data?.carId }
                        });
                        if (bookingUpdate?.status) {
                            return Responder?.sendSuccessMessage(res, "Vehicle Changed")
                        } else {
                            return Responder.sendFailureMessage(res, "Error while updating")
                        }
                    } else {
                        return Responder?.sendFailureMessage(res, "Car is not available at this time")
                    }
                } else {
                    return Responder?.sendFailureMessage(res, "There is no change in car id")
                }
            } else {
                return Responder.sendFailureMessage(res, "No Booking Data");
            }
        } catch (err) {
            return Responder.sendFailureMessage(res, "Something went wrong");
        }
    };
    this.carSearch = async (req, res) => {
        try {
            const { bookingId } = req?.params;
            const bookingData = await Booking.findOne({ bookingId }).lean();
            const carList = await Car.find({ status: true }, { _id: 0 }).lean();
            if (carList?.length) {
                const carIds = carList?.map(element => { return element?.id })
                const conflictingBookings = await Booking.find({
                    carId: { $in: carIds },
                    status: { $nin: ['Cancelled', 'Completed'] }
                }).lean();
                const checkedBooking = conflictingBookings?.filter((element) => {
                    const existingStart = new Date(element.deliveryDetails.delivery);
                    const existingEnd = new Date(element.pickupDetails.pickup);
                    return new Date(bookingData?.deliveryDetails?.delivery) < existingEnd && new Date(bookingData?.pickupDetails?.pickup) > existingStart;
                });
                const bookedCarIds = checkedBooking.map((b) => b.carId);
                const availableCars = carList.filter((car) => !bookedCarIds.includes(car.id));
                return Responder.sendSuccessData(res, "Car List", availableCars);
            } else {
                return Responder.sendFailureMessage(res, "Car not found");
            }
        } catch (error) {
            console.error(error);
            return Responder.sendFailureMessage(res, "Something Went Wrong");
        }

    };
    this.changeStatus = async (req, res) => {
        try {
            const data = req?.body;
            const booking = await Booking.findOne({ "bookingId": req?.params?.bookingId }).lean();
            if (booking) {
                const bookingUpdate = await DBOperations.UpdateOperation({
                    userId: req?.ourUserId,
                    collection: Booking,
                    document: { documentName: "bookingId", documentId: req?.params?.bookingId },
                    previousData: {
                        msg: "Status Update",
                        data: { status: booking?.status }
                    },
                    currentData: { status: data?.status }
                });
                if (bookingUpdate?.status) {
                    return Responder?.sendSuccessMessage(res, "Status Changed")
                } else {
                    return Responder.sendFailureMessage(res, "Error while updating")
                }

            } else {
                return Responder.sendFailureMessage(res, "No Booking Data");
            }
        } catch (err) {
            return Responder.sendFailureMessage(res, "Something went wrong");
        }
    };
};

module.exports = new Controller()