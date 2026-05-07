/**
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 */
define(['N/currentRecord', 'N/error', 'N/https', 'N/log', 'N/record', 'N/runtime', 'N/search'],
    /**
 * @param{currentRecord} currentRecord
 * @param{error} error
 * @param{file} file
 * @param{https} https
 * @param{log} log
 * @param{record} record
 * @param{runtime} runtime
 * @param{search} search
 */
    (currentRecord, error, https, log, record, runtime, search) => {
        /**
         * Defines the function definition that is executed before record is loaded.
         * @param {Object} scriptContext
         * @param {Record} scriptContext.newRecord - New record
         * @param {string} scriptContext.type - Trigger type; use values from the context.UserEventType enum
         * @param {Form} scriptContext.form - Current form
         * @param {ServletRequest} scriptContext.request - HTTP request information sent from the browser for a client action only.
         * @since 2015.2
         */
        const beforeLoad = (scriptContext) => {
            try {
                const form = scriptContext.form;
                // log.debug('form', form);
                const rec = scriptContext.newRecord;
                // log.debug('rec', rec);

                let condition = searchINVHeader(rec.id);
                log.debug('condition', condition);

                if(condition[0]?.type == 5 && condition[0]?.api == false) {
                    form.clientScriptModulePath = './cs_xpg_ctrl_report.js';
                    if (scriptContext.type == scriptContext.UserEventType.VIEW) {
                        form.addButton({
                            id: 'custpage_print_invoice',
                            label: 'Print Tax Invoice',
                            functionName: `printinvoice(${rec.id})`
                        })
                    }
                }

            } catch (error) {
                log.debug('Create Button Error', error)
            }
        }

        /**
         * Defines the function definition that is executed before record is submitted.
         * @param {Object} scriptContext
         * @param {Record} scriptContext.newRecord - New record
         * @param {Record} scriptContext.oldRecord - Old record
         * @param {string} scriptContext.type - Trigger type; use values from the context.UserEventType enum
         * @since 2015.2
         */
        const beforeSubmit = (scriptContext) => {

        }

        /**
         * Defines the function definition that is executed after record is submitted.
         * @param {Object} scriptContext
         * @param {Record} scriptContext.newRecord - New record
         * @param {Record} scriptContext.oldRecord - Old record
         * @param {string} scriptContext.type - Trigger type; use values from the context.UserEventType enum
         * @since 2015.2
         */
        const afterSubmit = (scriptContext) => {
            try {
                const form = scriptContext.form;
                // log.debug('form', form);
                const rec = scriptContext.newRecord;

                let adjustment = searchINVHeader(rec.id);
                log.debug('adjustment', adjustment);

                let item = searchItem(rec.id);
                log.debug('item', item);

                let items = adjItem(rec.id);
                log.debug('items', items);

                let detail = adjDetail(rec.id);
                log.debug('detail', detail);

                if(adjustment[0]?.api == true) {
                    const inventoryCreate = record.create({
                        type: record.Type.INVENTORY_ADJUSTMENT,
                        // isDynamic: true,
                    });

                    inventoryCreate.setValue({
                        fieldId: 'custbody_pm_create_from_api',
                        value: true
                    });
    
                    inventoryCreate.setValue({
                        fieldId: 'customer',
                        value: adjustment[0]?.entity
                    });
            
                    inventoryCreate.setValue({
                        fieldId: 'department',
                        value: adjustment[0]?.dept
                    });
            
                    inventoryCreate.setValue({
                        fieldId: 'adjlocation',
                        value: adjustment[0]?.locate
                    })
            
                    inventoryCreate.setValue({
                        fieldId: 'account',
                        value: adjustment[0]?.acct
                    })
    
                    item.forEach((e, i) => {
                        inventoryCreate.setSublistValue({
                            sublistId: 'inventory',
                            fieldId: 'item',
                            line: i,
                            value: e.item
                        });
            
                        inventoryCreate.setSublistValue({
                            sublistId: 'inventory',
                            fieldId: 'location',
                            line: i,
                            value: e.locate
                        });
            
                        inventoryCreate.setSublistValue({
                            sublistId: 'inventory',
                            fieldId: 'adjustqtyby',
                            line: i,
                            value: e.qty
                        });
            
                        inventoryCreate.setSublistValue({
                            sublistId: 'inventory',
                            fieldId: 'department',
                            line: i,
                            value: e.dept
                        });
            
                        var subrec = inventoryCreate.getSublistSubrecord({
                            sublistId: 'inventory',
                            fieldId: 'inventorydetail',
                            line: i,
                        });
            
                        for (var j = 0; j < items[i]?.qty; j++) {
            
                            subrec.setSublistValue({
                                sublistId: 'inventoryassignment',
                                fieldId: 'receiptinventorynumber',
                                line: j,
                                value: detail[i]?.invtNum + `${j}`
                            })
            
                            subrec.setSublistValue({
                                sublistId: 'inventoryassignment',
                                fieldId: 'quantity',
                                line: j,
                                value: 1
                            });
                        }
                    });
    
                    let invt = inventoryCreate.save();
                }
                
            } catch (error) {
                log.debug('error', error);
            }
        }

        function searchINVHeader(id) {
            try {
                var invoiceSearchObj = search.create({
                    type: "invoice",
                    filters:
                        [
                            ["mainline", "is", "T"],
                            "AND",
                            ["internalid", "anyof", id],
                        ],
                    columns:
                        [
                            "internalid",
                            "entity",
                            "account",
                            "department",
                            "cseg_pm_channel",
                            "location",
                            "cseg_xpm_product_bn",
                            "custbody_pm_ar_invoice_type",
                            "custbody_pm_create_from_api"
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
                } while (slice.length >= 1000);

                results = slice.map(e => {
                    return {
                        internalid: e.getValue('internalid'),
                        type: e.getValue('custbody_pm_ar_invoice_type'),
                        api: e.getValue('custbody_pm_create_from_api'),
                        entity: e.getValue('entity'),
                        acct: e.getValue('account'),
                        dept: e.getValue('department'),
                        channel: e.getValue('cseg_pm_channel'),
                        locate: e.getValue('location'),
                        product: e.getValue('cseg_xpm_product_bn')
                    }
                })

                return results;

            } catch (error) {
                log.debug('search Inv Header Error', error)
                return []

            }
        }

        const searchItem = (id) => {
            try {
                var purchaserequisitionSearchObj = search.create({
                    type: "invoice",
                    filters:
                        [
                            ["internalid", "anyof", id],
                            "AND",
                            ["mainline", "is", "F"],
                            "AND",
                            ["taxline", "is", "F"],
                            "AND",
                            ["cogs", "is", "F"]
                        ],
                    columns:
                        [
                            "internalid",
                            "item",
                            "location",
                            "department",
                            // "channel",
                            "cseg_xpm_product_bn",
                            "quantity"
                            // search.createColumn({
                            //     name: "displayname",
                            //     join: "item"
                            // }),
                            // "memo",
                            // "custcol_pm_gold_weight_exempt",
                            // "custcol_xpm_item_weight",
                            // "amount",
                            // "quantity",
                            // "custcol_pm_gold_value_exempt",
                            // "taxamount",
                            // // "subtotal"
                            // "custcol_pm_gold_deduction_amount",
                        ]
                });

                var results = []
                var i = 0
                var resultSet = purchaserequisitionSearchObj.run();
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
                        item: e.getValue("item"),
                        locate: e.getValue("location"),
                        dept: e.getValue("department"),
                        product: e.getValue("cseg_xpm_product_bn"),
                        qty: e.getValue("quantity")
                        // name: e.getValue({
                        //     name: "displayname",
                        //     join: "item"
                        // }),
                        // desc: e.getValue("memo"),
                        // exptVat: e.getValue("custcol_pm_gold_weight_exempt"),
                        // weight: e.getValue("custcol_xpm_item_weight"),
                        // amount: e.getValue("amount"),
                        // qty: e.getValue("quantity"),
                        // exptGold: e.getValue("custcol_pm_gold_value_exempt"),
                        // gross: e.getValue("taxamount"),
                        // // subtotal: e.getValue("subtotal")
                        // gold: e.getValue("custcol_pm_gold_deduction_amount")
                    }
                })
                return results;

            } catch (error) {
                log.debug('searchItem Error', error)
                return []

            }
        }

        function adjItem(id) {
            try {
                var inventoryadjustmentSearchObj = search.create({
                    type: "invoice",
                    // settings: [{ "name": "consolidationtype", "value": "ACCTTYPE" }, { "name": "includeperiodendtransactions", "value": "F" }],
                    filters:
                        [
                            // ["type", "anyof", "InvAdjst"],
                            // "AND",
                            ["internalid", "anyof", id],
                            "AND",
                            ["mainline", "is", "F"],
                            "AND",
                            ["taxline", "is", "F"],
                            "AND",
                            ["cogs", "is", "F"]
                        ],
                    columns:
                        [
                            "internalid",
                            "item",
                            "location",
                            "quantity",
                            "department",
                        ]
                });
    
                var results = []
                var i = 0
                var resultSet = inventoryadjustmentSearchObj.run();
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
                        internalid: e.getValue("internalid"),
                        item: e.getValue("item"),
                        locate: e.getValue("location"),
                        qty: e.getValue("quantity"),
                        dept: e.getValue("department"),
                    }
                })
    
                return results;
    
            } catch (error) {
                log.debug('Search inventory transfer error', error);
            }
        }

        function adjDetail(id) {
            try {
                var inventoryadjustmentSearchObj = search.create({
                    type: "invoice",
                    // settings: [{ "name": "consolidationtype", "value": "ACCTTYPE" }, { "name": "includeperiodendtransactions", "value": "F" }],
                    filters:
                        [
                            // ["type", "anyof", "InvAdjst"],
                            // "AND",
                            ["internalid", "anyof", id],
                            "AND",
                            ["mainline", "is", "F"],
                            "AND",
                            ["taxline", "is", "F"],
                            "AND",
                            ["cogs", "is", "F"]
                        ],
                    columns:
                        [
                            "internalid",
                            search.createColumn({
                                name: "inventorynumber",
                                join: "inventoryDetail"
                            }),
                            search.createColumn({
                                name: "status",
                                join: "inventoryDetail"
                            }),
                            search.createColumn({
                                name: "item",
                                join: "inventoryDetail"
                            }),
                            search.createColumn({
                                name: "itemcount",
                                join: "inventoryDetail"
                            }),
                            search.createColumn({
                                name: "quantity",
                                join: "inventoryDetail"
                            })
                        ]
                });
    
                var results = []
                var i = 0
                var resultSet = inventoryadjustmentSearchObj.run();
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
                        internalid: e.getValue("internalid"),
                        invtNum: e.getValue({
                            name: "inventorynumber",
                            join: "inventoryDetail"
                        }),
                        invtStat: e.getValue({
                            name: "status",
                            join: "inventoryDetail"
                        }),
                        invtQty: e.getValue({
                            name: "quantity",
                            join: "inventoryDetail"
                        })
                    }
                })
    
                return results;
    
            } catch (error) {
                log.debug('Search inventory transfer error', error);
            }
        }

        return { beforeLoad, beforeSubmit, afterSubmit }

    });
