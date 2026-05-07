/**
 *@NApiVersion 2.1
 *@NScriptType ClientScript
 */
define(['N/search', 'N/record'], function (search, record) {

  function pageInit(context) {
    console.log('pageInitsdfasdf', context)
  }

  function saveRecord(context) {

  }

  function validateField(context) {

  }

  function fieldChanged(context) {
    const rec = context.currentRecord
    try {
      // rec.setValue('custrecord_pm_mounting_sum_price', 0)
      if (context.sublistId == 'recmachcustrecord_pm_mounting_info_fg' && (context.fieldId == 'custrecord_pm_mounting_info_item' || context.fieldId == 'custrecord_pm_mounting_info_serial' || context.fieldId == 'custrecord_pm_mounting_info_def_serial')) {
        // let item = rec.getValue('custrecord_pm_mounting_info_item')
        // let serial = rec.getValue('custrecord_pm_mounting_info_serial')

        let item = rec.getCurrentSublistValue({
          sublistId: context.sublistId,
          fieldId: 'custrecord_pm_mounting_info_item'
        })

        let serial = rec.getCurrentSublistValue({
          sublistId: context.sublistId,
          fieldId: 'custrecord_pm_mounting_info_serial'
        })

        let serial_text = rec.getCurrentSublistText({
          sublistId: context.sublistId,
          fieldId: 'custrecord_pm_mounting_info_serial'
        })

        let deffserial_text = rec.getCurrentSublistValue({
          sublistId: context.sublistId,
          fieldId: 'custrecord_pm_mounting_info_def_serial'
        })
        let deffserial = ''
        if (deffserial_text) {
          let searchInventorySerialResult = searchInventorySerial(item, deffserial_text)
          deffserial = searchInventorySerialResult.length ? searchInventorySerialResult[0].internalId : null
        }


        if (item && (serial || deffserial)) {
          let getCerNoResult = getCerNo(item, serial, serial_text, deffserial, deffserial_text)
          if (getCerNoResult.length) {
            rec.setCurrentSublistValue({
              sublistId: 'recmachcustrecord_pm_mounting_info_fg',
              fieldId: 'custrecord_pm_mounting_info_cer',
              value: getCerNoResult[0].cerno
            })
          }
        }

        // Set mounting price
        try {
          let price = 0

          let item = rec.getCurrentSublistValue({
            sublistId: context.sublistId,
            fieldId: 'custrecord_pm_mounting_info_item'
          })

          let itemrec = record.load({
            type: record.Type.INVENTORY_ITEM,
            id: item
          })

          price = itemrec.getValue('custitem_pm_sell_price_avg')

          if (serial_text) {
            let searchInventorySerialResult = searchInventorySerial(item, serial_text)
            if (searchInventorySerialResult.length) {
              price = parseFloat(searchInventorySerialResult[0].price) || price
            }
          }

          rec.setCurrentSublistValue({
            sublistId: 'recmachcustrecord_pm_mounting_info_fg',
            fieldId: 'custrecord_pm_mounting_info_price',
            value: price
          })
        } catch (error) {
          console.log('Set mounting price error', error)
        }
      }

    } catch (error) {
      console.log('fieldChanged error', error)
    }
  }

  function postSourcing(context) {

  }

  function lineInit(context) {

  }

  function validateDelete(context) {

  }

  function validateInsert(context) {

  }

  function validateLine(context) {

  }

  function sublistChanged(context) {

  }

  function getCerNo(item, serial, serial_text, deffserial, deffserial_text) {
    try {
      let filters
      if (serial) {
        filters = [
          ["custrecord_pm_item_cer_parent", "anyof", item],
          "AND",
          [
            ["custrecord_pm_cer_serial", "is", serial],
            "OR",
            ["custrecord_pm_cer_def_serial", "is", serial_text]
          ]
        ]
      } else {
        filters = [
          ["custrecord_pm_item_cer_parent", "anyof", item],
          "AND",
          [
            ["custrecord_pm_cer_serial", "is", deffserial],
            "OR",
            ["custrecord_pm_cer_def_serial", "is", deffserial_text]
          ]
        ]
      }
      console.log('filters', filters)

      var customrecord_pm_item_cerSearchObj = search.create({
        type: "customrecord_pm_item_cer",
        filters: filters,
        columns:
          [
            "internalid",
            "custrecord_pm_item_cer_parent",
            "custrecord_pm_cer_serial",
            "custrecord_pm_cer_cernumber"
          ]
      });
      var results = []
      console.log('customrecord_pm_item_cerSearchObj', customrecord_pm_item_cerSearchObj)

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
            cerno: result.getValue('custrecord_pm_cer_cernumber'),
          })
        });
      });

      return results;
    } catch (error) {
      console.log('error', error)
      return []
    }

  }

  function searchInventorySerial(item, serial) {
    try {
      let filters = [
        ["item", "anyof", item],
        "AND",
        ["inventorynumber", "is", serial],
      ]

      // log.debug('serial', serial)

      // let serialArr = []
      // if (serial.length) {
      //   serial.forEach((ser) => {
      //     if (serialArr.length) serialArr.push("OR", ["inventorynumber", "is", ser])
      //     else serialArr.push(["inventorynumber", "is", ser])
      //   })
      //   filters.push('AND', serialArr)
      // }

      log.debug('filters', filters)

      var inventorynumberSearchObj = search.create({
        type: "inventorynumber",
        filters: filters,
        columns:
          [
            "internalid",
            "item",
            "inventorynumber",
            "custitemnumber_pm_inv_number_weight",
            "custitemnumber_pm_inv_number_size",
            "custitemnumber_pm_inv_number_ct",
            "custitemnumber_pm_inv_number_shape",
            "custitemnumber_pm_inv_number_color",
            "custitemnumber_pm_inv_number_cogs",
            "custitemnumber_pm_inv_number_clarity",
            "custitemnumber_pm_item_number_vendor_code",
            "custitemnumber_pm_inv_number_price"
            // "custitemnumber_pm_inv_number_cps",
            // "custitemnumber_pm_inv_number_rap",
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
            weight: result.getValue('custitemnumber_pm_inv_number_weight'),
            size: result.getValue('custitemnumber_pm_inv_number_size'),
            sizect: result.getValue('custitemnumber_pm_inv_number_ct'),
            shape: result.getValue('custitemnumber_pm_inv_number_shape'),
            color: result.getValue('custitemnumber_pm_inv_number_color'),
            cogs: result.getValue('custitemnumber_pm_inv_number_cogs'),
            clarity: result.getValue('custitemnumber_pm_inv_number_clarity'),
            vendorcode: result.getValue('custitemnumber_pm_item_number_vendor_code'),
            price: result.getValue('custitemnumber_pm_inv_number_price'),
            // cps: result.getValue('custitemnumber_pm_inv_number_cps'),
            // rap: result.getValue('custitemnumber_pm_inv_number_rap')
          })
        });
      });

      return results;
    } catch (error) {
      log.error('searchInventorySerial error', error)
      return []
    }
  }

  return {
    // pageInit: pageInit,
    // saveRecord: saveRecord,
    // validateField: validateField,
    fieldChanged: fieldChanged,
    // postSourcing: postSourcing,
    // lineInit: lineInit,
    // validateDelete: validateDelete,
    // validateInsert: validateInsert,
    // validateLine: validateLine,
    // sublistChanged: sublistChanged
  }
});
