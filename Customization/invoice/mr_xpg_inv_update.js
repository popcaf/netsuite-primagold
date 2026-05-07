/**
 * @NApiVersion 2.1
 * @NScriptType MapReduceScript
 */
define(['N/https', 'N/log', 'N/record', 'N/runtime', 'N/search'],
    /**
 * @param{https} https
 * @param{log} log
 * @param{record} record
 * @param{runtime} runtime
 * @param{search} search
 */
    (https, log, record, runtime, search) => {
        /**
         * Defines the function that is executed at the beginning of the map/reduce process and generates the input data.
         * @param {Object} inputContext
         * @param {boolean} inputContext.isRestarted - Indicates whether the current invocation of this function is the first
         *     invocation (if true, the current invocation is not the first invocation and this function has been restarted)
         * @param {Object} inputContext.ObjectRef - Object that references the input data
         * @typedef {Object} ObjectRef
         * @property {string|number} ObjectRef.id - Internal ID of the record instance that contains the input data
         * @property {string} ObjectRef.type - Type of the record instance that contains the input data
         * @returns {Array|Object|Search|ObjectRef|File|Query} The input data to use in the map/reduce process
         * @since 2015.2
         */

        const getInputData = (inputContext) => {
            try {
                const data = runtime.getCurrentScript().getParameter({ name: "custscript_mr_xpg_inv_update_params" });
                log.debug('data', data);

                return [data];
            } catch (error) {
                log.debug('error', error);

                return [];
            }
        }

        /**
         * Defines the function that is executed when the map entry point is triggered. This entry point is triggered automatically
         * when the associated getInputData stage is complete. This function is applied to each key-value pair in the provided
         * context.
         * @param {Object} mapContext - Data collection containing the key-value pairs to process in the map stage. This parameter
         *     is provided automatically based on the results of the getInputData stage.
         * @param {Iterator} mapContext.errors - Serialized errors that were thrown during previous attempts to execute the map
         *     function on the current key-value pair
         * @param {number} mapContext.executionNo - Number of times the map function has been executed on the current key-value
         *     pair
         * @param {boolean} mapContext.isRestarted - Indicates whether the current invocation of this function is the first
         *     invocation (if true, the current invocation is not the first invocation and this function has been restarted)
         * @param {string} mapContext.key - Key to be processed during the map stage
         * @param {string} mapContext.value - Value to be processed during the map stage
         * @since 2015.2
         */

        const map = (mapContext) => {
            let value = mapContext.value;
            try {
                var data = JSON.parse(value);
                let objectKeys = Object.keys(data);
                log.debug('objectKeys length', objectKeys.length);

                let custId, invoiceNum;

                for (let objKeys in objectKeys) {
                    objectKeys = Object.keys(data[objKeys]);
                    // let objAddrKeys = Object.keys(requestBody.addressBook);
                    // log.debug('objAddrKeys', objAddrKeys);
                    // let objAddrItemsKeys = Object.keys(requestBody.addressBook.items);
                    // log.debug('objAddrItemsKeys', objAddrItemsKeys);
                    // log.debug('objectKeys Length', objectKeys.length);
                    // log.debug('requestBody Length', requestBody.length);

                    let objectValues = {};
                    let invoiceUpdate;
                    for (let i in objectKeys) {

                        objectValues[objectKeys[i]] = data[objKeys][objectKeys[i]];

                        invoiceNum = invoiceId(objectValues.internalid);
                    }
                    log.debug('objectValues', objectValues);
                    log.debug('invoiceNum', invoiceNum);

                    invoiceUpdate = record.load({
                        type: record.Type.INVOICE,
                        id: invoiceNum[0]?.internalid,
                        // isDynamic: true,
                    });

                    let objectValuesKeys = Object.keys(objectValues);
                    log.debug('objectValuesKeys', objectValuesKeys);

                    let subrec;
                    for (let obj in objectValuesKeys) {
                        //     // log.debug('obj', obj);

                        //     // log.debug('objectValues[obj]', objectValuesKeys[obj])
                        if (objectValuesKeys[obj] == 'items') {
                            let item = objectValues[objectValuesKeys[obj]];
                            log.debug(`item = ${item.length}`, item);
                            let items, inventorydetail, inventoryassignment;
                            for (let quat in item) {
                                items = Object.keys(item[quat]);
                                // items = items.slice(0, items.length - 1);
                            }
                            log.debug('items', items);
                            // let itemKeys;

                            log.debug('inventorydetail', inventorydetail);
                            log.debug('inventoryassignment', inventoryassignment);
                            for (let keys in item) {
                                inventorydetail = item[keys].inventorydetail;
                                inventoryassignment = inventorydetail[0].inventoryassignment;

                                // log.debug('keys', item[keys]);

                                for (let i in items) {
                                    log.debug('items', items[i]);
                                    log.debug('item', item[keys][items[i]]);

                                    //     itemKeys = Object.keys(item[i]);
                                    // log.debug('keys', keys);
                                    if (items[i] != "inventorydetail") {
                                        invoiceCreate.setSublistValue({
                                            sublistId: 'item',
                                            fieldId: items[i],
                                            value: item[keys][items[i]],
                                            line: keys
                                        });
                                    }

                                    // invoiceCreate.setSublistValue({
                                    //     sublistId: 'item',
                                    //     fieldId: items[i],
                                    //     value: item[0][items[i]],
                                    //     line: 0
                                    // });
                                }
                                subrec = invoiceCreate.getSublistSubrecord({
                                    sublistId: 'item',
                                    fieldId: 'inventorydetail',
                                    line: keys
                                });
                                for (let invt in inventoryassignment) {


                                    subrec.setSublistValue({
                                        sublistId: 'inventoryassignment',
                                        fieldId: 'receiptinventorynumber',
                                        value: inventoryassignment[invt].receiptinventorynumber,
                                        line: invt
                                    })

                                    subrec.setSublistValue({
                                        sublistId: 'inventoryassignment',
                                        fieldId: 'inventorystatus',
                                        value: inventoryassignment[invt].invnetorystatus,
                                        line: invt
                                    })
                                }

                                // log.debug('subrec', subrec);
                            }
                            log.debug('subrec', subrec);




                        }

                        invoiceUpdate.setValue({
                            fieldId: objectValuesKeys[obj],
                            value: objectValues[objectValuesKeys[obj]]
                        });
                    }

                    custId = invoiceUpdate.save();

                }

                return {
                    status: 'success',
                    message: 'Invoice Record Created',
                    custId: custId,
                    // custMember: custMemTotal
                }
            } catch (error) {
                log.debug('Error', error);
                return {
                    status: error,
                    message: `Invoice Create Error ${error.message}`,
                }
            }
        }

        /**
         * Defines the function that is executed when the reduce entry point is triggered. This entry point is triggered
         * automatically when the associated map stage is complete. This function is applied to each group in the provided context.
         * @param {Object} reduceContext - Data collection containing the groups to process in the reduce stage. This parameter is
         *     provided automatically based on the results of the map stage.
         * @param {Iterator} reduceContext.errors - Serialized errors that were thrown during previous attempts to execute the
         *     reduce function on the current group
         * @param {number} reduceContext.executionNo - Number of times the reduce function has been executed on the current group
         * @param {boolean} reduceContext.isRestarted - Indicates whether the current invocation of this function is the first
         *     invocation (if true, the current invocation is not the first invocation and this function has been restarted)
         * @param {string} reduceContext.key - Key to be processed during the reduce stage
         * @param {List<String>} reduceContext.values - All values associated with a unique key that was passed to the reduce stage
         *     for processing
         * @since 2015.2
         */
        const reduce = (reduceContext) => {

        }


        /**
         * Defines the function that is executed when the summarize entry point is triggered. This entry point is triggered
         * automatically when the associated reduce stage is complete. This function is applied to the entire result set.
         * @param {Object} summaryContext - Statistics about the execution of a map/reduce script
         * @param {number} summaryContext.concurrency - Maximum concurrency number when executing parallel tasks for the map/reduce
         *     script
         * @param {Date} summaryContext.dateCreated - The date and time when the map/reduce script began running
         * @param {boolean} summaryContext.isRestarted - Indicates whether the current invocation of this function is the first
         *     invocation (if true, the current invocation is not the first invocation and this function has been restarted)
         * @param {Iterator} summaryContext.output - Serialized keys and values that were saved as output during the reduce stage
         * @param {number} summaryContext.seconds - Total seconds elapsed when running the map/reduce script
         * @param {number} summaryContext.usage - Total number of governance usage units consumed when running the map/reduce
         *     script
         * @param {number} summaryContext.yields - Total number of yields when running the map/reduce script
         * @param {Object} summaryContext.inputSummary - Statistics about the input stage
         * @param {Object} summaryContext.mapSummary - Statistics about the map stage
         * @param {Object} summaryContext.reduceSummary - Statistics about the reduce stage
         * @since 2015.2
         */
        const summarize = (summaryContext) => {

        }

        const invoiceId = (id) => {
            try {
                var invoiceSearchObj = search.create({
                    type: record.Type.INVOICE,
                    filters:
                        [
                            ["internalid", "anyof", id],
                            "AND",
                            ["mainline", "is", "T"],
                            
                        ],
                    columns:
                        [
                            'internalid'
                        ]
                });

                var results = []
                var i = 0
                var resultSet = invoiceSearchObj.run();
                do {
                    slice = resultSet.getRange({ start: i, end: i + 1000 });
                    // slice.forEach(function (row) {
                    //     var resultObj = {};
                    //     row.columns.forEach(function (column) {
                    //         resultObj[column.name] = row.getValue(column);
                    //     });
                    //     results.push(resultObj);
                    //     i++;
                    // });
                    i += 1000;
                } while (slice.length >= 1000);

                results = slice.map(e => {
                    return {
                        internalid: e.getValue('internalid'),
                    }
                })

                return results;

            } catch (error) {
                log.debug('Search Customer Record Error', error)
                return []

            }
        }

        return {getInputData, map, reduce, summarize}

    });
