const { body, query, param } = require('express-validator');

function Validate() {

    this.signInVerify = () => {
        return [
            body('phone').exists().withMessage('phone is not exist').bail()
                .isString().withMessage('phone must to be String').bail()
                .trim().not().isEmpty().withMessage('phone must not to be empty').bail()
                .matches(/^[0-9]{10}/).withMessage('phone is need a mixed character and number'),
            body('password').exists().withMessage('password is not exist').bail()
                .notEmpty().withMessage('password must not to be empty').bail()
                .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[!@#$%^&*])(?=.{8,})/).withMessage('password is need a mixed character and number'),
        ]
    };
    this.getSearch = () => {
        return [
            param('page')
                .exists().withMessage("Page Number is required").bail()
                .isNumeric().withMessage("Page must to be Numeric"),
            body("status")
                .exists().withMessage("Status is required").bail()
                .notEmpty().withMessage('Status must not be empty').bail(),
            body("searchValue")
                .optional()
                .isString().withMessage("Search Value must be a string")
        ]
    };
    this.getReportData = () => {
        return [
            param('id')
                .exists().withMessage('Id is required').bail()
                .isString().withMessage('ID must be a string'),
            query('page').exists().withMessage("Page is required").bail()
                .isNumeric().withMessage("Invalid page").bail()
                .custom((value) => {
                    if (Number(value) <= 0) {
                        throw new Error("Page number must be greater than 0");
                    }
                    return true;
                }),
            body('from').exists().withMessage("From is required").bail()
                .isDate({ format: "dd-mm-yyyy", delimiters: ["-"], strictMode: true }).withMessage("from must to be Date Format"),
            body('to').exists().withMessage("To is required").bail()
                .isDate({ format: "dd-mm-yyyy", delimiters: ["-"], strictMode: true }).withMessage("from must to be Date Format"),
            body('chosen').optional().isString().withMessage("Chosen by must be a string"),
            body('searchValue').optional().isString().withMessage("Search value must be string"),
        ]
    };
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
    this.report = () => {
        return [
            param('id')
                .exists().withMessage('Id is required').bail()
                .isString().withMessage('ID must be a string'),
            body('from')
                .optional().isDate({ format: "dd-mm-yyyy", delimiters: ["-"], strictMode: true }).withMessage("from must to be Date Format"),
            body('to')
                .optional().isDate({ format: "dd-mm-yyyy", delimiters: ["-"], strictMode: true }).withMessage("to must to be Date Format"),
        ]
    };
    this.dashboard = () => {
        return [
            body('chosen').exists().withMessage('chosen is not exist').bail()
                .isString().withMessage('chosen must to be String').bail()
                .isIn(['today', 'month', 'week', 'year']).withMessage("Chosen is invalid").bail(),
        ]
    }
};

module.exports = new Validate()