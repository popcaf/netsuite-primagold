/**
 *@NApiVersion 2.1
 *@NScriptType UserEventScript
 */
define(['N/search', 'N/record', 'N/runtime', 'N/ui/serverWidget'], function (search, record, runtime, serverWidget) {

    function beforeLoad(context) {
        const form = context.form;

        try {

            let rec = context.newRecord;
            rec.setValue('autoname', false);
            rec.setValue('name', 'To Be Generated');

            //subsidiary : Parent Company : Australia
            // Location (warehouse) :  Australia-1
            // asset type : Furniture & Fixtures
            // depreciation start date : 05/07/2020


            // Subsidiary-location-asset type-year-running number

            // asset number : 0008-AUS-FNF-20-000000001


        } catch (error) {
            // log.debug('beforeLoad Error', error)
        }

        if (context.type == context.UserEventType.CREATE || context.type == context.UserEventType.EDIT) {

            try {
                var userObj = runtime.getCurrentUser();
                log.debug('Internal ID of current user role: ', userObj.role);

                // if (userObj.role == 3) {
                let department = form.getField('custrecord_assetdepartment')
                department.updateDisplayType({
                    displayType: serverWidget.FieldDisplayType.NORMAL
                });

                let classfield = form.getField('custrecord_assetclass')
                classfield.updateDisplayType({
                    displayType: serverWidget.FieldDisplayType.NORMAL
                });

                let location = form.getField('custrecord_assetlocation')
                location.updateDisplayType({
                    displayType: serverWidget.FieldDisplayType.NORMAL
                });

                let subsidiary = form.getField('custrecord_assetsubsidiary')
                subsidiary.updateDisplayType({
                    displayType: serverWidget.FieldDisplayType.NORMAL
                });

                // }


            } catch (error) {
                // log.debug('beforeLoad 2 Error', error)
            }

        }


    }

    function beforeSubmit(context) {
        let rec = context.newRecord;
        log.debug('rec', context)
        log.debug('rec fields', rec)

        let str = JSON.stringify(rec)
        str = JSON.parse(str)
        log.debug('str txt', str.fields.originator)
        // log.debug('rec fields', rec.type)
        // log.debug('rec fields', rec.fields)
        // log.debug('rec fields', rec.isDynamic)
        // log.debug('rec originator', rec.fields.originator)
        // throw 'throw error for test csv'

        if (context.type == context.UserEventType.CREATE) {
            // let subsidiary = rec.getValue('custrecord_assetsubsidiary');
            let location = rec.getValue('custrecord_assetlocation');

            if (!location) {
                rec.setValue('custrecord_assetlocation', 220);
                location = 220;
            }

            // rec.setValue('custrecord_xv1_fa_wait_for_gen', true);
            // return


            let assettype = rec.getValue('custrecord_assettype');
            let date = rec.getValue('custrecord_assetdeprstartdate');
            let fullYear
            if (!date) {
                date = new Date();
                fullYear = date.getUTCFullYear();

            } else {
                fullYear = date.getFullYear();
            }

            let searchAssetTypeMappingResult = searchAssetTypeMapping(assettype);
            // let searchSubsidiaryMappingResult = searchSubsidiaryMapping(subsidiary);
            let searchLocationMappingResult = searchLocationMapping(location);

            let year = fullYear.toString().substring(2, 4);
            log.debug('year', year)
            let params = {
                // subsidiary: subsidiary,
                location: location,
                assettype: assettype,
                assettypecode: searchAssetTypeMappingResult[0].custrecord_prefix_asset_type_fa ? searchAssetTypeMappingResult[0].custrecord_prefix_asset_type_fa : '',
                year: fullYear,
            }

            log.debug('params', params)




            let auto = false
            if (str.fields.originator == 'CSV') {
                auto = false
            } else {
                try {
                    auto = rec.getValue('autoname');
                } catch (error) {
                    log.debug('beforeSubmit 1 Error', error)
                }
            }

            log.debug('auto', auto)




            if (!auto) {
                let searchRunningNumberResult = searchRunningNumber(params);
                log.debug('searchRunningNumberResult', searchRunningNumberResult)
                if (searchRunningNumberResult.length) {
                    log.debug('searchRunningNumberResult', searchRunningNumberResult)

                    let currentNumber = searchRunningNumberResult[0].custrecord_inpth_running_number_currentn;
                    currentNumber++
                    let format = searchRunningNumberResult[0].custrecord_inpth_running_number_format + currentNumber.toString().padStart(searchRunningNumberResult[0].custrecord_inpth_running_number_digit_c, '0');
                    log.debug('format', format)

                    let runningNumberRecord = record.load({
                        type: 'customrecord_inpth_fam_running_number',
                        id: searchRunningNumberResult[0].internalId,
                    })
                    runningNumberRecord.setValue('custrecord_inpth_running_number_currentn', currentNumber);
                    runningNumberRecord.save()

                    rec.setValue('autoname', false);
                    rec.setValue('name', format);
                } else {
                    let runningNumberRecord = record.create({
                        type: 'customrecord_inpth_fam_running_number',
                    })
                    // runningNumberRecord.setValue('custrecord_inpth_running_number_sub', subsidiary);
                    runningNumberRecord.setValue('custrecord_inpth_running_number_location', location);
                    // runningNumberRecord.setValue('custrecord_inpth_running_number_asset_t', assettype);
                    runningNumberRecord.setValue('custrecord_inpth_running_number_asset_c', searchAssetTypeMappingResult[0].custrecord_prefix_asset_type_fa);
                    runningNumberRecord.setValue('custrecord_inpth_running_number_year', fullYear);
                    runningNumberRecord.setValue('custrecord_inpth_running_number_digit_c', 4);
                    runningNumberRecord.setValue('custrecord_inpth_running_number_currentn', 1);



                    // log.debug('searchSubsidiaryMappingResult', searchSubsidiaryMappingResult)
                    if (searchAssetTypeMappingResult.length && searchLocationMappingResult.length) {
                        runningNumberRecord.setValue('custrecord_inpth_running_number_format', `${searchLocationMappingResult[0].custrecord_prefix_location_mapping_fa}${searchAssetTypeMappingResult[0].custrecord_prefix_asset_type_fa}${year}`);

                        runningNumberRecord.save()
                        rec.setValue('autoname', false);
                        let format = `${searchLocationMappingResult[0].custrecord_prefix_location_mapping_fa}${searchAssetTypeMappingResult[0].custrecord_prefix_asset_type_fa}${year}${'1'.padStart(4, '0')}`;
                        log.debug('format', format)
                        rec.setValue('name', format);
                    }
                    // runningNumberRecord.setValue('custrecord_inpth_running_number_format', `${subsidiary.padStart(4, '0')}-${location.padStart(2, '0')}-${assettype.padStart(2, '0')}-${year}-`);
                    // let format = `${subsidiary.padStart(4, '0')}-${location.padStart(2, '0')}-${assettype.padStart(2, '0')}-${year}-${'1'.padStart(9, '0')}`;
                }
            }


        }

        if (context.type == context.UserEventType.EDIT) {
            try {
                let date = rec.getValue('custrecord_assetdeprstartdate');
                let fullYear = date.getFullYear();
                log.debug('fullYear', fullYear)
            } catch (error) {
                log.debug('beforeSubmit 2 Error', error)
            }
        }

        if (context.type == context.UserEventType.CREATE || context.type == context.UserEventType.EDIT) {

            let department = rec.getValue('custrecord_assetdepartment');
            log.debug('department', department)
            if (!department) {
                rec.setValue('custrecord_assetdepartment', 1);
            }
        }

        log.debug('save', 'save')
    }

    function afterSubmit(context) {
        log.debug('save', 'save')
    }

    function delay(milliseconds) {
        var endTime = new Date().getTime() + milliseconds;
        while (new Date().getTime() < endTime) { }
    }

    function searchRunningNumber(obj) {
        try {
            log.debug('obj', obj)
            var customrecord_inpth_fam_running_numberSearchObj = search.create({
                type: "customrecord_inpth_fam_running_number",
                filters:
                    [
                        // ["custrecord_inpth_running_number_sub", "anyof", obj.subsidiary],
                        // "AND",
                        ["custrecord_inpth_running_number_location", "anyof", obj.location],
                        "AND",
                        // ["custrecord_inpth_running_number_asset_t", "anyof", obj.assettype],
                        ["custrecord_inpth_running_number_asset_c", "is", obj.assettypecode],
                        "AND",
                        ["custrecord_inpth_running_number_year", "is", obj.year],
                        "AND",
                        ["isinactive", "is", "F"]
                    ],
                columns:
                    [
                        "internalid",
                        // "custrecord_inpth_running_number_rec",
                        "custrecord_inpth_running_number_sub",
                        "custrecord_inpth_running_number_asset_t",
                        "custrecord_inpth_running_number_location",
                        "custrecord_inpth_running_number_year",
                        "custrecord_inpth_running_number_digit_c",
                        "custrecord_inpth_running_number_currentn",
                        "custrecord_inpth_running_number_format",
                    ]
            })
            var results = []
            var i = 0
            var resultSet = customrecord_inpth_fam_running_numberSearchObj.run();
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
                    internalId: e.getValue('internalid'),
                    // custrecord_inpth_running_number_rec: e.getValue('custrecord_inpth_running_number_rec'),
                    custrecord_inpth_running_number_sub: e.getValue('custrecord_inpth_running_number_sub'),
                    custrecord_inpth_running_number_asset_t: e.getValue('custrecord_inpth_running_number_asset_t'),
                    custrecord_inpth_running_number_location: e.getValue('custrecord_inpth_running_number_location'),
                    custrecord_inpth_running_number_year: e.getValue('custrecord_inpth_running_number_year'),
                    custrecord_inpth_running_number_digit_c: e.getValue('custrecord_inpth_running_number_digit_c'),
                    custrecord_inpth_running_number_currentn: e.getValue('custrecord_inpth_running_number_currentn'),
                    custrecord_inpth_running_number_format: e.getValue('custrecord_inpth_running_number_format'),
                }
            })

            return results;

        } catch (error) {
            log.debug('searchRunningNumber Error', error)
            return []

        }
    }

    function searchSubsidiaryMapping(id) {
        try {
            var customrecord_subsidairy_mapping_faSearchObj = search.create({
                type: "customrecord_subsidairy_mapping_fa",
                filters:
                    [
                        ["custrecord_subsidiary_mapping_fa", "anyof", id]
                    ],
                columns:
                    [
                        "internalid",
                        "custrecord_subsidiary_mapping_fa",
                        "custrecord_prefix_subsidiary_mapping_fa"
                    ]
            })
            var results = []
            var i = 0
            var resultSet = customrecord_subsidairy_mapping_faSearchObj.run();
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
                    internalId: e.getValue('internalid'),
                    custrecord_subsidiary_mapping_fa: e.getValue('custrecord_subsidiary_mapping_fa'),
                    custrecord_prefix_subsidiary_mapping_fa: e.getValue('custrecord_prefix_subsidiary_mapping_fa'),
                }
            })

            return results;

        } catch (error) {
            log.debug('searchAssetTypeMapping Error', error)
            return []

        }
    }

    function searchLocationMapping(id) {
        try {
            var customrecord_location_mapping_faSearchObj = search.create({
                type: "customrecord_v1_location_mapping",
                filters:
                    [
                        ["custrecord_v1_location_mappimg_fa", "anyof", id]
                    ],
                columns:
                    [
                        "internalid",
                        "custrecord_v1_location_mappimg_fa",
                        "custrecord_v1_location_code_fa"
                    ]
            })
            var results = []
            var i = 0
            var resultSet = customrecord_location_mapping_faSearchObj.run();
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
                    internalId: e.getValue('internalid'),
                    custrecord_location_mapping_fa: e.getValue('custrecord_v1_location_mappimg_fa'),
                    custrecord_prefix_location_mapping_fa: e.getValue('custrecord_v1_location_code_fa'),
                }
            })

            return results;

        } catch (error) {
            log.debug('searchLocationMapping Error', error)
            return []

        }
    }

    function searchAssetTypeMapping(id) {
        try {
            var customrecord_asset_type_mapping_faSearchObj = search.create({
                type: "customrecord_inpth_asset_type_map",
                filters:
                    [
                        ["custrecord_v1_asset_type", "anyof", id]
                    ],
                columns:
                    [
                        "internalid",
                        "custrecord_v1_asset_type",
                        "custrecord_v1_asset_type_code"
                    ]
            });
            var results = []
            var i = 0
            var resultSet = customrecord_asset_type_mapping_faSearchObj.run();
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
                    internalId: e.getValue('internalid'),
                    custrecord_asset_type_mapping: e.getValue('custrecord_v1_asset_type'),
                    custrecord_prefix_asset_type_fa: e.getValue('custrecord_v1_asset_type_code'),
                }
            })

            return results;

        } catch (error) {
            log.debug('searchAssetTypeMapping Error', error)
            return []

        }
    }



    return {
        beforeLoad: beforeLoad,
        beforeSubmit: beforeSubmit,
        afterSubmit: afterSubmit
    }
});
