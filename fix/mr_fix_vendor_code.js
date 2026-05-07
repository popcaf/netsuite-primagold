/**
 *@NApiVersion 2.1
 *@NScriptType MapReduceScript
 */
define(['N/search', 'N/record'], function (search, record) {

  function getInputData() {
    try {
      let item = searchItem()
      log.debug('item', item.filter(it => it.internalId == 232574))
      return item.filter(it => it.internalId == 232574)
    } catch (error) {
      log.error('getInputData error', error)
      return []
    }
  }

  function map(context) {
    try {
      let value = JSON.parse(context.value)

      log.debug('value', value)
      let searchInventorySerialResult = searchInventorySerial(value.item, [value.serial])
      log.debug('searchInventorySerialResult', searchInventorySerialResult)

      if (searchInventorySerialResult.length) {
        let searchVendorCodeResult = searchVendorCode(value.vendorcode)
        log.debug('searchVendorCodeResult', searchVendorCodeResult)

        if (searchVendorCodeResult.length) {
          let invrec = record.load({
            type: 'inventorynumber',
            id: searchInventorySerialResult[0].internalId,
            isDynamic: true
          })

          invrec.setValue({ fieldId: 'custitemnumber_pm_item_number_vendor_code', value: searchVendorCodeResult[0].name })

          invrec.save()
        }
      }
    } catch (error) {
      log.error('map error', error)
    }
  }

  function reduce(context) {

  }

  function summarize(summary) {

  }

  function searchItem() {
    try {
      const itemreceiptSearchObj = search.create({
        type: "transaction",
        filters:
          [
            ["type", "anyof", "ItemRcpt"],
            "AND",
            ["createdfrom.type", "anyof", "TrnfrOrd"],
            "AND",
            ["custcol_xpm_po_item_vendor_code", "isnotempty", ""]
          ],
        columns:
          [
            "internalid",
            "tranid",
            "trandate",
            "currency",
            "exchangerate",
            search.createColumn({
              name: "formulanumeric",
              formula: "rownum"
            }),
            search.createColumn({
              name: "itemid",
              join: "item"
            }),
            "item",
            "serialnumbers",
            "fxrate",
            "custcol_xpm_po_item_rate",
            "rate",
            "custcol_xpm_po_item_vendor_code"
          ]
      });

      var results = []
      const pagedData = itemreceiptSearchObj.runPaged({
        pageSize: 1000
      });

      pagedData.pageRanges.forEach(function (pageRange) {
        const page = pagedData.fetch({ index: pageRange.index });
        page.data.forEach(function (result) {
          results.push({
            internalId: result.getValue('internalid'),
            tranid: result.getValue('tranid'),
            item: result.getValue('item'),
            serial: result.getValue('serialnumbers'),
            vendorcode: result.getValue('custcol_xpm_po_item_vendor_code')
          })
        });
      });

      return results;
    } catch (error) {
      log.error('searchItem error', error)
      return []
    }
  }

  function searchInventorySerial(item, serial) {
    try {
      let filters = [["item", "anyof", item]];

      log.debug("serial", serial);

      let serialArr = [];
      if (serial.length) {
        serial.forEach((ser) => {
          if (serialArr.length)
            serialArr.push("OR", ["inventorynumber", "is", ser]);
          else serialArr.push(["inventorynumber", "is", ser]);
        });
        filters.push("AND", serialArr);
      }

      log.debug("filters", filters);

      var inventorynumberSearchObj = search.create({
        type: "inventorynumber",
        filters: filters,
        columns: [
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
          "custitemnumber_pm_inv_number_cps",
          "custitemnumber_pm_inv_number_rap",
        ],
      });

      var results = [];
      const pagedData = inventorynumberSearchObj.runPaged({
        pageSize: 1000,
      });

      pagedData.pageRanges.forEach(function (pageRange) {
        const page = pagedData.fetch({ index: pageRange.index });
        page.data.forEach(function (result) {
          results.push({
            internalId: result.getValue("internalid"),
            item: result.getValue("item"),
            inventorynumber: result.getValue("inventorynumber"),
            weight: result.getValue("custitemnumber_pm_inv_number_weight"),
            size: result.getValue("custitemnumber_pm_inv_number_size"),
            sizect: result.getValue("custitemnumber_pm_inv_number_ct"),
            shape: result.getValue("custitemnumber_pm_inv_number_shape"),
            color: result.getValue("custitemnumber_pm_inv_number_color"),
            cogs: result.getValue("custitemnumber_pm_inv_number_cogs"),
            clarity: result.getValue("custitemnumber_pm_inv_number_clarity"),
            vendorcode: result.getValue(
              "custitemnumber_pm_item_number_vendor_code"
            ),
            cps: result.getValue("custitemnumber_pm_inv_number_cps"),
            rap: result.getValue("custitemnumber_pm_inv_number_rap"),
          });
        });
      });

      return results;
    } catch (error) {
      log.error("searchInventorySerial error", error);
      return [];
    }
  }

  function searchVendorCode(id) {
    try {
      // let filters = [["custrecord_pm_vendor_code_item", "anyof", item]];

      // log.debug("serial", serial);

      // let serialArr = [];
      // if (serial.length) {
      //   serial.forEach((ser) => {
      //     if (serialArr.length)
      //       serialArr.push("OR", ["name", "is", ser]);
      //     else serialArr.push(["name", "is", ser]);
      //   });
      //   filters.push("AND", serialArr);
      // }

      // log.debug("filters", filters);

      filters = [
        ['internalid', 'anyof', id]
      ]

      var customrecord_pm_vendor_codeSearchObj = search.create({
        type: "customrecord_pm_vendor_code",
        filters: filters,
        columns:
          [
            "internalid",
            "name",
            "scriptid",
            "custrecord_pm_vendor_code_item",
            "custrecord_pm_vender_code_size",
            "custrecord_pm_vender_code_size_stop",
            "custrecordpm_vender_code_last_inf"
          ]
      });

      var results = [];
      const pagedData = customrecord_pm_vendor_codeSearchObj.runPaged({
        pageSize: 1000,
      });

      pagedData.pageRanges.forEach(function (pageRange) {
        const page = pagedData.fetch({ index: pageRange.index });
        page.data.forEach(function (result) {
          results.push({
            internalId: result.getValue("internalid"),
            item: result.getValue("custrecord_pm_vendor_code_item"),
            name: result.getValue("name"),
          });
        });
      });

      return results;
    } catch (error) {
      log.error("searchInventorySerial error", error);
      return [];
    }
  }

  return {
    getInputData: getInputData,
    map: map,
    // reduce: reduce,
    // summarize: summarize
  }
});
