/**
 *@NApiVersion 2.1
 *@NScriptType MapReduceScript
 */
define(['N/search', 'N/record', 'N/file'], function (search, record, file) {

  function getInputData() {
    // let searchInventorySerialResult = searchInventorySerial();
    // log.debug('searchInventorySerialResult', searchInventorySerialResult.length);

    let loadFile = file.load({
      id: '76691',
    });

    let content = loadFile.getContents().split('\r\n').map(e => e.trim()).filter(e => e.length);
    log.debug('content', content);
    let searchItemResult = searchItem(content);
    log.debug('searchItemResult', searchItemResult.length);
    // log.debug('searchItemResult', searchItemResult.slice(0, 10));
    return searchItemResult;
    // return []
    return searchInventorySerialResult;
  }

  function map(context) {
    try {
      let value = JSON.parse(context.value);
      log.debug('value', value);
      var itemrec = '';
      if (value.type != 'NonInvtPart') {
        itemrec = record.load({
          type: record.Type.INVENTORY_ITEM,
          id: value.internalId,
          isDynamic: true,
        })
      } else {
        itemrec = record.load({
          type: record.Type.NON_INVENTORY_ITEM,
          id: value.internalId,
          isDynamic: true,
        })
      }

      itemrec.save()

      return
      let val = JSON.parse(context.value);
      let rec = record.load({
        type: record.Type.INVENTORY_NUMBER,
        id: val.internalId,
        isDynamic: true
      })

      //  Update Price from item
      let item = record.load({
        type: record.Type.INVENTORY_ITEM,
        id: val.item,
        isDynamic: true
      })

      rec.setValue({
        fieldId: 'custitemnumber_pm_inv_number_price',
        value: item.getValue('custitem_pm_sell_price_avg')
      })

      let saveid = rec.save()
      log.debug('saveid', saveid);
    } catch (error) {
      log.error('map error', error);
    }
  }

  function reduce(context) {

  }

  function summarize(summary) {
    log.audit('success', 'MapReduce script completed successfully.');
  }

  function searchInventorySerial() {
    try {
      let filters = [
        ["isonhand", "is", "T"],
        // "AND",
        // ["item", "anyof", "14462"]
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

      // log.debug('filters', filters)

      var inventorynumberSearchObj = search.create({
        type: "inventorynumber",
        filters: filters,
        columns:
          [
            "internalid",
            "item",
            "inventorynumber",
            'memo',
            'location',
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
        page.data.forEach(function (result, index) {
          results.push({
            index: index,
            internalId: result.getValue('internalid'),
            item: result.getValue('item'),
            item_text: result.getText('item'),
            inventorynumber: result.getValue('inventorynumber'),
            memo: result.getValue('memo'),
            location: result.getValue('location'),
            // weight: result.getValue('custitemnumber_pm_inv_number_weight'),
            // size: result.getValue('custitemnumber_pm_inv_number_size'),
            // sizect: result.getValue('custitemnumber_pm_inv_number_ct'),
            // shape: result.getValue('custitemnumber_pm_inv_number_shape'),
            // color: result.getValue('custitemnumber_pm_inv_number_color'),
            // cogs: result.getValue('custitemnumber_pm_inv_number_cogs'),
            // clarity: result.getValue('custitemnumber_pm_inv_number_clarity'),
            // vendorcode: result.getValue('custitemnumber_pm_item_number_vendor_code'),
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

  function searchItem(content) {
    try {
      let filters = [
        ["custitem_pm_pos_external_id", "isempty", ""]
      ]

      let itemFilters = []
      content.forEach((item, index) => {
        if (itemFilters.length) itemFilters.push("OR", ["itemid", "is", item])
        else itemFilters.push(["itemid", "is", item])
      })
      if (itemFilters.length) filters.push("AND", itemFilters)
      // filters = filters.concat(itemFilters)
      // log.debug('serial', serial)

      // let serialArr = []
      // if (serial.length) {
      //   serial.forEach((ser) => {
      //     if (serialArr.length) serialArr.push("OR", ["inventorynumber", "is", ser])
      //     else serialArr.push(["inventorynumber", "is", ser])
      //   })
      //   filters.push('AND', serialArr)
      // }

      // log.debug('filters', filters)

      var itemSearchObj = search.create({
        type: "item",
        filters:
         filters,
        columns:
          [
            "internalid",
            "itemid",
            "displayname",
            "salesdescription",
            "type",
            "baseprice",
          ]
      });

      var results = []
      const pagedData = itemSearchObj.runPaged({
        pageSize: 1000
      });

      pagedData.pageRanges.forEach(function (pageRange) {
        const page = pagedData.fetch({ index: pageRange.index });
        page.data.forEach(function (result) {
          results.push({
            internalId: result.getValue('internalid'),
            itemid: result.getValue('itemid'),
            type: result.getValue('type'),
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
    getInputData: getInputData,
    map: map,
    // reduce: reduce,
    summarize: summarize
  }
});
