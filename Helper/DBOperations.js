const UserLog = require("../Database/Log");

function DBOperations() {
    this.CreateOperation = async (operationData) => {
        let success = false;
        let operation;
        try {
            const { userId, collection, document, previousData, currentData } = operationData;
            if (!userId || !collection || !currentData || !document?.documentName || !document?.documentId) {
                return { status: false, error: "Missing required fields in operationData." };
            }
            operation = await collection.create([currentData]);
            if (operation && operation.length) {
                const log = await UserLog.create({ id: userId, collectionName: collection.modelName, documentName: document?.documentName, documentId: document?.documentId, action: "Write", previousData });
                if (log) {
                    success = true;
                } else {
                    throw new Error("Failed to create log entry");
                }
            } else {
                throw new Error("Create operation failed");
            }
        } catch (error) {
            console.error(error);
        } finally {
            return success ? { status: true, data: operation } : { status: false, error: "Operation failed" };
        }
    };


    this.UpdateOperation = async (operationData) => {
        const { userId, collection, document, previousData, currentData } = operationData;
        if (!userId || !collection || !currentData, !document?.documentName, !document?.documentId) {
            return { status: false, error: "Missing required fields in operationData." };
        }
        let success = false;
        let operation;
        try {
            operation = await collection.updateOne({ [document?.documentName]: document?.documentId }, { $set: currentData });
            if (operation.modifiedCount > 0) {
                const log = await UserLog.create({ id: userId, collectionName: collection.modelName, documentName: document?.documentName, documentId: document?.documentId, action: "Update", previousData });
                if (log) {
                    success = true;
                } else {
                    throw new Error("Failed to create log entry");
                }
            } else {
                throw new Error("Update operation failed.");
            }
        } catch (error) {
        } finally {
            return success ? { status: true, data: operation } : { status: false, error: "Updation Failed" };
        }
    };


    this.UpdateManyOperation = async (operationData) => {
        const { userId, collection, document, previousData, currentData } = operationData;
        if (!userId || !collection || !currentData, !document?.documentName, !document?.documentId) {
            return { status: false, error: "Missing required fields in operationData." };
        }
        let success = false;
        let operation;
        try {
            operation = await collection.updateMany({ [document?.documentName]: document?.documentId }, currentData);
            if (operation.acknowledged) {
                const log = await UserLog.create({ id: userId, collectionName: collection.modelName, documentName: document?.documentName, documentId: document?.documentId, action: "Update", previousData });
                if (log) {
                    success = true;
                } else {
                    throw new Error("Failed to create log entry");
                }
            } else {
                throw new Error("Update operation failed.");
            }
        } catch (error) {
            console.log(error);
        } finally {
            return success ? { status: true, data: operation } : { status: false, error: "Updation Failed" };
        }
    };
}

module.exports = new DBOperations();