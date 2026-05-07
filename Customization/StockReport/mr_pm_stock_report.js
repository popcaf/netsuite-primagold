/**
 *@NApiVersion 2.1
 *@NScriptType MapReduceScript
 */
define(['N/search', 'N/record', 'N/task', 'N/runtime'], function (search, record, task, runtime) {

  function getInputData() {
    try {
      var searchResults = searchProductStock();
      log.debug('searchResults', searchResults)
      return searchResults;
    } catch (error) {
      log.error('getInputData error', error)
      return []
    }
  }

  function map(context) {
    try {
      const val = JSON.parse(context.value);
      let searchProductStockResult = searchProductStockRecord(val);
      let rec = ''
      if (searchProductStockResult.length > 0) {
        rec = record.load({
          type: 'customrecord_pm_product_stock',
          id: searchProductStockResult[0].internalid,
          isDynamic: true
        });

      } else {
        rec = record.create({
          type: 'customrecord_pm_product_stock',
          isDynamic: true
        });
      }

      let currentDate = new Date();
      currentDate.setHours(currentDate.getHours() + 14); // Bangkok time offset

      rec.setValue('custrecord_pm_product_stock_code', val.productcode);
      rec.setValue('custrecord_pm_product_stock_sub_model', val.submodel);
      rec.setValue('custrecord_pm_product_stock_dep', val.location);
      rec.setValue('custrecord_pm_product_stock_qty', val.quantity);
      rec.setValue('custrecord_pm_product_stock_weight', val.weight);
      rec.setValue('custrecord_pm_product_stock_cost', val.cogs);
      rec.setValue('custrecord_pm_product_stock_price', val.price);
      rec.setValue('custrecord_pm_product_stock_date', currentDate);
      let recid = rec.save();
      log.debug('recid', recid)
      log.debug('map usage', runtime.getCurrentScript().getRemainingUsage())

      context.write(val)
    } catch (error) {
      log.error('map error', error)
    }
  }

  function reduce(context) {
    try {
      // log.debug('context', context.key)

      const val = JSON.parse(context.key)
      // log.debug('val', val)
      let searchProductStockResult = searchProductStockRecord(val);
      let searchProductStockStockDetail = searchProductStockDetail(val);
      let searchProductStockStockDetailResult = searchProductStockDetailRecord(searchProductStockResult[0].internalid);

      if (searchProductStockStockDetail.length > 0) {

        searchProductStockStockDetail.forEach(i => {
          let recDetail = ''
          if (searchProductStockStockDetailResult.length > 0) {
            let recDetailResult = searchProductStockStockDetailResult.filter(i2 => i2.item == i.item && i2.serial_number == i.serial_number)
            if (recDetailResult.length > 0) {
              recDetail = record.load({
                type: 'customrecord_pm_product_stock_dt',
                id: recDetailResult[0].internalid,
                isDynamic: true
              });
            } else {
              recDetail = record.create({
                type: 'customrecord_pm_product_stock_dt',
                isDynamic: true
              });
            }

          } else {
            recDetail = record.create({
              type: 'customrecord_pm_product_stock_dt',
              isDynamic: true
            });
          }

          recDetail.setValue('custrecord_pm_product_stock_dt_parent', searchProductStockResult[0].internalid);
          recDetail.setValue('custrecord_pm_product_stock_dt_item', i.item);
          recDetail.setValue('custrecord_pm_product_stock_dt_serial', i.serial_number);
          recDetail.setValue('custrecord_pm_product_stock_dt_color', i.color);
          recDetail.setValue('custrecord_pm_product_stock_dt_weight', i.weight);
          recDetail.setValue('custrecord_pm_product_stock_dt_size', i.size);
          recDetail.setValue('custrecord_pm_product_stock_dt_cogs', i.cogs);
          recDetail.setValue('custrecord_pm_product_stock_dt_shape', i.shape);
          recDetail.setValue('custrecord_pm_product_stock_dt_clarity', i.clarity);
          recDetail.setValue('custrecord_pm_product_stock_dt_cps', i.cps);
          recDetail.setValue('custrecord_pm_product_stock_dt_rapdis', i.rap);
          recDetail.setValue('custrecord_pm_product_stock_dt_sizect', i.ct);
          recDetail.setValue('custrecord_pm_product_stock_dt_price', i.price);
          recDetail.setValue('custrecord_pm_product_stock_dt_vendor', i.vendor_code);

          let idd = recDetail.save();

          log.debug('reduce usage', runtime.getCurrentScript().getRemainingUsage())
        })

      }
    } catch (error) {
      log.error('reduce error', error)

    }
  }

  function summarize(summary) {
    log.debug('summarize', 'summarize')
  }

  function searchProductStock() {
    try {
      var inventorynumberSearchObj = search.create({
        type: "inventorynumber",
        filters:
          [
            ["isonhand", "is", "T"],
          ],
        columns:
          [
            search.createColumn({
              name: "custitem_pm_product_code",
              join: "item",
              summary: "GROUP"
            }),
            search.createColumn({
              name: "custitem_pm_item_susbmodel",
              join: "item",
              summary: "GROUP"
            }),
            search.createColumn({
              name: "location",
              summary: "GROUP"
            }),
            search.createColumn({
              name: "quantityonhand",
              summary: "SUM"
            }),
            search.createColumn({
              name: "custitemnumber_pm_inv_number_weight",
              summary: "SUM"
            }),
            search.createColumn({
              name: "custitemnumber_pm_inv_number_price",
              summary: "SUM"
            }),
            search.createColumn({
              name: "custitemnumber_pm_inv_number_cogs",
              summary: "SUM"
            }),




          ]
      })

      var results = []
      var val = []
      var i = 0
      // var resultSet = transactionSearchObj.run();
      const pagedData = inventorynumberSearchObj.runPaged({
        pageSize: 1000
      });

      pagedData.pageRanges.forEach(function (pageRange) {
        const page = pagedData.fetch({ index: pageRange.index });
        page.data.forEach(function (result) {
          results.push({
            productcode: result.getValue({ name: "custitem_pm_product_code", join: "item", summary: "GROUP" }),
            submodel: result.getValue({ name: "custitem_pm_item_susbmodel", join: "item", summary: "GROUP" }),
            location: result.getValue({ name: "location", summary: "GROUP" }),
            quantity: result.getValue({ name: "quantityonhand", summary: "SUM" }),
            weight: result.getValue({ name: "custitemnumber_pm_inv_number_weight", summary: "SUM" }),
            cogs: result.getValue({ name: "custitemnumber_pm_inv_number_cogs", summary: "SUM" }),
            price: result.getValue({ name: "custitemnumber_pm_inv_number_price", summary: "SUM" })
          })
        });
      });

      return results;

    } catch (error) {
      log.debug('searchProductStock error', error)
      return []
    }
  }

  function searchProductStockRecord(params) {
    try {
      let date = new Date()
      date.setHours(date.getHours() + 14); // Bangkok time offset


      let dd = date.getDate()
      let mm = date.getMonth() + 1 // January is 0!
      let yyyy = date.getFullYear()

      var customrecord_pm_product_stockSearchObj = search.create({
        type: "customrecord_pm_product_stock",
        filters:
          [
            ["custrecord_pm_product_stock_code", "is", params.productcode],
            "AND",
            ["custrecord_pm_product_stock_sub_model", "anyof", params.submodel],
            "AND",
            ["custrecord_pm_product_stock_dep", "anyof", params.location],
            "AND",
            ["isinactive", "is", "F"],
            "AND",
            ["formuladate: TO_DATE({custrecord_pm_product_stock_date}, 'DD/MM/YYYY')", "on", dd + '/' + mm + '/' + yyyy]
          ],
        columns:
          [
            "internalid",
            "created",
            "custrecord_pm_product_stock_dep",
            "custrecord_pm_product_stock_weight",
            "custrecord_pm_product_stock_qty",
            "custrecord_pm_product_stock_price",
            "custrecord_pm_product_stock_code"
          ]
      });

      var results = []
      var val = []
      var i = 0
      // var resultSet = transactionSearchObj.run();
      const pagedData = customrecord_pm_product_stockSearchObj.runPaged({
        pageSize: 1000
      });

      pagedData.pageRanges.forEach(function (pageRange) {
        const page = pagedData.fetch({ index: pageRange.index });
        page.data.forEach(function (result) {
          results.push({
            internalid: result.getValue({ name: "internalid" }),
          })
        });
      });

      return results;

    } catch (error) {
      log.debug('searchProductStockRecord error', error)
      return []
    }
  }

  function searchProductStockDetail(params) {
    try {
      var inventorynumberSearchObj = search.create({
        type: "inventorynumber",
        filters:
          [
            ["isonhand", "is", "T"],
            "AND",
            ["item.custitem_pm_product_code", "is", params.productcode],
            "AND",
            ["item.custitem_pm_item_susbmodel", "is", params.submodel],
            "AND",
            ["location", "anyof", params.location],

          ],
        columns:
          [
            "inventorynumber",
            search.createColumn({
              name: "custitem_pm_product_code",
              join: "item"
            }),
            search.createColumn({
              name: "custitem_pm_item_susbmodel",
              join: "item"
            }),
            "item",
            "datecreated",
            "custitemnumber_pm_inv_number_color",
            "custitemnumber_pm_inv_number_weight",
            "custitemnumber_pm_inv_number_size",
            "custitemnumber_pm_inv_number_cogs",
            "custitemnumber_pm_inv_number_shape",
            "custitemnumber_pm_inv_number_clarity",
            // "custitemnumber_pm_inv_number_cps",
            // "custitemnumber_pm_inv_number_rap",
            "custitemnumber_pm_inv_number_ct",
            "custitemnumber_pm_inv_number_price",
            "custitemnumber_pm_item_number_vendor_code"
          ]
      });

      var results = []
      var val = []
      var i = 0
      // var resultSet = transactionSearchObj.run();
      const pagedData = inventorynumberSearchObj.runPaged({
        pageSize: 1000
      });

      pagedData.pageRanges.forEach(function (pageRange) {
        const page = pagedData.fetch({ index: pageRange.index });
        page.data.forEach(function (result) {
          results.push({
            serial_number: result.getValue({ name: "inventorynumber" }),
            productcode: result.getValue({ name: "custitem_pm_product_code", join: "item" }),
            productcode_text: result.getText({ name: "custitem_pm_product_code", join: "item" }),
            submodel: result.getValue({ name: "custitem_pm_item_susbmodel", join: "item" }),
            item: result.getValue({ name: "item" }),
            datecreated: result.getValue({ name: "datecreated" }),
            color: result.getValue({ name: "custitemnumber_pm_inv_number_color" }),
            weight: result.getValue({ name: "custitemnumber_pm_inv_number_weight" }),
            size: result.getValue({ name: "custitemnumber_pm_inv_number_size" }),
            cogs: result.getValue({ name: "custitemnumber_pm_inv_number_cogs" }),
            shape: result.getValue({ name: "custitemnumber_pm_inv_number_shape" }),
            clarity: result.getValue({ name: "custitemnumber_pm_inv_number_clarity" }),
            // cps: result.getValue({ name: "custitemnumber_pm_inv_number_cps" }),
            // rap: result.getValue({ name: "custitemnumber_pm_inv_number_rap" }),
            cps: '',
            rap: '',
            ct: result.getValue({ name: "custitemnumber_pm_inv_number_ct" }),
            price: result.getValue({ name: "custitemnumber_pm_inv_number_price" }),
            vendor_code: result.getValue({ name: "custitemnumber_pm_item_number_vendor_code" })
          })
        });
      });

      return results;

    } catch (error) {
      log.debug('searchProductStockDetail error', error)
      return []
    }
  }

  function searchProductStockDetailRecord(id) {
    try {
      var customrecord_pm_product_stockSearchObj = search.create({
        type: "customrecord_pm_product_stock_dt",
        filters:
          [
            ["custrecord_pm_product_stock_dt_parent", "anyof", id],

          ],
        columns:
          [
            "internalid",
            "custrecord_pm_product_stock_dt_item",
            "custrecord_pm_product_stock_dt_serial",
          ]
      });

      var results = []
      var val = []
      var i = 0
      // var resultSet = transactionSearchObj.run();
      const pagedData = customrecord_pm_product_stockSearchObj.runPaged({
        pageSize: 1000
      });

      pagedData.pageRanges.forEach(function (pageRange) {
        const page = pagedData.fetch({ index: pageRange.index });
        page.data.forEach(function (result) {
          results.push({
            internalid: result.getValue({ name: "internalid" }),
            item: result.getValue({ name: "custrecord_pm_product_stock_dt_item" }),
            serial_number: result.getValue({ name: "custrecord_pm_product_stock_dt_serial" }),
          })
        });
      });

      return results;

    } catch (error) {
      log.debug('searchProductStockDetailRecord error', error)
      return []
    }
  }


  return {
    getInputData: getInputData,
    map: map,
    reduce: reduce,
    summarize: summarize
  }
});
