/**
 *@NApiVersion 2.1
 *@NScriptType UserEventScript
 */
define(['N/search', 'N/record'], function (search, record) {

  function beforeLoad(context) {

  }

  function beforeSubmit(context) {
    const rec = context.newRecord;
    try {
      let item = rec.getValue('custrecord_pm_price_per_unit_parent')
      let searchItemResult = searchItem(item)

      if (searchItemResult.length) {
        let normal = parseFloat(rec.getValue('custrecord_pm_price_per_unit_normal'))
        let avegCogs = parseFloat(rec.getValue('custrecord_pm_price_per_unit_cogs'))
        let submodel = searchItemResult[0].submodel
        let category = searchItemResult[0].category

        let searchClassItemResult = searchClassItem(submodel, category)

        if (searchClassItemResult.length > 0) {

          var gp = 0
          // Cal GP Markup
          if (normal) {
            gp = 100 - ((avegCogs || 0) / normal * 100)
          }
          rec.setValue('custrecord_pm_price_per_unit_profit', gp.toFixed(2))

          // compare price in between low and high price
          for (let e of searchClassItemResult) {
            if (normal >= e.lowPrice && normal <= e.highPrice) {
              rec.setValue('custrecord_pm_price_per_unit_class', e.class)
              break
            }
          }
        }

      }


    } catch (error) {
      log.error('afterSubmit error', error)
    }
  }

  function afterSubmit(context) {
    const rec = context.newRecord;
    try {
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
      let item = rec.getValue('custrecord_pm_price_per_unit_parent')
      let normal = parseFloat(rec.getValue('custrecord_pm_price_per_unit_normal'))
      let kpi = parseFloat(rec.getValue('custrecord_pm_price_per_unit_kpi'))
      let startdate = rec.getValue('custrecord_pm_price_per_unit_stardate')

      let searchInventorySerialResult = searchInventorySerial(item)
      // custitemnumber_pm_inv_number_startdate
      // custitemnumber_pm_inv_number_adv_price

      if (searchInventorySerialResult.length) {
        searchInventorySerialResult.forEach(serial => {
          // compare date
          log.debug('startdate', startdate)
          let serialStartDate = ''
          if (!serial.startdate) { serialStartDate = new Date() }
          else { serialStartDate = new Date(serial.startdate) }
          log.debug('serialStartDate', serialStartDate)

          log.debug('compare', startdate > serialStartDate)

          if (startdate > serialStartDate || startdate == null) {
            record.submitFields({
              type: 'inventorynumber',
              id: serial.internalId,
              values: {
                custitemnumber_pm_inv_number_startdate: startdate,
                custitemnumber_pm_inv_number_adv_price: normal,
                custitemnumber_pm_inv_number_adv_price_kpi: kpi
              },
            })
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

  function searchClassItem(submodel, category) {
    try {
      var customrecord_pm_item_classSearchObj = search.create({
        type: "customrecord_pm_item_class",
        filters:
          [
            ["custrecord_pm_class_item_sub_model", "anyof", submodel],
            "AND",
            ["custrecord_pm_class_item_category", "anyof", category]
          ],
        columns:
          [
            "custrecord_pm_class_item_sub_model",
            "custrecord_pm_class_item_category",
            search.createColumn({
              name: "custrecord_pm_class_info_class",
              join: "CUSTRECORD_PM_CLASS_INFO_PARENT"
            }),
            search.createColumn({
              name: "custrecord_pm_class_info_low_price",
              join: "CUSTRECORD_PM_CLASS_INFO_PARENT"
            }),
            search.createColumn({
              name: "custrecord_pm_class_info_high_price",
              join: "CUSTRECORD_PM_CLASS_INFO_PARENT"
            })
          ]
      })

      var results = []
      var val = []
      var i = 0
      // var resultSet = transactionSearchObj.run();
      const pagedData = customrecord_pm_item_classSearchObj.runPaged({
        pageSize: 1000
      });


      pagedData.pageRanges.forEach(function (pageRange) {
        const page = pagedData.fetch({ index: pageRange.index });
        page.data.forEach(function (result) {
          results.push({
            submodel: result.getValue('custrecord_pm_class_item_sub_model'),
            category: result.getValue('custrecord_pm_class_item_category'),
            class: result.getValue({
              name: 'custrecord_pm_class_info_class',
              join: 'CUSTRECORD_PM_CLASS_INFO_PARENT'
            }),
            lowPrice: parseFloat(result.getValue({
              name: 'custrecord_pm_class_info_low_price',
              join: 'CUSTRECORD_PM_CLASS_INFO_PARENT'
            })),
            highPrice: parseFloat(result.getValue({
              name: 'custrecord_pm_class_info_high_price',
              join: 'CUSTRECORD_PM_CLASS_INFO_PARENT'
            }))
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
    beforeSubmit: beforeSubmit,
    afterSubmit: afterSubmit
  }
});
