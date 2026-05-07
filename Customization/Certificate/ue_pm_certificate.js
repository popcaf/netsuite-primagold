/**
 *@NApiVersion 2.1
 *@NScriptType UserEventScript
 */
define(['N/search', 'N/record'], function (search, record) {

  function beforeLoad(context) {

  }

  function beforeSubmit(context) {

  }

  function afterSubmit(context) {
    const rec = context.newRecord;
    try {
      let item = rec.getValue('custrecord_pm_item_cer_parent')
      let serial = rec.getValue('custrecord_pm_cer_serial')
      let serial_text = rec.getValue('custrecord_pm_cer_serial')
      let cerno = rec.getValue('custrecord_pm_cer_cernumber')

      let searchMountingResult = searchMounting(item, serial)
      log.debug('searchMountingResult', searchMountingResult)
      searchMountingResult.forEach((mounting) => {
        try {
          record.submitFields({
            type: 'customrecord_pm_mounting_info',
            id: mounting.internalId,
            values: {
              custrecord_pm_mounting_info_cer: cerno
            }
          })
        } catch (error) {
          log.error('submitFields error', error)
        }
      })
    } catch (error) {
      log.error('afterSubmit error', error)
    }
  }

  function searchMounting(item, serial) {
    try {
      let filters = [
        ["custrecord_pm_mounting_info_item", "anyof", item],
        "AND",
        ["custrecord_pm_mounting_info_serial", "anyof", serial],
      ]


      // if (serial.length) {
      //   let serialFilter = []
      //   serial.forEach((ser) => {
      //     if (serialFilter.length) serialFilter.push("OR", ["custrecord_pm_mounting_info_def_serial", "is", ser])
      //     else serialFilter.push(["custrecord_pm_mounting_info_def_serial", "is", ser])
      //   })

      //   if (serialFilter.length) {
      //     filters.push('AND', serialFilter)
      //   }
      // }


      var customrecord_pm_item_cerSearchObj = search.create({
        type: "customrecord_pm_mounting_info",
        filters: filters,
        columns:
          [
            "internalid",
            "custrecord_pm_mounting_info_item",
            "custrecord_pm_mounting_info_def_serial",
          ]
      })

      var results = []
      var val = []
      var i = 0
      // var resultSet = transactionSearchObj.run();
      const pagedData = customrecord_pm_item_cerSearchObj.runPaged({
        pageSize: 1000
      });

      pagedData.pageRanges.forEach(function (pageRange) {
        const page = pagedData.fetch({ index: pageRange.index });
        page.data.forEach(function (result) {
          results.push({
            internalId: result.getValue('internalid'),
            item: result.getValue('custrecord_pm_mounting_info_item'),
            defferedserial: result.getValue('custrecord_pm_mounting_info_def_serial'),
          })
        });
      });

      return results;

    } catch (error) {
      log.error('searchMounting error', error)
      return []
    }
  }

  return {
    // beforeLoad: beforeLoad,
    // beforeSubmit: beforeSubmit,
    afterSubmit: afterSubmit
  }
});
