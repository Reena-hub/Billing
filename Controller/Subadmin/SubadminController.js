const Subadmin = require('../../Database/Subadmin');
const Utils = require('../../Helper/Utils');
const Responder = require("../../Helper/Responder");
const Config = require('../../Helper/Config');
const uniqid = require('uniqid');
const lead = require('../../Database/Lead');
const Customer = require('../../Database/Customer');
const Booking = require("../../Database/Booking");
const Admin = require("../../Database/Admin");

function Controller() {
    // ============================================Subadmin-Auth======================================================

    this.signInVerify = async (req, res) => {
        try {
            const data = req.body
            const token = uniqid()
            const findData = await Subadmin.findOne({ phone: data?.phone }).lean();
            if (findData) {
                if (findData?.status) {
                    if (findData?.password === Utils?.createHashPwd(data?.password)) {
                        const newToken = Utils?.generateAuthToken(token, new Date().getTime())
                        if (newToken?.success) {
                            const updateAdmin = await Subadmin?.updateOne({ id: findData?.id }, { token: token })
                            if (updateAdmin?.modifiedCount) {
                                return Responder.sendSuccessData(res, "Login Successfull", newToken?.token);
                            } else {
                                return Responder?.sendFailureMessage(res, "Unable to login")
                            }
                        } else {
                            return Responder.sendFailureMessage(res, newToken?.message || "Something went wrong!");
                        }
                    } else {
                        return Responder.sendFailureMessage(res, "Incorrect Password");
                    }
                } else {
                    return Responder.sendFailureMessage(res, "Contect Support");
                }
            } else {
                return Responder.sendFailureMessage(res, "Phone number doesn't exist");
            }
        } catch (error) {
            return Responder.sendFailureMessage(res, "Something Went Wrong");
        }
    };
    this.getLeadList = async (req, res) => {
        try {
            const getList = await lead.find({}, { "_id": 0, "__": 0 }).lean();
            if (getList?.length) {
                getList?.push({ name: "All" })
                return Responder?.sendSuccessData(res, "Name List", getList);
            } else {
                return Responder?.sendFailureMessage(res, "Error while fetching data")
            }
        } catch (err) {
            return Responder?.sendFailureMessage(res, "Something went wrong")
        }
    };
    this.getSearch = async (req, res) => {
        try {
            const data = req?.body;
            let search = {
                ...(data?.status ? { status: true } : { status: false }),
                ...(data?.searchValue ? { $or: [{ "phone": data?.searchValue }, { "id": data?.searchValue }, { "name": data?.searchValue }, { "email": data?.searchValue }] } : {})
            };
            const getList = await Subadmin.find(search, { "_id": 0, "__v": 0, "password": 0 }).sort({ "status": -1 }).skip(Number(req?.params?.page) * 10).limit(10).lean();
            if (getList?.length) {
                return Responder.sendSuccessData(res, "Success", { result: getList });
            } else {
                return Responder.sendFailureMessage(res, "No data found");
            }
        } catch (err) {
            return Responder.sendFailureMessage(res, "Something went wrong")
        }
    };
    this.getSubAdminDetails = async (req, res) => {
        try {
            const getList = await Subadmin.findOne({}, { "_id": 0, "name": 1, "id": 1, "phone": 1, 'email': 1 }).lean();
            if (getList) {
                return Responder.sendSuccessData(res, "Subadmin details", getList);
            } else {
                return Responder.sendFailureMessage(res, "No User Found");
            }
        } catch (error) {
            return Responder.sendFailureMessage(res, "Something went wrong");
        }
    };
    this.logout = async (req, res) => {
        try {
            const id = req.ourUserId;
            const updateAdmin = await Subadmin?.updateOne({ id }, { token: "" })
            if (updateAdmin?.modifiedCount) {
                return Responder.sendSuccessMessage(res, "Successfully Logout");
            } else {
                return Responder?.sendFailureMessage(res, "Unable to logout")
            }
        } catch (error) {
            return Responder.sendFailureMessage(res, "Something Went Wrong");
        }
    };
    this.getReportData = async (req, res) => {
        try {
            const data = req?.body;
            const chosenFieldMap = {
                booked: "bookingGivenBy",
                ongoing: "deliveryBy",
                pending: "pendingBy",
                cancelled: "cancelledBy",
                credit: "deliveryBy",
                closed: "bookingClosedBy"
            };

            const statusMap = {
                booked: "Booked",
                ongoing: "Ongoing",
                pending: "Pending",
                cancelled: "Cancelled",
                credit: "Completed",
                closed: "Completed"
            };

            const chosenField = chosenFieldMap[data?.chosen] || "bookingClosedBy";
            const statusValue = statusMap[data?.chosen] || "Completed";

            let query = { [chosenField]: { "$regex": req?.params?.id, $options: "i" }, status: statusValue };

            if (data?.from?.trim()) {
                const fromDate = new Date(data.from);
                const toDate = data?.to?.trim() ? new Date(data.to) : null;

                if (toDate) {
                    toDate.setDate(toDate.getDate() + 1);
                    query.bookingDate = { $gte: fromDate, $lt: toDate };
                } else {
                    const nextDay = new Date(fromDate);
                    nextDay.setDate(fromDate.getDate() + 1);
                    query.booking_date = {
                        $gte: fromDate,
                        $lt: nextDay
                    };
                }
            }

            if (data?.searchValue?.trim()) {
                const searchRegex = new RegExp(data.searchValue.trim(), "i");
                const customerMatches = await Customer.find({
                    $or: [
                        { "custName": searchRegex },
                        { "phone.phone": searchRegex },
                        { "kyc.id": searchRegex },
                        { "tempAddress.area": searchRegex },
                        { "tempAddress.city": searchRegex },
                        { "perAddress.area": searchRegex },
                        { "perAddress.city": searchRegex },
                        { "customerId": searchRegex },
                        { "email.emailId": searchRegex }
                    ]
                }).select("customerId");
                if (customerMatches?.length) {
                    const custIds = customerMatches.map(c => c.customerId);
                    query.$or = [
                        { "custName": searchRegex },
                        { "customerId": searchRegex },
                        { "bookingId": searchRegex },
                        { "orderId": searchRegex },
                        { "deliveryDetails.location": searchRegex },
                        { "pickupDetails.location": searchRegex },
                        { "carId": searchRegex },
                        ...(custIds.length > 0 ? [{ "customerId": { $in: custIds } }] : [])
                    ];
                } else {
                    return Responder?.sendFailureMessage(res, "Error while fetching data")
                }
            } else {
                const total = await Booking.countDocuments(query);
                const result = await Booking.find(query)
                    .limit(10)
                    .skip((Number(req?.query.pageNo) || 0) * 10)
                    .lean();
                return Responder.sendSuccessData(res, "Data", { result, total });
            }
        } catch (err) {
            return Responder.sendFailureMessage(res, "Something went wrong");
        }
    };
    this.getReport = async (req, res) => {
        try {
            const data = req?.body
            let dateFilter = {};
            if (data?.from?.trim()) {
                const fromDate = new Date(data.from);
                const toDate = data?.to?.trim() ? new Date(data.to) : null;
                if (toDate) {
                    toDate.setDate(toDate.getDate() + 1);
                    dateFilter.booking_date = { $gte: fromDate, $lt: toDate };
                } else {
                    const nextDay = new Date(fromDate);
                    nextDay.setDate(fromDate.getDate() + 1);
                    dateFilter.booking_date = { $gte: fromDate, $lt: nextDay };
                }
            }

            const queries = {
                Ongoing: Booking.countDocuments({ deliveryBy: { $regex: req?.params?.id, $options: "i" }, status: "Ongoing", ...dateFilter }),
                Booked: Booking.countDocuments({ bookingGivenBy: { $regex: req?.params?.id, $options: "i" }, status: "Booked", ...dateFilter }),
                Pending: Booking.countDocuments({ pendingBy: { $regex: req?.params?.id, $options: "i" }, status: "Pending", ...dateFilter }),
                Cancelled: Booking.countDocuments({ cancelledBy: { $regex: req?.params?.id, $options: "i" }, status: "Cancelled", ...dateFilter }),
                Completed: Booking.countDocuments({ closedBy: { $regex: req?.params?.id, $options: "i" }, status: "Completed", ...dateFilter }),
                Credit: Booking.countDocuments({ deliveryBy: { $regex: req?.params?.id, $options: "i" }, status: "Completed", ...dateFilter })
            };
            const [ongoing, booked, pending, cancelled, completed, credit] = await Promise.all([
                queries.Ongoing,
                queries.Booked,
                queries.Pending,
                queries.Cancelled,
                queries.Completed,
                queries.Credit
            ]);
            return Responder.sendSuccessData(res, "Details", {
                Ongoing: ongoing,
                Booked: booked,
                Pending: pending,
                Cancelled: cancelled,
                Completed: completed,
                Credit: credit
            });
        } catch (err) {
            return Responder.sendFailureMessage(res, "Something went wrong");
        }
    };
    this.subadminDetails = async (req, res) => {
        try {
            return Responder.sendSuccessData(res, "Details", req?.user);
        } catch (error) {
            return Responder.sendFailureMessage(res, "Something went wrong");
        }
    };
    this.getSingleStaffReport = async (req, res) => {
        try {
            const staffId = req?.ourUserId
            const { from, to, stage } = req.body;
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
            const name = req?.user?.name;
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
    this.dashboard = async (req, res) => {
        try {
            const count = await Utils?.getDashboardCounts(req?.body?.chosen, req?.body?.from, req?.body?.to)
            if (count?.success) {
                return Responder?.sendSuccessData(res, "Count", { customer: count?.data?.customer, booking: count?.data?.booking })
            } else {
                return Responder?.sendFailureMessage(res, count?.message)
            }
        } catch (err) {
            return Responder?.sendFailureMessage(res, "Something went wrong")
        }
    }
};

module.exports = new Controller()