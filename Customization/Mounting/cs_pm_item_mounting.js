/**
 *@NApiVersion 2.1
 *@NScriptType ClientScript
 */
define(['N/runtime', 'N/search', 'N/record', 'N/currentRecord'], function (runtime, search, record, currentRecord) {

  var change = false
  // var currentRecord = currentRecord.get()
  var allItemArr = []

  function pageInit(context) {
    const rec = context.currentRecord
    rec.setValue('department', 5)
    rec.setValue('cseg_pm_channel', 2)
    rec.setValue('location', 1)
    rec.setValue('transferlocation', 7)
    rec.setValue('cseg_xpm_product_bn', 1)
  }

  function saveRecord(context) {

  }

  function validateField(context) {

  }

  function fieldChanged(context) {
    const rec = context.currentRecord

    let arrno = rec.getCurrentSublistValue({ sublistId: lineType(rec), fieldId: 'custcol_pm_arr_no' })

    if (context.sublistId == lineType(rec) && context.fieldId == 'item') {
      change = true

      if (context.fieldId == 'item' && arrno.toString() !== '') change = false
    }
  }

  function postSourcing(context) {
    const rec = context.currentRecord
    var record = currentRecord.get();
    // log.debug('record', record);
    var sublistName = context.sublistId;
    var sublistFieldName = context.fieldId;
    // if (!change && context.fieldId == 'item' && context.sublistId == lineType(record)) {
    // if (!change && context.fieldId == 'item') {
    console.log('change post', change)

    if (!change && context.fieldId == 'item') {

      rec.setCurrentSublistValue({
        sublistId: "inventory",
        fieldId: "inventorydetailavail",
        value: false,
      });
      rec.setCurrentSublistValue({
        sublistId: "inventory",
        fieldId: "inventorydetailreq",
        value: false,
      });
      rec.setCurrentSublistValue({
        sublistId: "inventory",
        fieldId: "inventorydetailset",
        value: false,
      });

      let indexline = rec.getCurrentSublistIndex({ sublistId: lineType(rec) })
      let arrno = rec.getCurrentSublistValue({ sublistId: lineType(rec), fieldId: 'custcol_pm_arr_no' })


      let department = rec.getValue('department') || rec.getSublistValue({ sublistId: lineType(rec), fieldId: 'department', line: indexline - 1 })
      let cseg_xpm_product_bn = rec.getValue('cseg_xpm_product_bn') || rec.getSublistValue({ sublistId: lineType(rec), fieldId: 'cseg_xpm_product_bn', line: indexline - 1 })
      let cseg_pm_channel = rec.getValue('cseg_pm_channel') || rec.getSublistValue({ sublistId: lineType(rec), fieldId: 'cseg_pm_channel', line: indexline - 1 })
      let location = rec.getValue('location') || rec.getSublistValue({ sublistId: lineType(rec), fieldId: 'location', line: indexline - 1 })
      rec.setCurrentSublistValue({ sublistId: lineType(rec), fieldId: 'adjustqtyby', value: 1 })
      record.setCurrentSublistValue({ sublistId: lineType(rec), fieldId: 'department', value: department })
      record.setCurrentSublistValue({ sublistId: lineType(rec), fieldId: 'cseg_xpm_product_bn', value: cseg_xpm_product_bn })
      record.setCurrentSublistValue({ sublistId: lineType(rec), fieldId: 'location', value: location })
      record.setCurrentSublistValue({ sublistId: lineType(rec), fieldId: 'cseg_pm_channel', value: cseg_pm_channel })

      console.log('arrno', allItemArr[arrno].serial)
      record.setCurrentSublistValue({ sublistId: lineType(rec), fieldId: 'custcol_pm_serial', value: allItemArr[arrno].serial })

      change = true


      try {
        if (allItemArr[arrno + 1]) {
          change = false
          rec.commitLine({ sublistId: lineType(rec) })
          rec.selectNewLine({ sublistId: lineType(rec) })
          rec.setCurrentSublistValue({ sublistId: lineType(rec), fieldId: 'custcol_pm_arr_no', value: arrno + 1 })
          rec.setCurrentSublistValue({ sublistId: lineType(rec), fieldId: 'item', value: allItemArr[arrno + 1].item })
        } else {
          console.log('else')
          rec.commitLine({ sublistId: lineType(rec) })
          change = true
        }
      } catch (error) {
        // rec.commitLine({ sublistId: lineType(rec) })
        console.log('set Item error', error)
        change = true
      }
      // rec.commitLine({ sublistId: lineType(rec) })

      // rec.selectNewLine({ sublistId: 'inventory' })
      // rec.setCurrentSublistValue({ sublistId: lineType(rec), fieldId: 'adjustqtyby', value: 1 })


      // let department = rec.getValue('department')
      // let cseg_xpm_product_bn = rec.getValue('cseg_xpm_product_bn')
      // let cseg_pm_channel = rec.getValue('cseg_pm_channel')
      // let location = rec.getValue('location')
      // rec.setCurrentSublistValue({ sublistId: lineType(rec), fieldId: 'adjustqtyby', value: 1 })
      // rec.setCurrentSublistValue({ sublistId: lineType(rec), fieldId: 'department', value: department })
      // rec.setCurrentSublistValue({ sublistId: lineType(rec), fieldId: 'cseg_xpm_product_bn', value: cseg_xpm_product_bn })
      // rec.setCurrentSublistValue({ sublistId: lineType(rec), fieldId: 'location', value: location })
      // rec.setCurrentSublistValue({ sublistId: lineType(rec), fieldId: 'cseg_pm_channel', value: cseg_pm_channel })
      // record.commitLine({ sublistId: 'inventory' })


      // // rec.selectLine({ sublistId: lineType, line: indexLine })
      // // rec.commitLine({ sublistId: lineType })
      // rec.selectNewLine({ sublistId: 'inventory' })
      // change = true


    }
    // }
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
    // return
    const rec = context.currentRecord
    // console.log('context', context)
    try {
      console.log('change', change)
      if (change) {
        change = false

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
          // console.log('searchMountingResult', searchMountingResult)

          // createLineItem(rec, lineType(rec), searchMountingResult.filter((item) => item.hasInline == false))

          allItemArr = searchMountingResult.filter((item) => item.hasInline == false)
          console.log('allItemArr', allItemArr)

          console.log('change', change)
          if (allItemArr.length) {
            rec.selectNewLine({ sublistId: lineType(rec) })
            rec.setCurrentSublistValue({ sublistId: lineType(rec), fieldId: 'custcol_pm_arr_no', value: 0 })
            rec.setCurrentSublistValue({ sublistId: lineType(rec), fieldId: 'item', value: allItemArr[0].item })
          }

        }
        // change = true
      }
    } catch (error) {
      console.log('sublistChanged error', error)
    }
  }

  function getAllItemAndSerial(rec, lineType) {
    try {
      let line = rec.getLineCount({ sublistId: lineType })
      console.log('line', line)
      let allItem = []
      for (let i = 0; i < line; i++) {
        rec.selectLine({ sublistId: lineType, line: i })

        let item = rec.getCurrentSublistValue({ sublistId: lineType, fieldId: 'item', line: i })
        let subrec = rec.getCurrentSublistSubrecord({ sublistId: lineType, fieldId: 'inventorydetail', line: i })
        let sublineCount = subrec.getLineCount({ sublistId: 'inventoryassignment' })
        console.log('sublineCount', sublineCount)

        if (sublineCount) {
          for (let sline = 0; sline < sublineCount; sline++) {
            subrec.selectLine({ sublistId: 'inventoryassignment', line: sline })
            let serial = subrec.getCurrentSublistValue({ sublistId: 'inventoryassignment', fieldId: 'issueinventorynumber', line: sline })
            allItem.push({ item: item, serial: serial })
          }
        } else {
          let serial = rec.getCurrentSublistValue({ sublistId: lineType, fieldId: 'custcol_pm_serial', line: i })
          if (serial) {
            allItem.push({ item: item, serial: serial })
          }
        }
      }
      return allItem
    } catch (error) {
      log.error('getAllItemAndSerial error', error)
      return []
    }
  }

  function lineType(rec) {
    if (rec.type == 'inventorytransfer') {
      return 'inventory'
    } else {
      return 'item'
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

      rec.commitLine({ sublistId: 'inventory' })

      item.forEach((i, index) => {
        change = false

        let indexLine = rec.getCurrentSublistIndex({ sublistId: lineType })
        console.log('indexLine', indexLine)

        rec.selectNewLine({ sublistId: lineType })
        rec.setCurrentSublistValue({ sublistId: lineType, fieldId: 'item', value: i.item, line: lineCount + index })
        rec.setCurrentSublistValue({ sublistId: lineType, fieldId: 'quantity', value: 1, line: lineCount + index })
        rec.setCurrentSublistValue({ sublistId: lineType, fieldId: 'adjustqtyby', value: 1, line: lineCount + index })
        rec.setCurrentSublistValue({ sublistId: lineType, fieldId: 'department', value: department, line: lineCount + index })
        rec.setCurrentSublistValue({ sublistId: lineType, fieldId: 'cseg_xpm_product_bn', value: cseg_xpm_product_bn, line: lineCount + index })
        rec.setCurrentSublistValue({ sublistId: lineType, fieldId: 'location', value: location, line: lineCount + index })
        rec.setCurrentSublistValue({ sublistId: lineType, fieldId: 'cseg_pm_channel', value: cseg_pm_channel, line: lineCount + index })
        rec.setCurrentSublistValue({ sublistId: lineType, fieldId: 'amount', value: 0, line: lineCount + index })
        rec.setCurrentSublistValue({
          sublistId: "inventory",
          fieldId: "inventorydetailavail",
          value: false,
        });
        rec.setCurrentSublistValue({
          sublistId: "inventory",
          fieldId: "inventorydetailreq",
          value: false,
        });
        rec.setCurrentSublistValue({
          sublistId: "inventory",
          fieldId: "inventorydetailset",
          value: false,
        });
        rec.commitLine({ sublistId: 'inventory' })
      })


    } catch (error) {
      console.log('createLineItem error', error)
      log.error('createLineItem error', error)
      return
    }
  }


  return {
    pageInit: pageInit,
    // saveRecord: saveRecord,
    // validateField: validateField,
    fieldChanged: fieldChanged,
    postSourcing: postSourcing,
    // lineInit: lineInit,
    // validateDelete: validateDelete,
    // validateInsert: validateInsert,
    // validateLine: validateLine,
    sublistChanged: sublistChanged
  }
});
