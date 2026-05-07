/**
 * @NApiVersion 2.x
 * @NScriptType Suitelet
 * @NModuleScope Public
 */
define(['N/ui/serverWidget', 'N/redirect', 'N/task', 'N/https', 'N/url', 'N/search', 'N/record', 'N/runtime', 'N/file'],
    function (serverWidget, redirect, task, https, url, search, record, runtime, file) {
        function CreateProjectProcessPage(context) {
            try {
                if (context.request.method == 'GET') {
                    //create form
                    var params = context.request.parameters;
                    var form = serverWidget.createForm({
                        title: 'Stock Card Report',
                        hideNavBar: false
                    });

                    form.clientScriptModulePath = './cs_inpth_stock_card.js';


                    setupPrimarySection(form, params);
                    form.addSubmitButton('Submit');
                    context.response.writePage(form);
                } else { //POST
                    var params = context.request.parameters;
                    log.debug({
                        title: 'Start serverside ',
                        details: 'params=' + JSON.stringify(params)
                    })


                    var st = params.custpage_status_id || '';
                    if (!st) {

                        // Save in Stock Card Status Record
                        var stockCardRecord = record.create({
                            type: 'customrecord_inpth_stock_card_status',
                            isDynamic: true
                        });

                        stockCardRecord.setValue({
                            fieldId: 'custrecord_inpth_stc_status',
                            value: 'Pending'
                        });

                        st = stockCardRecord.save();

                        
                        var mrTask = task.create({
                            taskType: task.TaskType.MAP_REDUCE,
                            scriptId: "customscript_mr_stock_card_data_vx",
                            deploymentId: "customdeploy_mr_stock_card_data_vx",
                            params: {
                                "custscript_stock_card_location_vx": params.custpage_location,
                                // "custscript_stock_card_subsidiary_vx": params.custpage_subsidiary,
                                "custscript_stock_card_start_vx": params.custpage_start_date,
                                "custscript_stock_card_end_vx": params.custpage_end_date,
                                "custscript_runner_userid_vx": runtime.getCurrentUser().id,
                                "custscript_stock_card_id_vx": st,
                                "custscript_stock_card_item_vx": params.custpage_item,
                                "custscript_stock_card_serial_vx": params.custpage_serial,
                                "custscript_stock_card_product_vx": params.custpage_product,
                                "custscript_stock_card_trans_type_vx": params.custpage_transaction_type
                            }
                        });

                        var mrTaskId = mrTask.submit();
                        var taskStatus = task.checkStatus(mrTaskId);
                        log.debug("taskStatus", taskStatus);


                        if (taskStatus.status === "FAILED") {
                            //Send Email or Do as required
                        }


                    }

                    // Create New Page
                    var form = serverWidget.createForm({
                        title: 'Stock Card Report',
                        hideNavBar: false
                    });
                    form.clientScriptModulePath = './cs_inpth_stock_card.js';


                    var statusid = form.addField({
                        id: 'custpage_status_id',
                        type: serverWidget.FieldType.TEXT,
                        label: 'Id'
                    })

                    statusid.updateDisplayType({
                        displayType: serverWidget.FieldDisplayType.DISABLED
                    })

                    statusid.defaultValue = st.toString();

                    var status = form.addField({
                        id: 'custpage_status',
                        type: serverWidget.FieldType.TEXT,
                        label: 'Status'
                    })

                    status.updateDisplayType({
                        displayType: serverWidget.FieldDisplayType.DISABLED
                    })

                    var stcrec = record.load({
                        type: 'customrecord_inpth_stock_card_status',
                        id: st
                    })


                    status.defaultValue = stcrec.getValue('custrecord_inpth_stc_status')

                    var fileSt = stcrec.getValue('custrecord_inpth_stc_file')
                    if (fileSt) {
                        var fileObj = file.load({
                            id: fileSt
                        });
                        form.addButton({
                            id: 'custpage_download',
                            label: 'Download',
                            functionName: 'downloadFile(' + JSON.stringify(fileObj) + ')'
                        })
                        // var url = fileObj.url;
                        // var link = form.addField({
                        //     id: 'custpage_file_link',
                        //     type: serverWidget.FieldType.INLINEHTML,
                        //     label: 'File'
                        // });
                        // link.defaultValue = '<a href="' + url + '" target="_blank">Download</a>';
                    }

                    form.addButton({
                        id: 'custpage_back',
                        label: 'Back',
                        functionName: 'goBack()'
                    })
                    form.addSubmitButton('Refresh');
                    context.response.writePage(form);

                    // var scheme = 'https://';
                    // var host = url.resolveDomain({
                    //     hostType: url.HostType.APPLICATION
                    // });

                    // var myURL = scheme + host + '/app/common/scripting/mapreducescriptstatus.nl?sortcol=dcreated&sortdir=DESC&date=TODAY&scripttype=' + taskStatus.scriptId;
                    // log.debug({
                    //     title: 'myURL',
                    //     details: JSON.stringify(myURL)
                    // })

                    // redirect.redirect({
                    //     url: myURL
                    // });
                }
            } catch (ex) {
                log.error("Error in Suitelet", JSON.stringify(ex));
            }
        }


        /**
         * setting up header values
         * @param {object} form
         */
        function setupPrimarySection(form, params) {
            // create group
            var etcFieldgroup = form.addFieldGroup({
                id: 'etcFieldgroupid',
                label: 'Parameters'
            });

            log.debug('params', params)

            var locationField = form.addField({
                id: 'custpage_location',
                type: serverWidget.FieldType.MULTISELECT,
                label: 'Location',
                container: 'etcFieldgroupid',
                source: 'location'
            })
            locationField.isMandatory = true;

            if (params.location) {
                var loc = JSON.parse(params.location)
                if (loc.length) {
                    locationField.defaultValue = loc
                }
            }

            var startDate = form.addField({
                id: 'custpage_start_date',
                type: serverWidget.FieldType.DATE,
                label: 'From Date',
                container: 'etcFieldgroupid'
            });
            startDate.isMandatory = true;
            startDate.defaultValue = new Date();

            if (params.start_date) {
                startDate.defaultValue = params.start_date
            }

            var endDate = form.addField({
                id: 'custpage_end_date',
                type: serverWidget.FieldType.DATE,
                label: 'To Date',
                container: 'etcFieldgroupid'
            });
            endDate.isMandatory = true;
            endDate.defaultValue = new Date();

            if (params.end_date) {
                endDate.defaultValue = params.end_date
            }

            var item = form.addField({
                id: 'custpage_item',
                type: serverWidget.FieldType.SELECT,
                label: 'Item',
                source: 'item',
                container: 'etcFieldgroupid',
            })

            var searchInventorySerialResult = []

            if (params.item) {
                item.defaultValue = params.item
                searchInventorySerialResult = searchInventorySerial(params.item)
            }


            var serial = form.addField({
                id: 'custpage_serial',
                type: serverWidget.FieldType.SELECT,
                label: 'Serial',
                container: 'etcFieldgroupid',
            })

            serial.addSelectOption({
                value: '',
                text: ''
            });

            if (searchInventorySerialResult.length) {
                searchInventorySerialResult.forEach(function (result) {
                    serial.addSelectOption({
                        value: result.internalId,
                        text: result.inventorynumber
                    })
                })
            }

            var product = form.addField({
                id: 'custpage_product',
                type: serverWidget.FieldType.SELECT,
                label: 'Product',
                source: 'customrecord_pm_product_list',
                container: 'etcFieldgroupid',
            })

            var transactionType = form.addField({
                id: 'custpage_transaction_type',
                type: serverWidget.FieldType.SELECT,
                label: 'Transaction Type',
                // source: 'transactiontype',
                container: 'etcFieldgroupid',
            })

            // ["type", "anyof", "VendCred", "Check", "CustCred", "InvAdjst", "InvTrnfr", "InvWksht", "CustInvc", "ItemShip", "ItemRcpt", "TrnfrOrd"],
            var transval = [
                { text: 'Bill Credit', value: 'VendCred' },
                { text: 'Check', value: 'Check' },
                { text: 'Customer Credit', value: 'CustCred' },
                { text: 'Inventory Adjustment', value: 'InvAdjst' },
                { text: 'Inventory Transfer', value: 'InvTrnfr' },
                { text: 'Inventory Worksheet', value: 'InvWksht' },
                { text: 'Invoice', value: 'CustInvc' },
                { text: 'Item Fulfillment', value: 'ItemShip' },
                { text: 'Item Receipt', value: 'ItemRcpt' },
                { text: 'Transfer Order', value: 'TrnfrOrd' }
            ]

            transactionType.addSelectOption({
                value: '',
                text: ''
            });

            transval.forEach(function (val) {
                transactionType.addSelectOption({
                    value: val.value,
                    text: val.text
                })
            })


        }

        function addLocationFromSubsidiary(subsidiary, locationField) {
            locationField.addSelectOption({
                value: '',
                text: ''
            });
            var locationSearchObj = search.create({
                type: "location",
                filters:
                    [
                        ["subsidiary", "anyof", subsidiary],
                        "AND",
                        ["isinactive", "is", "F"]
                    ],
                columns:
                    [
                        search.createColumn({
                            name: "name",
                            sort: search.Sort.ASC
                        })
                    ]
            });
            var searchResultCount = locationSearchObj.runPaged().count;
            log.debug("locationSearchObj result count", searchResultCount);
            locationSearchObj.run().each(function (result) {
                // .run().each has a limit of 4,000 results
                log.audit({
                    title: 'locationSearchObj result',
                    details: JSON.stringify(result)
                })
                locationField.addSelectOption({
                    value: result.id,
                    text: result.getValue({ name: "name", })
                });
                return true;
            });

        }



        function getAccessibleCompany(roleid) {
            var roleSearchObj = search.create({
                type: search.Type.ROLE,
                filters: [
                    ["internalid", "anyof", roleid],
                ],
                columns: [
                    search.createColumn({
                        name: "name",
                    }),
                    search.createColumn({
                        name: "subsidiaries",
                    }),

                ]
            });

            return getAllResults(roleSearchObj)
        }

        function searchInventorySerial(item) {
            try {
                var filters = [
                    ["item", "anyof", item],
                ]


                var inventorynumberSearchObj = search.create({
                    type: "inventorynumber",
                    filters: filters,
                    columns:
                        [
                            "internalid",
                            "item",
                            "inventorynumber",
                        ]
                })

                var results = []
                const pagedData = inventorynumberSearchObj.runPaged({
                    pageSize: 1000
                });

                pagedData.pageRanges.forEach(function (pageRange) {
                    const page = pagedData.fetch({ index: pageRange.index });
                    page.data.forEach(function (result) {
                        results.push({
                            internalId: result.getValue('internalid'),
                            item: result.getValue('item'),
                            inventorynumber: result.getValue('inventorynumber'),
                        })
                    });
                });

                return results;
            } catch (error) {
                log.error('searchInventorySerial error', error)
                return []
            }
        }

        /**
         * utility function to process savesearch when there are more than 4000 rows returned
         * @param {object} searchObj
         * @returns
         */
        function getAllResults(searchObj) {
            var results = searchObj.run();
            var searchResults = [];
            var searchid = 0;
            do {
                var resultslice = results.getRange({
                    start: searchid,
                    end: searchid + 1000
                });
                resultslice.forEach(function (slice) {
                    searchResults.push(slice);
                    searchid++;
                });
            } while (resultslice.length >= 1000);
            return searchResults;
        }
        return {
            onRequest: CreateProjectProcessPage
        };
    });