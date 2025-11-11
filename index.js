const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const bodyParser = require("body-parser");
const Config = require("./Helper/Config")
const app = express();
const PORT = Config?.PORT;
const MultiDBConnection = require('./Database/MultiConnection');
MultiDBConnection.createConnection();
const Middleware = require("./Helper/Middleware");

app.use(helmet());
app.use(bodyParser.json({ limit: "50mb" }));
app.use(bodyParser.urlencoded({ limit: "50mb", extended: true, parameterLimit: 1000000 }));
app.use((err, req, res, next) => err ? res.status(400).send({ success: false, message: "Error on parsing data!" }) : next());
app.use(cors({ origin: "*" }));

app.use("/auth-admin", require("./Controller/Admin/AdminAuthRouter"));
app.use("/admin", Middleware?.checkUser, require("./Controller/Admin/AdminRouter"));
app.use("/auth-staff", require("./Controller/Subadmin/SubadminAuthRouter"));
app.use("/staff", Middleware?.checkUser, require("./Controller/Subadmin/SubadminRouter"));

app.listen(PORT, () => {
    console.log(`Server is running on ${PORT}`);
});
