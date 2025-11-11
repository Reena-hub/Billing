const mongoose = require("mongoose");
const Config = require('../Helper/Config');
function MultiDBConnection() {
    this.createConnection = () => {
        mongoose.set("strictQuery", false);
        mongoose.connect(Config?.URL?.DB_URL, {
            // useNewUrlParser: true, useUnifiedTopology: true,                              
            serverSelectionTimeoutMS: 10000
        }).then(() => {
            console.log("DB Connected");
        }).catch((e) => {
            console.log(e);
        })
    }
}

module.exports = new MultiDBConnection();