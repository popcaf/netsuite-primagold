/**
 *@NApiVersion 2.1
 *@NScriptType MapReduceScript
 */
define(['N/search', 'N/record', 'N/runtime', 'N/https', 'N/format'], function (search, record, runtime, https, format) {

  function getInputData() {
    try {

      let datenow = new Date();

      //Bangkok Time
      var bangkok = format.format({
        value: datenow,
        type: format.Type.DATETIME,
        timezone: format.Timezone.ASIA_BANGKOK
      }); //Returns "8/25/2015 9:27:16 am"

      // TO GMT TIME
      var bangkok_2 = format.parse({
        value: bangkok,
        type: format.Type.DATETIME,
        timezone: format.Timezone.ASIA_BANGKOK
      });
      bangkok_2.setHours(bangkok_2.getHours() + 7);

      datenow = bangkok_2;


      // log.debug('datenow', datenow);
      let dd = datenow.getUTCDate();
      let mm = datenow.getUTCMonth() + 1;
      let yyyy = datenow.getUTCFullYear();

      let date = `${dd}/${mm}/${yyyy}`
      log.debug('date', date);

      let searchPerGramResult = searchPerGram(date)
      let searchPerUnitResult = searchPerUnit(date)
      log.debug('searchPerGramResult', searchPerGramResult)
      log.debug('searchPerUnitResult', searchPerUnitResult)

      let data = []

      if (searchPerUnitResult.length) {
        let searchInventorySerialResult = searchInventorySerial(searchPerUnitResult.map(item => item.item))

        searchPerUnitResult.map(e => {
          let filteredSerial = searchInventorySerialResult.filter(s => s.item == e.item)
          if (filteredSerial.length) {
            filteredSerial.forEach(s => {
              data.push({
                ...e,
                startdate: e.start_date,
                normal: e.normal_price,
                kpi: e.kpi_price,
                serialid: s.internalId,
                inventorynumber: s.inventorynumber,
                serialstartdate: s.startdate,
                type: 'unit'
              })
            })
          }
        })
      }

      if (searchPerGramResult.length) {
        let submodel = [...new Set(searchPerGramResult.map(e => e.submodel))]
        let category = [...new Set(searchPerGramResult.map(e => e.category))]

        let searchItembuSubAndCatResult = searchItembuSubAndCat(submodel, category)
        searchItembuSubAndCatResult = searchItembuSubAndCatResult.map(e => {
          let filteredPerGram = searchPerGramResult.filter(p => p.submodel == e.submodel && p.category == e.category)
          return {
            ...e,
            updateid: filteredPerGram.length ? filteredPerGram[0].internalId : null,
            normal: filteredPerGram.length ? filteredPerGram[0].normal_price : 0,
            startdate: filteredPerGram.length ? filteredPerGram[0].start_date : null,
            kpi: filteredPerGram.length ? filteredPerGram[0].kpi_price : 0,
            type: 'gram'
          }
        })

        let searchInventorySerialResult = searchInventorySerial(searchItembuSubAndCatResult.map(item => item.item))

        if (searchInventorySerialResult.length) {
          searchItembuSubAndCatResult.map(e => {
            let filteredSerial = searchInventorySerialResult.filter(s => s.item == e.item)
            if (filteredSerial.length) {
              filteredSerial.forEach(s => {
                data.push({
                  ...e,
                  normal: e.normal,
                  kpi: e.kpi,
                  serialid: s.internalId,
                  inventorynumber: s.inventorynumber,
                  serialstartdate: s.startdate
                })
              })
            }
          })
        }
      }

      log.debug('data', data)
      return data

    } catch (error) {
      log.error('getInputData error', error)
    }
  }

  function map(context) {
    try {
      const value = JSON.parse(context.value)
      log.debug('value', value)
      let startdate = ''
      if (value.startdate) {
        startdate = value.startdate.split('/');
        startdate = new Date(startdate[2], startdate[1] - 1, startdate[0])
      }
      let normal = parseFloat(value.normal) || 0
      let kpi = parseFloat(value.kpi) || 0

      let serialStartDate = ''
      if (!value.serialstartdate) { serialStartDate = new Date() }
      else {
        // log.debug('value.serialstartdate', value.serialstartdate)
        let serialstartdate = value.serialstartdate;
        // log.debug('serialstartdate', serialstartdate)
        serialStartDate = new Date(serialstartdate)
        // log.debug('serialStartDate', serialStartDate)
      }
      log.debug('startdate', startdate)
      log.debug('serialStartDate', serialStartDate)
      log.debug('compare', startdate > serialStartDate)

      // if (startdate > serialStartDate || startdate == null) {
      let serialrec = record.load({
        type: 'inventorynumber',
        id: value.serialid,
      })

      let sweight = 1

      if (value.type == 'gram') {
        sweight = serialrec.getValue('custitemnumber_pm_inv_number_weight')
      }
      // log.debug('sweight', sweight)
      serialrec.setValue('custitemnumber_pm_inv_number_startdate', startdate)

      if (normal) serialrec.setValue('custitemnumber_pm_inv_number_adv_price', normal * sweight)
      if (kpi) serialrec.setValue('custitemnumber_pm_inv_number_adv_price_kpi', kpi * sweight)
      serialrec.save()
      // }

      // update status wait to update false
      if (value.type == 'unit') {
        log.debug('update per unit', value.updateid)
        record.submitFields({
          type: 'customrecord_pm_price_per_unit',
          id: value.updateid,
          values: {
            custrecord_pm_price_per_unit_wait_to_upd: false
          },
        })
      } else if (value.type == 'gram') {
        log.debug('update per gram', value.updateid)
        record.submitFields({
          type: 'customrecord_pm_price_per_gram_line',
          id: value.updateid,
          values: {
            custrecord_pm_price_g_wait_to_update: false
          },
        })
      }


    } catch (error) {
      log.error('map error', error)
    }
  }

  function reduce(context) {

  }

  function summarize(summary) {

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

  function searchPerGram(date) {
    try {
      var customrecord_pm_price_per_gram_lineSearchObj = search.create({
        type: "customrecord_pm_price_per_gram_line",
        filters:
          [
            ["custrecord_pm_price_g_wait_to_update", "is", "T"],
            'AND',
            // ["custrecord_pm_price_g_strartdate", "notonorbefore", date]
            ["custrecord_pm_price_g_strartdate", "notbefore", date]
          ],
        columns:
          [
            "internalid",
            "custrecord_pm_price_g_sub_model",
            "custrecord_pm_price_g_cat",
            "custrecord_pm_price_g_strartdate",
            "custrecord_pm_price_g_enddate",
            "custrecord_pm_price_g_normal",
            "custrecord_pm_price_g_normal_bef_7",
            "custrecord_pm_price_g_kpi",
            "custrecord_pm_price_g_last_inf"
          ]
      })

      var results = []
      var val = []
      var i = 0
      // var resultSet = transactionSearchObj.run();
      const pagedData = customrecord_pm_price_per_gram_lineSearchObj.runPaged({
        pageSize: 1000
      });


      pagedData.pageRanges.forEach(function (pageRange) {
        const page = pagedData.fetch({ index: pageRange.index });
        page.data.forEach(function (result) {
          results.push({
            internalId: result.getValue('internalid'),
            submodel: result.getValue('custrecord_pm_price_g_sub_model'),
            category: result.getValue('custrecord_pm_price_g_cat'),
            start_date: result.getValue('custrecord_pm_price_g_strartdate'),
            end_date: result.getValue('custrecord_pm_price_g_enddate'),
            normal_price: result.getValue('custrecord_pm_price_g_normal'),
            normal_bef_7: result.getValue('custrecord_pm_price_g_normal_bef_7'),
            kpi_price: result.getValue('custrecord_pm_price_g_kpi'),
            last_inf: result.getValue('custrecord_pm_price_g_last_inf')
          })
        });
      });

      return results;
    } catch (error) {
      log.debug('searchItembuSubAndCat error', error)
      return []
    }
  }

  function searchPerUnit(date) {
    try {
      var customrecord_pm_price_per_unitSearchObj = search.create({
        type: "customrecord_pm_price_per_unit",
        filters:
          [
            ["custrecord_pm_price_per_unit_wait_to_upd", "is", "T"],
            'AND',
            ["custrecord_pm_price_per_unit_stardate", "notonorbefore", date]
          ],
        columns:
          [
            "internalid",
            "custrecord_pm_price_per_unit_parent",
            "custrecord_pm_price_per_unit_stardate",
            "custrecord_pm_price_per_unit_enddate",
            "custrecord_pm_price_per_unit_cogs",
            "custrecord_pm_price_per_unit_class",
            "custrecord_pm_price_per_unit_normal",
            "custrecord_pm_price_per_unit_normal_bef7",
            "custrecord_pm_price_per_unit_kpi",
            "custrecord_pm_price_per_unit_profit",
            "custrecord_pm_price_per_unit_last_inf"
          ]
      })

      var results = []
      var val = []
      var i = 0
      // var resultSet = transactionSearchObj.run();
      const pagedData = customrecord_pm_price_per_unitSearchObj.runPaged({
        pageSize: 1000
      });


      pagedData.pageRanges.forEach(function (pageRange) {
        const page = pagedData.fetch({ index: pageRange.index });
        page.data.forEach(function (result) {
          results.push({
            updateid: result.getValue('internalid'),
            item: result.getValue('custrecord_pm_price_per_unit_parent'),
            start_date: result.getValue('custrecord_pm_price_per_unit_stardate'),
            end_date: result.getValue('custrecord_pm_price_per_unit_enddate'),
            normal_price: result.getValue('custrecord_pm_price_per_unit_normal'),
            kpi_price: result.getValue('custrecord_pm_price_per_unit_kpi'),
            last_inf: result.getValue('custrecord_pm_price_per_unit_last_inf')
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
        [
          ["quantityintransit", "greaterthanorequalto", "1"],
          "OR",
          ["isonhand", "is", "T"]
        ]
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
    getInputData: getInputData,
    map: map,
    reduce: reduce,
    summarize: summarize
  }
});
