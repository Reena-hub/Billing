require("dotenv").config();
const env = process.env

module.exports = {
    URL: {
        DB_URL: env.DB_URL,
        SMS_URL: env.SMS_URL,
        WHATSAPP_URL: env.WHATSAPP_URL
    },
    KEY: {
        WHATSAPP_KEY: env.WHATSAPP_KEY,
        SMS: env.SMS_KEY
    },
    CLOUDINARY: {
        CLOUD_NAME: env?.CLOUD_NAME,
        API_KEY: env?.CLOUD_API_KEY,
        API_SECRET: env?.CLOUD_API_SECRET
    },
    TEMPLATE: {
        SMS: {
            ADMIN: {
                OTP: "MSDCARS",
                WELCOME: "SMSNEW"
            }
        }
    },
    AWS: {
        AWS_ACCESS_KEY_ID: env.AWS_ACCESS_KEY_ID,
        AWS_SECRET_ACCESS_KEY: env.AWS_SECRET_ACCESS_KEY
    },
    DECENTRO: {
        DECENTRO_CLIENT_ID: env.DECENTRO_CLIENT_ID,
        DECENTRO_CLIENT_SECRET: env.DECENTRO_CLIENT_SECRET,
        DECENTRO_MODULE_SECRET: env.DECENTRO_MODULE_SECRET,
        DECENTRO_URL: env.DECENTRO_URL,
    },
    EMAIL: {
        EMAIL_ID: env.EMAIL_ID,
        EMAIL: env.EMAIL_NAME,
        OTP: "./Helper/html/verification.html",
    },
    PORT: env.PORT,
    CUSTOMER_URL: env.CUSTOMER_URL,
    ADMIN_SECRET_KEY: env?.ADMIN_SECRET_KEY,
    ACCESS_TOKEN: env?.ACCESS_TOKEN,
    CUSTOMER_SECRET_KEY: env?.CUSTOMER_SECRET_KEY
}