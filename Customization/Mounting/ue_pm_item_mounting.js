/**
 *@NApiVersion 2.1
 *@NScriptType UserEventScript
 */
define(['N/runtime', 'N/search', 'N/record'], function (runtime, search, record) {

  function beforeLoad(context) {
    const form = context.form
    const rec = context.newRecord
    try {
      form.addField({
        id: 'custpage_oldval',
        type: 'longtext',
        label: 'oldal'
      }).updateDisplayType({
        displayType: 'hidden'
      })
    } catch (error) {
      log.error('beforeLoad Submit Error', error)
    }

  }

  function beforeSubmit(context) {
    const rec = context.newRecord
    try {
      let oldItem = getAllItemAndSerialforOld(rec, lineType(rec))
      rec.setValue('custpage_oldval', JSON.stringify(oldItem))
    } catch (error) {
      log.error('Before Submit Error', error)
    }
  }

  function afterSubmit(context) {
    const rec = record.load({
      type: context.newRecord.type,
      id: context.newRecord.id,
      isDynamic: true
    })
    const newRec = context.newRecord
    let status = ''
    try {
      let allItem = getAllItemAndSerial(rec, lineType(rec))


      if (allItem.length) {
        let searchMountingInfoResult = searchMountingInfo(allItem.map((item) => item.item), allItem.map((item) => item.serial))
        if (searchMountingInfoResult.length == 0) return
        let searchMountingResult = searchMounting(searchMountingInfoResult.map((item) => item.fg))

        // Compare searchMountingResult with allItem
        searchMountingResult = searchMountingResult.map((item) => {
          let serial = allItem.find((a) => a.item == item.item && a.serial == item.serial)
          if (serial) {
            return {
              ...item,
              hasInline: true
            }
          } else {
            return {
              ...item,
              hasInline: false
            }
          }
        })
        createLineItem(rec, lineType(rec), searchMountingResult.filter((item) => item.hasInline == false))
      }
      if (rec.type == 'transferorder') {
        status = rec.getValue('orderstatus')
        rec.setValue('orderstatus', 'A')
      }

      rec.save()

      if (rec.type == 'transferorder') {
        const rec = record.load({
          type: context.newRecord.type,
          id: context.newRecord.id,
          isDynamic: true
        })

        rec.setValue('orderstatus', status)

        rec.save()
      }

      allItem = getAllItemAndSerial(rec, lineType(rec))
      let oldItem = JSON.parse(newRec.getValue('custpage_oldval'))

      // Inactive Mounting function
      if (oldItem.length || allItem.length) {
        let searchMountingInfoResult = []
        let voided = rec.getValue('voided')
        log.debug('voided', voided)
        if (voided == 'F') {
          searchMountingInfoResult = searchMountingInfo(allItem.map((item) => item.item), allItem.map((item) => item.serial))
          inactiveMounting(rec, allItem, searchMountingInfoResult)
        } else {
          searchMountingInfoResult = searchMountingInfo(oldItem.map((item) => item.item), oldItem.map((item) => item.serial))
          inactiveMounting(rec, oldItem, searchMountingInfoResult)

        }
      }



      log.debug('usage', runtime.getCurrentScript().getRemainingUsage())



    } catch (error) {
      log.error('afterSubmit Error', error)
    }
  }

  function lineType(rec) {
    if (rec.type == 'inventorytransfer') {
      return 'inventory'
    } else {
      return 'item'
    }
  }

  function getAllItemAndSerial(rec, lineType) {
    try {
      let line = rec.getLineCount({ sublistId: lineType })
      let allItem = []
      for (let i = 0; i < line; i++) {
        rec.selectLine({ sublistId: lineType, line: i })

        let item = rec.getCurrentSublistValue({ sublistId: lineType, fieldId: 'item', line: i })
        let subrec = rec.getCurrentSublistSubrecord({ sublistId: lineType, fieldId: 'inventorydetail', line: i })
        let sublineCount = subrec.getLineCount({ sublistId: 'inventoryassignment' })

        if (sublineCount) {
          for (let sline = 0; sline < sublineCount; sline++) {
            subrec.selectLine({ sublistId: 'inventoryassignment', line: sline })
            let serial = subrec.getCurrentSublistValue({ sublistId: 'inventoryassignment', fieldId: 'issueinventorynumber', line: sline })
            let serial_text = subrec.getCurrentSublistText({ sublistId: 'inventoryassignment', fieldId: 'issueinventorynumber', line: sline })
            allItem.push({ item: item, serial: serial, serial_text: serial_text })
          }
        }
      }

      return allItem
    } catch (error) {
      log.error('getAllItemAndSerial error', error)
      return []
    }
  }

  function getAllItemLocalize(rec, lineType) {
    try {
      let allItem = []

      let line = rec.getLineCount({ sublistId: lineType })

      for (let i = 0; i < line; i++) {
        let uuid = rec.getSublistValue({ sublistId: lineType, fieldId: 'custcol_inpth_uuid_line', line: i })

        if (!uuid) {
          let item = rec.getSublistValue({ sublistId: lineType, fieldId: 'item', line: i })
          let amount = rec.getSublistValue({ sublistId: lineType, fieldId: 'amount', line: i })
          let taxamount = rec.getSublistValue({ sublistId: lineType, fieldId: 'tax1amt', line: i })
          let uuid = create_UUID()
          rec.setSublistValue({ sublistId: lineType, fieldId: 'custcol_inpth_uuid_line', line: i, value: uuid })
          allItem.push({ item: item, amount: amount, taxamount: taxamount, uuid: uuid })
        }
      }


      return allItem
    } catch (error) {
      log.error('getAllItemLocalize error', error)
      return []
    }
  }

  function getAllItemAndSerialforOld(rec, lineType) {
    try {
      let line = rec.getLineCount({ sublistId: lineType })
      let allItem = []

      for (let i = 0; i < line; i++) {
        // rec.selectLine({ sublistId: lineType, line: i })

        let item = rec.getSublistValue({ sublistId: lineType, fieldId: 'item', line: i })
        let subrec = rec.getSublistSubrecord({ sublistId: lineType, fieldId: 'inventorydetail', line: i })
        let sublineCount = subrec.getLineCount({ sublistId: 'inventoryassignment' })

        if (sublineCount) {
          for (let sline = 0; sline < sublineCount; sline++) {
            // subrec.selectLine({ sublistId: 'inventoryassignment', line: sline })
            let serial = subrec.getSublistValue({ sublistId: 'inventoryassignment', fieldId: 'issueinventorynumber', line: sline })
            let serial_text = subrec.getSublistText({ sublistId: 'inventoryassignment', fieldId: 'issueinventorynumber', line: sline })
            allItem.push({ item: item, serial: serial, serial_text: serial_text })
          }
        }
      }

      return allItem
    } catch (error) {
      log.error('getAllItemAndSerialforOld error', error)
      return []
    }
  }

  function searchMountingInfo(item, serial) {
    try {
      let filters = [
        // ['isinactive', 'is', 'F'],
        // 'AND',
        ['custrecord_pm_mounting_info_item', 'anyof', item],
        'AND',
        ['custrecord_pm_mounting_info_serial', 'anyof', serial]
      ]

      var recordModelSearch = search.create({
        type: "customrecord_pm_mounting_info",
        filters: filters,
        columns:
          [
            search.createColumn({
              name: "internalid",
              summary: "GROUP"
            }),
            search.createColumn({
              name: "custrecord_pm_mounting_info_fg",
              summary: "GROUP"
            }),
            search.createColumn({
              name: "custrecord_pm_mounting_info_serial",
              summary: "GROUP"
            }),


          ]
      });

      var results = []
      const pagedData = recordModelSearch.runPaged({
        pageSize: 1000
      });

      pagedData.pageRanges.forEach(function (pageRange) {
        const page = pagedData.fetch({ index: pageRange.index });
        page.data.forEach(function (result) {
          results.push({
            internalId: result.getValue({
              name: "internalid",
              summary: "GROUP"
            }),
            fg: result.getValue({
              name: "custrecord_pm_mounting_info_fg",
              summary: "GROUP"
            }),
            fg_text: result.getText({
              name: "custrecord_pm_mounting_info_fg",
              summary: "GROUP"
            }),
            serial: result.getValue({
              name: "custrecord_pm_mounting_info_serial",
              summary: "GROUP"
            }),
            serial_text: result.getText({
              name: "custrecord_pm_mounting_info_serial",
              summary: "GROUP"
            })
          })
        });
      });

      return results;
    } catch (error) {
      log.error('searchMountingInfo error', error)
      return []
    }
  }

  function searchMounting(fg) {
    try {
      let filters = [
        ['isinactive', 'is', 'F'],
        'AND',
        ['internalid', 'anyof', fg]
      ]

      var recordModelSearch = search.create({
        type: "customrecord_pm_mounting_parent",
        filters: filters,
        columns:
          [
            "internalid",
            "name",
            search.createColumn({
              name: "custrecord_pm_mounting_info_fg",
              join: "CUSTRECORD_PM_MOUNTING_INFO_FG"
            }),
            search.createColumn({
              name: "custrecord_pm_mounting_info_item",
              join: "CUSTRECORD_PM_MOUNTING_INFO_FG"
            }),
            search.createColumn({
              name: "custrecord_pm_mounting_info_serial",
              join: "CUSTRECORD_PM_MOUNTING_INFO_FG"
            })
          ]
      });

      var results = []
      const pagedData = recordModelSearch.runPaged({
        pageSize: 1000
      });

      pagedData.pageRanges.forEach(function (pageRange) {
        const page = pagedData.fetch({ index: pageRange.index });
        page.data.forEach(function (result) {
          results.push({
            internalId: result.getValue('internalid'),
            name: result.getValue('name'),
            fg: result.getValue({
              name: "custrecord_pm_mounting_info_fg",
              join: "CUSTRECORD_PM_MOUNTING_INFO_FG"
            }),
            item: result.getValue({
              name: "custrecord_pm_mounting_info_item",
              join: "CUSTRECORD_PM_MOUNTING_INFO_FG"
            }),
            serial: result.getValue({
              name: "custrecord_pm_mounting_info_serial",
              join: "CUSTRECORD_PM_MOUNTING_INFO_FG"
            }),
            hasInline: false
          })
        });
      });

      return results;
    } catch (error) {
      log.error('searchMounting error', error)
      return []
    }
  }

  function createLineItem(rec, lineType, item) {
    try {
      // rec.isDynamic = true
      // log.debug('isDynamic', rec.isDynamic)

      // return
      let department = rec.getValue('department')
      let cseg_xpm_product_bn = rec.getValue('cseg_xpm_product_bn')
      let cseg_pm_channel = rec.getValue('cseg_pm_channel')
      let location = rec.getValue('location')

      let lineCount = rec.getLineCount({ sublistId: lineType })

      item.forEach((i, index) => {
        rec.selectNewLine({ sublistId: lineType })
        rec.setCurrentSublistValue({ sublistId: lineType, fieldId: 'item', value: i.item, line: lineCount + index })
        rec.setCurrentSublistValue({ sublistId: lineType, fieldId: 'quantity', value: 1, line: lineCount + index })
        rec.setCurrentSublistValue({ sublistId: lineType, fieldId: 'adjustqtyby', value: 1, line: lineCount + index })
        rec.setCurrentSublistValue({ sublistId: lineType, fieldId: 'department', value: department, line: lineCount + index })
        rec.setCurrentSublistValue({ sublistId: lineType, fieldId: 'cseg_xpm_product_bn', value: cseg_xpm_product_bn, line: lineCount + index })
        rec.setCurrentSublistValue({ sublistId: lineType, fieldId: 'location', value: location, line: lineCount + index })
        rec.setCurrentSublistValue({ sublistId: lineType, fieldId: 'cseg_pm_channel', value: cseg_pm_channel, line: lineCount + index })
        rec.setCurrentSublistValue({ sublistId: lineType, fieldId: 'amount', value: 0, line: lineCount + index })

        // Subrecord Inventory Detail
        let subrec = rec.getCurrentSublistSubrecord({ sublistId: lineType, fieldId: 'inventorydetail', line: lineCount + index })
        subrec.selectNewLine({ sublistId: 'inventoryassignment' })
        subrec.setCurrentSublistValue({ sublistId: 'inventoryassignment', fieldId: 'issueinventorynumber', value: i.serial, line: 0 })
        subrec.setCurrentSublistValue({ sublistId: 'inventoryassignment', fieldId: 'quantity', value: 1, line: 0 })
        subrec.commitLine({ sublistId: 'inventoryassignment' })
        let uuid = create_UUID()
        if (rec.type == 'cashsale') rec.setCurrentSublistValue({ sublistId: lineType, fieldId: 'custcol_inpth_uuid_line', value: uuid, line: lineCount + index })
        rec.commitLine({ sublistId: lineType })

        // for localize
        if (rec.type == 'cashsale') {
          let locrec = record.create({
            type: 'customrecord_inpth_tax_wht_transaction',
            isDynamic: true
          })

          locrec.setValue('custrecord_inpth_tax_wht_trans_parent', rec.id)
          locrec.setValue('custrecord_inpth_tax_wht_trans_item', i.item)
          locrec.setValue('custrecord_inpth_tax_wht_trans_origamt', 0)
          locrec.setValue('custrecord_inpth_tax_wht_trans_whtbamt', 0)
          locrec.setValue('custrecord_inpth_tax_wht_trans_taxamt', 0)
          locrec.setValue('custrecord_inpth_tax_wht_line_id', uuid)

          locrec.save({ ignoreMandatoryFields: true })
        }
      })


    } catch (error) {
      log.error('createLineItem error', error)
      return
    }
  }

  function inactiveMounting(rec, item, mountingInfo) {
    log.debug('item', item)
    let searchSerialOnhandResult = searchSerialOnhand(item.map((item) => item.item), item.map((item) => item.serial_text))
    log.debug('searchSerialOnhandResult', searchSerialOnhandResult)
    if (searchSerialOnhandResult.length) {
      mountingInfo = mountingInfo.map((m) => {
        let serial = searchSerialOnhandResult.find((s) => s.serial_text == m.inventorynumber)
        if (serial) {
          return {
            ...m,
            hasInline: true
          }
        } else {
          return {
            ...m,
            hasInline: false
          }
        }
      })

      mountingInfo.forEach((m) => {
        if (m.hasInline == false) {
          record.submitFields({
            type: 'customrecord_pm_mounting_info',
            id: m.internalId,
            values: {
              isinactive: true
            }
          })
        } else {
          record.submitFields({
            type: 'customrecord_pm_mounting_info',
            id: m.internalId,
            values: {
              isinactive: false
            }
          })
        }
      })
    } else {
      mountingInfo.forEach((m) => {
        record.submitFields({
          type: 'customrecord_pm_mounting_info',
          id: m.internalId,
          values: {
            isinactive: true
          }
        })
      })
    }
  }

  function searchSerialOnhand(item, serial) {
    try {
      let filters = [
        ['item', 'anyof', item],
        'AND',
        ['isonhand', 'is', 'T'],
        // 'AND',
        // ['inventorynumber', 'anyof', serial]
      ]

      if (serial.length > 0) {
        let serialArr = []
        serial.forEach((s) => {
          if (serialArr.length > 0) serialArr.push('OR', ['inventorynumber', 'is', s])
          else serialArr.push(['inventorynumber', 'is', s])
        })

        filters.push('AND', serialArr)
      }

      var inventorynumberSearchObj = search.create({
        type: "inventorynumber",
        filters: filters,
        columns:
          [
            "inventorynumber",
            "item",
            "memo",
            "location",
            "quantityonhand",
            "quantityavailable",
            "quantityonorder",
            "isonhand",
            "quantityintransit",
            "datecreated",
            "custitemnumber_pm_inv_number_weight",
            "custitemnumber_pm_inv_number_size",
            "custitemnumber_pm_inv_number_shape",
            "custitemnumber_pm_inv_number_color",
            "custitemnumber_pm_inv_number_cogs",
            "custitemnumber_pm_inv_number_clarity",
            "custitemnumber_pm_inv_number_cps",
            "custitemnumber_pm_inv_number_rap"
          ]
      });


      var results = []
      const pagedData = inventorynumberSearchObj.runPaged({
        pageSize: 1000
      });

      pagedData.pageRanges.forEach(function (pageRange) {
        const page = pagedData.fetch({ index: pageRange.index });
        page.data.forEach(function (result) {
          results.push({
            inventorynumber: result.getValue('inventorynumber'),
            item: result.getValue('item'),
            memo: result.getValue('memo'),
            location: result.getValue('location'),
            quantityonhand: result.getValue('quantityonhand'),
            quantityavailable: result.getValue('quantityavailable'),
            quantityonorder: result.getValue('quantityonorder'),
            isonhand: result.getValue('isonhand'),
            quantityintransit: result.getValue('quantityintransit'),
            datecreated: result.getValue('datecreated'),
            custitemnumber_pm_inv_number_weight: result.getValue('custitemnumber_pm_inv_number_weight'),
            custitemnumber_pm_inv_number_size: result.getValue('custitemnumber_pm_inv_number_size'),
            custitemnumber_pm_inv_number_shape: result.getValue('custitemnumber_pm_inv_number_shape'),
            custitemnumber_pm_inv_number_color: result.getValue('custitemnumber_pm_inv_number_color'),
            custitemnumber_pm_inv_number_cogs: result.getValue('custitemnumber_pm_inv_number_cogs'),
            custitemnumber_pm_inv_number_clarity: result.getValue('custitemnumber_pm_inv_number_clarity'),
            custitemnumber_pm_inv_number_cps: result.getValue('custitemnumber_pm_inv_number_cps'),
            custitemnumber_pm_inv_number_rap: result.getValue('custitemnumber_pm_inv_number_rap')
          })
        });
      });

      return results;
    } catch (error) {
      log.error('searchSerialOnhand error', error)
      return []
    }
  }

  function create_UUID() {
    var dt = new Date().getTime();
    // var uuid = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
    var uuid = 'xxxxxxxx'.replace(/[xy]/g, function (c) {
      var r = (dt + Math.random() * 16) % 16 | 0;
      dt = Math.floor(dt / 16);
      return (c == 'x' ? r : (r & 0x3 | 0x8)).toString(16);
    });
    return uuid;
  }

  return {
    beforeLoad: beforeLoad,
    beforeSubmit: beforeSubmit,
    afterSubmit: afterSubmit
  }
});
