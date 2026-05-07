/**
 *@NApiVersion 2.1
 *@NScriptType MapReduceScript
 */
define(['N/record', 'N/search', 'N/runtime'], function (record, search, runtime) {

  function getInputData() {
    try {
      let searchFamWaitforGenResult = searchFamWaitforGen()
      if (searchFamWaitforGenResult.length > 0) {
        return searchFamWaitforGenResult
      }
      return []
    } catch (error) {
      log.debug('getInputData Error', error)
      return []
    }
  }

  function map(context) {
    try {


      let value = JSON.parse(context.value);

      let famrec = record.load({
        type: 'customrecord_ncfar_asset',
        id: value.internalId,
      })

      let location = famrec.getValue('custrecord_assetlocation');
      let assettype = famrec.getValue('custrecord_assettype');
      let date = famrec.getValue('custrecord_assetdeprstartdate');

      let fullYear
      if (!date) {
        date = new Date();
        fullYear = date.getUTCFullYear();

      } else {
        fullYear = date.getFullYear();
      }


      let year = fullYear.toString().substring(2, 4);
      log.debug('year', year)
      let params = {
        // subsidiary: subsidiary,
        location: location,
        assettype: assettype,
        year: fullYear,
      }

      log.debug('params', params)


      let searchRunningNumberResult = searchRunningNumber(params);
      log.debug('searchRunningNumberResult', searchRunningNumberResult)
      let auto = false
      // if (str.fields.originator == 'CSV') {
      //   auto = false
      // } else {
      //   try {
      //     auto = rec.getValue('autoname');
      //   } catch (error) {
      //     log.debug('beforeSubmit 1 Error', error)
      //   }
      // }

      log.debug('auto', auto)


      if (!auto) {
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

          // rec.setValue('autoname', false);

          famrec.setValue('autoname', false);
          famrec.setValue('name', format);

        } else {
          let runningNumberRecord = record.create({
            type: 'customrecord_inpth_fam_running_number',
          })
          // runningNumberRecord.setValue('custrecord_inpth_running_number_sub', subsidiary);
          runningNumberRecord.setValue('custrecord_inpth_running_number_location', location);
          // runningNumberRecord.setValue('custrecord_inpth_running_number_asset_t', assettype);
          runningNumberRecord.setValue('custrecord_inpth_running_number_year', fullYear);
          runningNumberRecord.setValue('custrecord_inpth_running_number_digit_c', 4);
          runningNumberRecord.setValue('custrecord_inpth_running_number_currentn', 1);

          let searchAssetTypeMappingResult = searchAssetTypeMapping(assettype);
          log.debug('searchAssetTypeMappingResult', searchAssetTypeMappingResult)
          // let searchSubsidiaryMappingResult = searchSubsidiaryMapping(subsidiary);
          let searchLocationMappingResult = searchLocationMapping(location);
          log.debug('searchLocationMappingResult', searchLocationMappingResult)


          // log.debug('searchSubsidiaryMappingResult', searchSubsidiaryMappingResult)
          if (searchAssetTypeMappingResult.length && searchLocationMappingResult.length) {
            runningNumberRecord.setValue('custrecord_inpth_running_number_format', `${searchLocationMappingResult[0].custrecord_prefix_location_mapping_fa}${searchAssetTypeMappingResult[0].custrecord_prefix_asset_type_fa}${year}`);

            runningNumberRecord.save()
            // rec.setValue('autoname', false);
            let format = `${searchLocationMappingResult[0].custrecord_prefix_location_mapping_fa}${searchAssetTypeMappingResult[0].custrecord_prefix_asset_type_fa}${year}${'1'.padStart(4, '0')}`;
            // log.debug('format', format)
            // rec.setValue('name', format);
            let famrec = record.load({
              type: 'customrecord_ncfar_asset',
              id: rec.id,
            })
            famrec.setValue('autoname', false);
            famrec.setValue('name', format);

          }
          // runningNumberRecord.setValue('custrecord_inpth_running_number_format', `${subsidiary.padStart(4, '0')}-${location.padStart(2, '0')}-${assettype.padStart(2, '0')}-${year}-`);
          // let format = `${subsidiary.padStart(4, '0')}-${location.padStart(2, '0')}-${assettype.padStart(2, '0')}-${year}-${'1'.padStart(9, '0')}`;
        }
      }


      famrec.setValue('custrecord_xv1_fa_wait_for_gen', false);
      famrec.save()



    } catch (error) {
      log.debug('map error', error)

    }

  }

  function reduce(context) {

  }

  function summarize(summary) {
    log.debug('success', 'success')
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
            // "AND",
            // ["custrecord_inpth_running_number_asset_t", "anyof", obj.assettype],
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

  function searchFamWaitforGen() {
    try {
      var customrecord_ncfar_assetSearchObj = search.create({
        type: "customrecord_ncfar_asset",
        filters:
          [
            ["custrecord_xv1_fa_wait_for_gen", "is", "T"]
          ],
        columns:
          [
            search.createColumn({
              name: "internalid",
              sort: search.Sort.ASC,
              label: "Internal ID"
            }),
            "custrecord_assetlocation",
            "custrecord_assettype",
            "custrecord_assetdeprstartdate"
          ]
      })
      var results = []
      var i = 0
      var resultSet = customrecord_ncfar_assetSearchObj.run();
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

        // log.debug('Usage meter', runtime.getCurrentScript().getRemainingUsage())
        if (runtime.getCurrentScript().getRemainingUsage() > 1000) {
          i += 1000;
        }
      } while (slice.length >= 1000);

      results = slice.map(e => {
        return {
          internalId: e.getValue('internalid'),
          location: e.getValue('custrecord_assetlocation'),
          type: e.getValue('custrecord_assettype'),
          date: e.getValue('custrecord_assetdeprstartdate')
        }
      })

      return results;

    } catch (error) {
      log.debug('searchRunningNumber Error', error)
      return []
    }
  }

  return {
    getInputData: getInputData,
    map: map,
    // reduce: reduce,
    summarize: summarize
  }
});
