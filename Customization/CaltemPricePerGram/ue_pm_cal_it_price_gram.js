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
      // Specific create
      if (context.type == context.UserEventType.CREATE) {
        let currec = record.load({
          type: rec.type,
          id: rec.id,
          isDynamic: true,
        })

        log.debug('currecasd', 'asdas')

        currec.setValue('custrecord_pm_price_g_wait_to_update', true)
        currec.save()
      }

      return
      let submodel = rec.getValue('custrecord_pm_price_g_sub_model')
      let category = rec.getValue('custrecord_pm_price_g_cat')
      let searchItembuSubAndCatResult = searchItembuSubAndCat(submodel, category)
      let normal = parseFloat(rec.getValue('custrecord_pm_price_g_normal'))
      let startdate = rec.getValue('custrecord_pm_price_g_strartdate')
      let kpi = parseFloat(rec.getValue('custrecord_pm_price_g_kpi'))

      let searchInventorySerialResult = searchInventorySerial(searchItembuSubAndCatResult.map(item => item.item))
      log.debug('searchInventorySerialResult', searchInventorySerialResult)
      if (searchInventorySerialResult.length) {
        searchInventorySerialResult.forEach(serial => {
          // record.submitFields({
          //   type: 'inventorynumber',
          //   id: serial.internalId,
          //   values: {
          //     custitemnumber_pm_inv_number_startdate: startdate,
          //     custitemnumber_pm_inv_number_adv_price: normal
          //   },
          // })
          // compare date
          let serialStartDate = ''
          if (!serial.startdate) { serialStartDate = new Date() }
          else { serialStartDate = new Date(serial.startdate) }
          log.debug('compare', startdate > serialStartDate)
          if (startdate > serialStartDate || startdate == null) {
            let serialrec = record.load({
              type: 'inventorynumber',
              id: serial.internalId,
              isDynamic: true
            })
            let sweight = serialrec.getValue('custitemnumber_pm_inv_number_weight')
            log.debug('sweight', sweight)
            serialrec.setValue('custitemnumber_pm_inv_number_startdate', startdate)

            log.debug('normal', normal)

            if (normal) serialrec.setValue('custitemnumber_pm_inv_number_adv_price', normal * sweight)
            if (kpi) serialrec.setValue('custitemnumber_pm_inv_number_adv_price_kpi', kpi * sweight)
            serialrec.save()
          }
        })

      }

    } catch (error) {
      log.error('afterSubmit error', error)
    }
  }

  function searchItem(id) {
    try {
      var itemSearchObj = search.create({
        type: "item",
        filters:
          [
            ["internalid", "anyof", id]
          ],
        columns:
          [
            "internalid",
            "itemid",
            "custitem_pm_item_susbmodel",
            "custitem_pm_item_category"
          ]
      });

      var results = []
      var val = []
      var i = 0
      // var resultSet = transactionSearchObj.run();
      const pagedData = itemSearchObj.runPaged({
        pageSize: 1000
      });


      pagedData.pageRanges.forEach(function (pageRange) {
        const page = pagedData.fetch({ index: pageRange.index });
        page.data.forEach(function (result) {
          results.push({
            internalId: result.getValue('internalid'),
            itemid: result.getValue('itemid'),
            submodel: result.getValue('custitem_pm_item_susbmodel'),
            category: result.getValue('custitem_pm_item_category')
          })
        });
      });

      return results;
    } catch (error) {
      log.debug('searchItem error', error)
      return []
    }
  }

  function searchItembuSubAndCat(submodel, category) {
    try {
      var itemSearchObj = search.create({
        type: "item",
        filters:
          [
            ["custitem_pm_item_susbmodel", "anyof", submodel],
            "AND",
            ["custitem_pm_item_category", "anyof", category],
            "AND",
            ["custitem_pm_pricetype", "anyof", "2"]
          ],
        columns:
          [
            "internalid",
            "itemid",
            "custitem_pm_item_susbmodel",
            "custitem_pm_item_category",
            "type"
          ]
      })

      var results = []
      var val = []
      var i = 0
      // var resultSet = transactionSearchObj.run();
      const pagedData = itemSearchObj.runPaged({
        pageSize: 1000
      });


      pagedData.pageRanges.forEach(function (pageRange) {
        const page = pagedData.fetch({ index: pageRange.index });
        page.data.forEach(function (result) {
          results.push({
            item: result.getValue('internalid'),
            itemid: result.getValue('itemid'),
            submodel: result.getValue('custitem_pm_item_susbmodel'),
            category: result.getValue('custitem_pm_item_category'),
            recordtype: result.getValue('type')
          })
        });
      });

      return results;
    } catch (error) {
      log.debug('searchItembuSubAndCat error', error)
      return []
    }
  }

  function searchInventorySerial(item) {
    try {
      let filters = [
        ["item", "anyof", item],
        "AND",
        ["isonhand", "is", "T"]
      ]

      var inventorynumberSearchObj = search.create({
        type: "inventorynumber",
        filters: filters,
        columns:
          [
            "internalid",
            "item",
            "inventorynumber",
            search.createColumn({
              name: "formulatext",
              formula: "TO_CHAR({custitemnumber_pm_inv_number_startdate},'YYYY-MM-DD') "
            })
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
            startdate: result.getValue('formulatext'),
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
    // beforeLoad: beforeLoad,
    // beforeSubmit: beforeSubmit,
    afterSubmit: afterSubmit
  }
});
