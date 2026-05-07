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

      log.debug('datenow', datenow);

      let manualDate = runtime.getCurrentScript().getParameter({
        name: 'custscript_mr_pm_update_item_price_date'
      })

      log.debug('manualDate', manualDate)



      if (manualDate) { datenow = new Date(manualDate) }

      // log.debug('datenow', datenow);
      let dd = datenow.getUTCDate();
      let mm = datenow.getUTCMonth() + 1;
      let yyyy = datenow.getUTCFullYear();

      let date = `${dd}/${mm}/${yyyy}`
      // let date = '1/5/2025'
      log.debug('date', date);

      let searchPricePerUnitStatusIncIdResult = searchPricePerUnitStatusIncId(date)
      let searchPricePerUnitStatusResult = [...new Set(searchPricePerUnitStatus(date).map(JSON.stringify))].map(JSON.parse)
      log.debug('searchPricePerUnitStatusResult', searchPricePerUnitStatusResult)
      log.debug('searchPricePerUnitStatusIncIdResult', searchPricePerUnitStatusIncIdResult)
      // if (searchPricePerUnitStatusIncIdResult.length) {
      //   searchPricePerUnitStatusIncIdResult.forEach(e => {
      //     // submit field
      //     record.submitFields({
      //       type: 'customrecord_pm_price_per_unit',
      //       id: e.internalId,
      //       values: {
      //         custrecord_pm_price_per_unit_updated: true
      //       },
      //     })
      //   })
      // }

      let searchPricePerGramStatusIncIdResult = searchPricePerGramStatusIncId(date)
      let searchPricePerGramStatusResult = [...new Set(searchPricePerGramStatus(date).map(JSON.stringify))].map(JSON.parse)
      log.debug('searchPricePerGramStatusResult', searchPricePerGramStatusResult)
      log.debug('searchPricePerGramStatusIncIdResult', searchPricePerGramStatusIncIdResult)
      // if (searchPricePerGramStatusIncIdResult.length) {
      //   searchPricePerGramStatusIncIdResult.forEach(e => {
      //     // submit field
      //     record.submitFields({
      //       type: 'customrecord_pm_price_per_gram_line',
      //       id: e.internalId,
      //       values: {
      //         custrecord_pm_price_g_updated: true
      //       },
      //     })
      //   })
      // }

      let searchItembuSubAndCatResult = searchItembuSubAndCat(searchPricePerGramStatusIncIdResult.map(e => e.submodel), searchPricePerGramStatusIncIdResult.map(e => e.category))
      searchItembuSubAndCatResult = searchItembuSubAndCatResult.map(e => {
        try {
          let item = searchPricePerGramStatusResult.find(i => i.submodel == e.submodel && i.category == e.category)
          let searchPricePerGramStatusResultFilter = searchPricePerGramStatusIncIdResult.filter(i => i.submodel == e.submodel && i.category == e.category)
          return {
            ...e,
            ...item,
            internalId: searchPricePerGramStatusResultFilter[0].internalId,
          }
        } catch (error) {
          log.audit('get Gram error', error)
          return {}
        }
      })

      log.debug('searchItembuSubAndCatResult', searchItembuSubAndCatResult)
      log.debug('searchItembuSubAndCatResult', searchItembuSubAndCatResult.length)

      log.debug('searchPricePerUnitStatusIncIdResult.length', searchPricePerUnitStatusIncIdResult.length)
      // log.debug('searchPricePerUnitStatusIncIdResult.length', searchPricePerUnitStatusIncIdResult.filter(e=>e.item == '1247'))

      return [...searchPricePerUnitStatusIncIdResult, ...searchItembuSubAndCatResult]

      // return [...searchPricePerUnitStatusIncIdResult, ...searchPricePerUnitStatusResult]
      // return []
    } catch (error) {
      log.error('getInputData error', error)
      return []
    }
  }

  function map(context) {
    try {
      let value = JSON.parse(context.value)
      log.debug('value', value)

      let itemrec = ''
      if (value.recordtype != 'NonInvtPart') {
        itemrec = record.load({
          type: record.Type.INVENTORY_ITEM,
          id: value.item,
          isDynamic: true,
        })
      } else {
        itemrec = record.load({
          type: record.Type.NON_INVENTORY_ITEM,
          id: value.item,
          isDynamic: true,
        })
      }

      let goldRatio = itemrec.getValue('custitem_pm_gold_ratio')
      let taxSchedule = itemrec.getText('taxschedule').toLowerCase()

      // log.debug('goldRatio', goldRatio)
      // log.debug('taxSchedule', taxSchedule)

      if (taxSchedule.includes('goods')) {
        if (value.normal_bef7) {
          // Set Base Price
          updatePrice(itemrec, 0, value.normal_bef7)
        }

      }
      else if (taxSchedule.includes('gold') && goldRatio) {
        if (value.normal) {
          // Set Base Price
          // updatePrice(itemrec, 2, value.normal)
          updatePrice(itemrec, 1, value.normal)
        }

      }
      else {
        if (value.normal_bef7) {
          // Set Base Price
          // updatePrice(itemrec, 1, value.normal_bef7)
          updatePrice(itemrec, 0, value.normal_bef7)
        }
      }
      // 2 for gold tax
      // 4 forapi
      // itemrec.setValue('custitem_pm_model_status', value.code)

      // Set KPI Price
      if (value.kpi) {
        itemrec.selectLine({
          sublistId: 'price1',
          // line: 4
          line: 2
        })

        itemrec.setCurrentSublistValue({
          sublistId: 'price1',
          fieldId: 'price_1_',
          value: value.kpi
        })

        itemrec.commitLine({
          sublistId: 'price1'
        })
      }

      itemrec.setValue('custitem_pm_gram_now', value.normal)
      itemrec.setValue('custitem_pm_gram_now_kpi', value.kpi)
      itemrec.setValue('custitem_pm_gp_markup_avg', gp)
      let gweight = itemrec.getValue('weight') || 0

      var gp = 0
      // Cal GP Markup
      if (value.normal) {
        if (value.type == 'gram') {
          // value.avegCogs = itemrec.getValue('custitem_pm_item_cogs') || itemrec.getValue('averagecost') || 0
          value.avegCogs = itemrec.getValue('averagecost') || 0
          gp = 100 - ((value.avegCogs || 0) / (value.normal * gweight) * 100)
        }

        if (value.type == 'unit') {
          gp = value.gp
        }

      }
      log.debug('gp', gp)



      let normal = value.normal
      let serial = []
      let amt = 0


      if (value.type == 'gram') {

        itemrec.setValue('custitem_pm_sell_price_avg', value.normal * gweight)
        amt = value.normal * gweight

      } else {
        itemrec.setValue('custitem_pm_sell_price_avg', value.normal)
        amt = value.normal

      }



      itemrec.setValue('custitem_pm_item_cogs_avg', value.avegCogs)
      let barcode = itemrec.getValue('itemid')

      let submodel = itemrec.getValue('custitem_pm_item_susbmodel')
      let category = itemrec.getValue('custitem_pm_item_category')

      let searchClassItemResult = searchClassItem(submodel, category)

      if (value.type == 'gram') {
        if (searchClassItemResult.length > 0) {
          // compare price in between low and high price
          for (let e of searchClassItemResult) {
            if (value.normal * gweight >= e.lowPrice && value.normal * gweight <= e.highPrice) {
              itemrec.setValue('custitem_pm_class_item', e.class)
              break
            }
          }
        }

      } else if (value.type == 'unit') {
        itemrec.setValue('custitem_pm_class_item', value.unitclass)
      }


      try {
        let searchMountingResult = searchMounting(value.item)
        if (searchMountingResult.length) {
          searchMountingResult.forEach((e) => {
            let mounting_rec = record.load({
              type: 'customrecord_pm_mounting_parent',
              id: e.internalId,
              isDynamic: true
            })
            mounting_rec.save()
          })
        }
      } catch (error) {
        log.error('searchMounting error', error)
      }


      itemrec.setValue('custitem_pm_last_interface', new Date())

      let searchApiKeyResult = searchApiKey();
      log.debug('searchApiKeyResult', searchApiKeyResult)
      if (searchApiKeyResult.length) {
        const headers = {
          "API-KEY": searchApiKeyResult[0].api_key,
          "Content-Type": "application/json",
        }
        // let endpoint = searchApiKeyResult[0].url + '/product/config'
        let endpoint = searchApiKeyResult[0].url + '/product/price'
        let serialEndpoint = searchApiKeyResult[0].url + '/product/serial/price'

        log.debug('body', [{
          barcode: barcode,
          price: amt
        }])

        const response = https.post({
          url: endpoint,
          body: JSON.stringify([{
            barcode: barcode,
            price: amt
          }]),
          headers: headers
        })
        let data = response.body
        log.debug('response', response)

        // const serialResponse = https.post({
        //   url: serialEndpoint,
        //   body: JSON.stringify(serial),
        //   headers: headers
        // })
        // let serialData = serialResponse.body
        // log.debug('serialResponse', serialResponse)

      }

      context.write({
        key: itemrec.id,
        value: JSON.stringify({
          item_obj: {
            barcode: barcode,
            price: amt
          },
          // serial: serial,
          item: value.item,
          recordtype: value.recordtype,
          type: value.type,
          normal: value.normal,
          kpi: value.kpi,
          internalId: value.internalId,
        })
      })

      itemrec.save({
        ignoreMandatoryFields: true
      })


      // try {
      //   let pricerec = ''
      //   if (value.type == 'unit') {
      //     pricerec = record.load({
      //       type: 'customrecord_pm_price_per_unit',
      //       id: value.internalId,
      //       isDynamic: true
      //     })

      //     pricerec.setValue('custrecord_pm_price_per_unit_updated', true)
      //     pricerec.save()

      //   } else if (value.type == 'gram') {
      //     pricerec = record.load({
      //       type: 'customrecord_pm_price_per_gram_line',
      //       id: value.internalId,
      //       isDynamic: true
      //     })

      //     pricerec.setValue('custrecord_pm_price_g_updated', true)
      //     pricerec.save()
      //   }

      // } catch (error) {
      //   log.error('load price record error', error)
      // }


      // record.Type.INVENTORY_ITEM, 


    } catch (error) {
      log.error('error', error)
    }
  }

  function reduce(context) {
    try {
      log.debug('reduce context', context)
      log.debug('reduce context values', context.values)
      let value = JSON.parse(context.values[0])
      let normal = value.normal
      let serial = []

      if (value.recordtype != 'NonInvtPart') {
        itemrec = record.load({
          type: record.Type.INVENTORY_ITEM,
          id: value.item,
          isDynamic: true,
        })
      } else {
        itemrec = record.load({
          type: record.Type.NON_INVENTORY_ITEM,
          id: value.item,
          isDynamic: true,
        })
      }

      let barcode = itemrec.getValue('itemid')

      if (value.type == 'gram') {
        // Set Price In Inventory Detail 
        let searchInventorySerialResult = searchInventorySerial(value.item)
        // log.debug('searchInventorySerialResult', searchInventorySerialResult)
        try {
          searchInventorySerialResult.forEach((e, i) => {
            let serialrec = record.load({
              type: 'inventorynumber',
              id: e.internalId,
              isDynamic: true
            })
            let sweight = serialrec.getValue('custitemnumber_pm_inv_number_weight') || 0
            if (e.internalId == '4469') {

              log.debug('sweight', sweight)
            }

            if (value.normal) serialrec.setValue('custitemnumber_pm_inv_number_price', normal * sweight)
            if (value.kpi) serialrec.setValue('custitemnumber_pm_inv_number_price_kpi', value.kpi * sweight)
            serialrec.save()
            let ss = serialrec.save()
            log.debug('save serial', { serial: ss, item: e.item_text, usage: runtime.getCurrentScript().getRemainingUsage() })
            serial.push({
              barcode: barcode,
              serial: e.inventorynumber,
              price: normal * sweight,
            })

          })

          record.submitFields({
            type: 'customrecord_pm_price_per_gram_line',
            id: value.internalId,
            values: {
              custrecord_pm_price_g_updated: true
            },
          })
        } catch (error) {
          log.error('Change Inventory Detail error', error)
        }
      } else if (value.type == 'unit') {
        // Set Price In Inventory Detail 
        let searchInventorySerialResult = searchInventorySerial(value.item)
        log.debug('searchInventorySerialResult', searchInventorySerialResult)
        try {
          searchInventorySerialResult.forEach((e, i) => {

            let serialrec = record.load({
              type: 'inventorynumber',
              id: e.internalId,
              isDynamic: true
            })

            if (normal) serialrec.setValue('custitemnumber_pm_inv_number_price', normal)
            if (value.kpi) serialrec.setValue('custitemnumber_pm_inv_number_price_kpi', value.kpi)
            let ss = serialrec.save()
            log.debug('save serial', { serial: ss, item: e.item_text, usage: runtime.getCurrentScript().getRemainingUsage() })
            serial.push({
              barcode: barcode,
              serial: e.inventorynumber,
              price: normal,
            })


          })

          record.submitFields({
            type: 'customrecord_pm_price_per_unit',
            id: value.internalId,
            values: {
              custrecord_pm_price_per_unit_updated: true
            },
          })
        } catch (error) {
          log.error('Change Inventory Detail error', error)
        }
      }

      let searchApiKeyResult = searchApiKey();
      // log.debug('searchApiKeyResult', searchApiKeyResult)
      if (searchApiKeyResult.length) {
        const headers = {
          "API-KEY": searchApiKeyResult[0].api_key,
          "Content-Type": "application/json",
        }
        // let endpoint = searchApiKeyResult[0].url + '/product/config'
        let endpoint = searchApiKeyResult[0].url + '/product/price'
        let serialEndpoint = searchApiKeyResult[0].url + '/product/serial/price'

        // const response = https.post({
        //   url: endpoint,
        //   body: JSON.stringify(item_obj),
        //   headers: headers
        // })
        // let data = response.body
        // log.debug('response', response)

        log.debug('serial', serial)

        try {
          record.submitFields({
            type: 'customrecord_pm_price_per_gram_line',
            id: value.internalId,
            values: {
              custrecord_pm_price_g_updated: true
            },
          })
        } catch (error) {
          log.error('submit price per gram line error', error)
        }

        const serialResponse = https.post({
          url: serialEndpoint,
          body: JSON.stringify(serial),
          headers: headers
        })
        let serialData = serialResponse.body
        log.debug('serialResponse', serialResponse)

      }

      context.write({
        key: context.key,
        value: JSON.stringify({
          item_obj: value.item_obj,
          serial: serial
        })
      })
    } catch (error) {
      log.error('reduce error', error)
    }
  }

  function summarize(summary) {
    try {
      let item_obj = []
      let serial_obj = []

      log.debug('summary', summary)

      // summary.output.iterator().each(function (key, value) {
      //   log.debug('result', result)
      //   let val = JSON.parse(result.value)

      //   item_obj.push(val.item_obj)
      //   serial_obj.push(...val.serial)

      // })


      summary.output.iterator().each(function (key, value) {
        // log.debug('key', key)
        // log.debug('value', value)
        let val = JSON.parse(value)

        item_obj.push(val.item_obj)
        serial_obj.push(...val.serial)

        return true
      })


      log.debug('item_obj', item_obj.length)
      log.debug('serial_obj', serial_obj.length)

      let searchApiKeyResult = searchApiKey();
      log.debug('searchApiKeyResult', searchApiKeyResult)
      if (searchApiKeyResult.length) {
        const headers = {
          "API-KEY": searchApiKeyResult[0].api_key,
          "Content-Type": "application/json",
        }
        // let endpoint = searchApiKeyResult[0].url + '/product/config'
        let endpoint = searchApiKeyResult[0].url + '/product/price'
        let serialEndpoint = searchApiKeyResult[0].url + '/product/serial/price'

        // const response = https.post({
        //   url: endpoint,
        //   body: JSON.stringify(item_obj),
        //   headers: headers
        // })
        // let data = response.body
        // log.debug('response', response)

        // const serialResponse = https.post({
        //   url: serialEndpoint,
        //   body: JSON.stringify(serial_obj),
        //   headers: headers
        // })
        // let serialData = serialResponse.body
        // log.debug('serialResponse', serialResponse)

      }


      // log.debug('summary', 'success')
    } catch (error) {
      log.error('summarize error', error)
    }
  }

  function searchPricePerUnitStatus(date) {
    try {
      var priceperunitSearch = search.create({
        type: "customrecord_pm_price_per_unit",
        filters: [
          ['custrecord_pm_price_per_unit_stardate', 'on', date],
          "AND",
          ["custrecord_pm_price_per_unit_parent.custitem_pm_pricetype", "anyof", 1],
          "AND",
          ["custrecord_pm_price_per_unit_updated", "is", "F"]
        ],
        columns:
          [
            // "internalid",
            "custrecord_pm_price_per_unit_parent",
            "custrecord_pm_price_per_unit_stardate",
            "custrecord_pm_price_per_unit_normal",
            "custrecord_pm_price_per_unit_normal_bef7",
            "custrecord_pm_price_per_unit_kpi",
            'custrecord_pm_price_per_unit_cogs',
            search.createColumn({
              name: "type",
              join: "CUSTRECORD_PM_PRICE_PER_UNIT_PARENT",
            }),
            'custrecord_pm_price_per_unit_class',
            'custrecord_pm_price_per_unit_profit'
          ]
      });

      var results = []
      var val = []
      var i = 0
      // var resultSet = transactionSearchObj.run();
      const pagedData = priceperunitSearch.runPaged({
        pageSize: 1000
      });


      pagedData.pageRanges.forEach(function (pageRange) {
        const page = pagedData.fetch({ index: pageRange.index });
        page.data.forEach(function (result) {
          results.push({
            // internalId: result.getValue('internalid'),
            item: result.getValue('custrecord_pm_price_per_unit_parent'),
            stardate: result.getValue('custrecord_pm_price_per_unit_stardate'),
            normal: result.getValue('custrecord_pm_price_per_unit_normal'),
            normal_bef7: result.getValue('custrecord_pm_price_per_unit_normal_bef7'),
            avegCogs: result.getValue('custrecord_pm_price_per_unit_cogs'),
            kpi: result.getValue('custrecord_pm_price_per_unit_kpi'),
            recordtype: result.getValue({
              name: 'type',
              join: 'CUSTRECORD_PM_PRICE_PER_UNIT_PARENT'
            }),
            type: 'unit',
            unitclass: result.getValue('custrecord_pm_price_per_unit_class'),
            gp: result.getValue('custrecord_pm_price_per_unit_profit').replace('%', '')
          })
        });
      });

      return results;
    } catch (error) {
      log.debug('searchPricePerUnitStatus error', error)
      return []
    }
  }

  function searchPricePerUnitStatusIncId(date) {
    try {
      var priceperunitSearch = search.create({
        type: "customrecord_pm_price_per_unit",
        filters: [
          ['custrecord_pm_price_per_unit_stardate', 'on', date],
          "AND",
          ["custrecord_pm_price_per_unit_parent.custitem_pm_pricetype", "anyof", 1],
          "AND",
          ["custrecord_pm_price_per_unit_updated", "is", "F"]
        ],
        columns:
          [
            "internalid",
            "custrecord_pm_price_per_unit_parent",
            "custrecord_pm_price_per_unit_stardate",
            "custrecord_pm_price_per_unit_normal",
            "custrecord_pm_price_per_unit_normal_bef7",
            "custrecord_pm_price_per_unit_kpi",
            'custrecord_pm_price_per_unit_cogs',
            search.createColumn({
              name: "type",
              join: "CUSTRECORD_PM_PRICE_PER_UNIT_PARENT",
            }),
            'custrecord_pm_price_per_unit_class',
            'custrecord_pm_price_per_unit_profit'
          ]
      });

      var results = []
      var val = []
      var i = 0
      // var resultSet = transactionSearchObj.run();
      const pagedData = priceperunitSearch.runPaged({
        pageSize: 1000
      });


      pagedData.pageRanges.forEach(function (pageRange) {
        const page = pagedData.fetch({ index: pageRange.index });
        page.data.forEach(function (result) {
          results.push({
            internalId: result.getValue('internalid'),
            item: result.getValue('custrecord_pm_price_per_unit_parent'),
            stardate: result.getValue('custrecord_pm_price_per_unit_stardate'),
            normal: result.getValue('custrecord_pm_price_per_unit_normal'),
            normal_bef7: result.getValue('custrecord_pm_price_per_unit_normal_bef7'),
            avegCogs: result.getValue('custrecord_pm_price_per_unit_cogs'),
            kpi: result.getValue('custrecord_pm_price_per_unit_kpi'),
            recordtype: result.getValue({
              name: 'type',
              join: 'CUSTRECORD_PM_PRICE_PER_UNIT_PARENT'
            }),
            type: 'unit',
            unitclass: result.getValue('custrecord_pm_price_per_unit_class'),
            gp: result.getValue('custrecord_pm_price_per_unit_profit').replace('%', '')
          })
        });
      });

      return results;
    } catch (error) {
      log.debug('searchPricePerUnitStatus error', error)
      return []
    }
  }

  function searchPricePerGramStatus(date) {
    try {
      var priceperunitSearch = search.create({
        type: "customrecord_pm_price_per_gram_line",
        filters: [
          ['custrecord_pm_price_g_strartdate', 'on', date],
          "AND",
          ["custrecord_pm_price_g_updated", "is", "F"]
        ],
        columns:
          [
            // "internalid",
            // "custrecord_pm_per_g_line",
            "custrecord_pm_price_g_sub_model",
            "custrecord_pm_price_g_cat",
            "custrecord_pm_price_g_strartdate",
            "custrecord_pm_price_g_enddate",
            "custrecord_pm_price_g_normal",
            "custrecord_pm_price_g_normal_bef_7",
            "custrecord_pm_price_g_kpi",
            // search.createColumn({
            //   name: "type",
            //   join: "CUSTRECORD_PM_PRICE_PER_UNIT_PARENT",
            // })
          ]
      });

      var results = []
      var val = []
      var i = 0
      // var resultSet = transactionSearchObj.run();
      const pagedData = priceperunitSearch.runPaged({
        pageSize: 1000
      });


      pagedData.pageRanges.forEach(function (pageRange) {
        const page = pagedData.fetch({ index: pageRange.index });
        page.data.forEach(function (result) {
          results.push({
            // internalId: result.getValue('internalid'),
            submodel: result.getValue('custrecord_pm_price_g_sub_model'),
            category: result.getValue('custrecord_pm_price_g_cat'),
            stardate: result.getValue('custrecord_pm_price_g_strartdate'),
            normal: result.getValue('custrecord_pm_price_g_normal'),
            normal_bef7: result.getValue('custrecord_pm_price_g_normal_bef_7'),
            kpi: result.getValue('custrecord_pm_price_g_kpi'),
            type: 'gram'
          })
        });
      });

      return results;
    } catch (error) {
      log.debug('searchPricePerGramStatus error', error)
      return []
    }
  }

  function searchPricePerGramStatusIncId(date) {
    try {
      var priceperunitSearch = search.create({
        type: "customrecord_pm_price_per_gram_line",
        filters: [
          ['custrecord_pm_price_g_strartdate', 'on', date],
          "AND",
          ["custrecord_pm_price_g_updated", "is", "F"]
        ],
        columns:
          [
            "internalid",
            // "custrecord_pm_per_g_line",
            "custrecord_pm_price_g_sub_model",
            "custrecord_pm_price_g_cat",
            "custrecord_pm_price_g_strartdate",
            "custrecord_pm_price_g_enddate",
            "custrecord_pm_price_g_normal",
            "custrecord_pm_price_g_normal_bef_7",
            "custrecord_pm_price_g_kpi",
            // search.createColumn({
            //   name: "type",
            //   join: "CUSTRECORD_PM_PRICE_PER_UNIT_PARENT",
            // })
          ]
      });

      var results = []
      var val = []
      var i = 0
      // var resultSet = transactionSearchObj.run();
      const pagedData = priceperunitSearch.runPaged({
        pageSize: 1000
      });


      pagedData.pageRanges.forEach(function (pageRange) {
        const page = pagedData.fetch({ index: pageRange.index });
        page.data.forEach(function (result) {
          results.push({
            internalId: result.getValue('internalid'),
            submodel: result.getValue('custrecord_pm_price_g_sub_model'),
            category: result.getValue('custrecord_pm_price_g_cat'),
            stardate: result.getValue('custrecord_pm_price_g_strartdate'),
            normal: result.getValue('custrecord_pm_price_g_normal'),
            normal_bef7: result.getValue('custrecord_pm_price_g_normal_bef_7'),
            kpi: result.getValue('custrecord_pm_price_g_kpi'),
            type: 'gram'
          })
        });
      });

      return results;
    } catch (error) {
      log.debug('searchPricePerGramStatus error', error)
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

  function updatePrice(itemrec, line, price) {
    itemrec.selectLine({
      sublistId: 'price1',
      line: line
    })

    itemrec.setCurrentSublistValue({
      sublistId: 'price1',
      fieldId: 'price_1_',
      value: price
    })

    itemrec.commitLine({
      sublistId: 'price1'
    })
  }

  function searchInventorySerial(item) {
    try {
      let filters = [
        ["item", "anyof", item],
        "AND",
        [
          ["quantityintransit", "greaterthanorequalto", "1"],
          "OR",
          ["isonhand", "is", "T"],
          "OR",
          ["custitemnumber_pm_inv_number_gp", "is", "T"]
        ]
      ]


      log.debug('filters', filters)

      var inventorynumberSearchObj = search.create({
        type: "inventorynumber",
        filters: filters,
        columns:
          [
            "internalid",
            "item",
            "inventorynumber",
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
            item_text: result.getText('item'),
            inventorynumber: result.getValue('inventorynumber'),
          })
        });
      });

      return results;
    } catch (error) {
      log.error('searchInventorySerial error', error)
      return []
    }
  }

  function searchApiKey() {
    try {
      var apikey = search.create({
        type: "customrecord_pm_api_key",
        filters: [
          ["custrecord_pm_account_id", "is", runtime.accountId],
        ],
        columns:
          [
            "internalid",
            "name",
            "custrecord_pm_url",
            "custrecord_pm_api_key"
          ]
      });

      var results = []
      const pagedData = apikey.runPaged({
        pageSize: 1000
      });


      pagedData.pageRanges.forEach(function (pageRange) {
        const page = pagedData.fetch({ index: pageRange.index });
        page.data.forEach(function (result) {
          results.push({
            internalId: result.getValue('internalid'),
            name: result.getValue('name'),
            url: result.getValue('custrecord_pm_url'),
            api_key: result.getValue('custrecord_pm_api_key')
          })
        });
      });

      return results;
    } catch (error) {
      log.debug('apikey error', error)
      return []
    }
  }

  function searchMounting(item) {
    try {
      var customrecord_pm_mounting_parentSearchObj = search.create({
        type: "customrecord_pm_mounting_parent",
        filters:
          [
            ["custrecord_pm_mounting_info_fg.custrecord_pm_mounting_info_item", "anyof", item]
          ],
        columns:
          [
            "internalid",
            "custrecord_pm_mounting_sum_price"
          ]
      })

      var results = []
      const pagedData = customrecord_pm_mounting_parentSearchObj.runPaged({
        pageSize: 1000
      });

      pagedData.pageRanges.forEach(function (pageRange) {
        const page = pagedData.fetch({ index: pageRange.index });
        page.data.forEach(function (result) {
          results.push({
            internalId: result.getValue('internalid'),
            price: result.getValue('custrecord_pm_mounting_sum_price')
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
