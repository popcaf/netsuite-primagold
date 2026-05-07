/**
 *@NApiVersion 2.1
 *@NScriptType UserEventScript
 */
define(['N/search', 'N/record'], function (search, record) {

  function beforeLoad(context) {
    const rec = context.newRecord;
    if (context.type == context.UserEventType.CREATE) {
      try {
        if (rec.type == 'itemreceipt') {
          let allItem = getAllItem(rec, lineType(rec))

          let searchItemSerialSerialResult = searchItemSerialSerial(allItem.map(item => item.item))

          let lineCount = rec.getLineCount({ sublistId: lineType(rec) })

          for (let i = 0; i < lineCount; i++) {
            let item = rec.getSublistValue({ sublistId: lineType(rec), fieldId: 'item', line: i })
            let searchItemSerialSerialResultFilter = searchItemSerialSerialResult.filter(serial => serial.item == item)

            if (searchItemSerialSerialResultFilter.length) {
              let lastSerial = searchItemSerialSerialResultFilter[0].serial

              if (lastSerial) {
                rec.setSublistValue({ sublistId: lineType(rec), fieldId: 'custcol_pm_last_serial_number', line: i, value: lastSerial })
              }
            }
          }

        }
      } catch (error) {
        log.error('Last Serial Number Before Load error', error)
      }
    }

  }

  function beforeSubmit(context) {

  }

  function afterSubmit(context) {
    const rec = context.newRecord;
    if (context.type == context.UserEventType.CREATE) {
      try {
        let allItem = getAllItemAndSerial(rec, lineType(rec))
        let itemGroup = [... new Set(allItem.map(item => item.item))]
        itemGroup = itemGroup.map(item => {
          //  Filter Item
          let filterItem = allItem.filter(serial => serial.item == item)
          return {
            item: item,
            serial: filterItem[filterItem.length - 1].serial,
          }
        })
        itemGroup.forEach(item => {
          let itemrec = record.load({ type: 'inventoryitem', id: item.item })

          itemrec.setValue({ fieldId: 'custitem_pm_last_serial_number', value: item.serial })

          itemrec.save({ ignoreMandatoryFields: true })
        })
      } catch (error) {
        log.error('Last Serial Number After Submit error', error)
      }
    }
  }

  function getAllItemAndSerial(rec, lineType) {
    try {
      let line = rec.getLineCount({ sublistId: lineType })

      let allItem = []
      for (let i = 0; i < line; i++) {
        // rec.selectLine({ sublistId: lineType, line: i })

        let item = rec.getSublistValue({ sublistId: lineType, fieldId: 'item', line: i })
        let amount = rec.getSublistValue({ sublistId: lineType, fieldId: 'unitcost', line: i })
        if (rec.type == 'itemreceipt') {
          amount = rec.getSublistValue({ sublistId: lineType, fieldId: 'unitcost', line: i })
        }

        let subrec = rec.getSublistSubrecord({ sublistId: lineType, fieldId: 'inventorydetail', line: i })
        let sublineCount = subrec.getLineCount({ sublistId: 'inventoryassignment' })


        if (sublineCount) {
          for (let sline = 0; sline < sublineCount; sline++) {
            // subrec.selectLine({ sublistId: 'inventoryassignment', line: sline })
            let id = subrec.getSublistValue({ sublistId: 'inventoryassignment', fieldId: 'internalid', line: sline })
            // let serial = subrec.getSublistValue({ sublistId: 'inventoryassignment', fieldId: 'issueinventorynumber', line: sline })
            let serial_text = ''
            if (rec.type == 'inventoryadjustment' ) {
              serial_text = subrec.getSublistText({ sublistId: 'inventoryassignment', fieldId: 'receiptinventorynumber', line: sline })
            } else if (rec.type == 'itemreceipt') {

              serial_text = subrec.getSublistValue({ sublistId: 'inventoryassignment', fieldId: 'receiptinventorynumber', line: sline })

            }
            else {
              serial_text = subrec.getSublistText({ sublistId: 'inventoryassignment', fieldId: 'issueinventorynumber', line: sline })
            }
            let location = subrec.getSublistValue({ sublistId: 'inventoryassignment', fieldId: 'location', line: sline })
            let line_id = subrec.getSublistValue({ sublistId: 'inventoryassignment', fieldId: 'lineid', line: sline })
            let quantity = subrec.getSublistValue({ sublistId: 'inventoryassignment', fieldId: 'quantity', line: sline })
            let status = subrec.getSublistValue({ sublistId: 'inventoryassignment', fieldId: 'status', line: sline })


            allItem.push({
              item: item,
              id: id,
              product_code: item,
              serial: serial_text,
              location: location,
              line_id: line_id,
              quantity: quantity,
              status: status,
              amount: amount,
              line: i
            })
          }
        }
      }

      return allItem
    } catch (error) {
      log.error('getAllItemAndSerial error', error)
      return []
    }
  }


  function getAllItem(rec, lineType) {
    try {
      let line = rec.getLineCount({ sublistId: lineType })

      let allItem = []
      for (let i = 0; i < line; i++) {
        let item = rec.getSublistValue({ sublistId: lineType, fieldId: 'item', line: i })

        allItem.push({
          item: item,
        })
      }

      return allItem
    } catch (error) {
      log.error('getAllItem error', error)
      return []
    }
  }

  function searchItemSerialSerial(item) {
    try {
      var inventoryitemSearchObj = search.create({
        type: "inventoryitem",
        filters:
          [
            ["type", "anyof", "InvtPart"]
          ],
        columns:
          [
            "internalid",
            "custitem_pm_last_serial_number"
          ]
      })

      var results = []
      const pagedData = inventoryitemSearchObj.runPaged({
        pageSize: 1000
      });

      pagedData.pageRanges.forEach(function (pageRange) {
        const page = pagedData.fetch({ index: pageRange.index });
        page.data.forEach(function (result) {
          results.push({
            item: result.getValue({ name: 'internalid' }),
            serial: result.getValue({ name: 'custitem_pm_last_serial_number' })
          })
        });
      });

      return results;
    } catch (error) {
      log.error('searchInventorySerial error', error)
      return []
    }
  }

  function lineType(rec) {
    if (rec.type == 'inventorytransfer' || rec.type == 'inventoryadjustment') {
      return 'inventory'
    } else {
      return 'item'
    }
  }

  return {
    beforeLoad: beforeLoad,
    // beforeSubmit: beforeSubmit,
    afterSubmit: afterSubmit
  }
});
