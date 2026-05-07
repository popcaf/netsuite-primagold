/**
 *@NApiVersion 2.1
 *@NScriptType MapReduceScript
 */
define(['N/record', 'N/runtime', 'N/search'], function (record, runtime, search) {

  function getInputData() {
    try {

      const data = runtime.getCurrentScript().getParameter({ name: "custscript_mr_pm_inv_inf_params" })
      let mockData = [
        // ! Transaction Type: Inventory Adjustment
        // {
        //   account: 113,
        //   department: 5,
        //   adjlocation: 1,
        //   cseg_pm_channel: 1,
        //   cseg_xpm_product_bn: 1,
        //   type: 'inventoryadjustment',
        //   item: {
        //     items: [
        //       {
        //         item: 60,
        //         location: 1,
        //         adjustqtyby: 1,
        //         department: 5,
        //         cseg_pm_channel: 1,
        //         cseg_xpm_product_bn: 1,
        //         // avgunitcost: 1060.61,
        //         inventorydetail: [
        //           {
        //             // issueinventorynumber: 'testFrom Interface',
        //             quantity: 1,
        //             receiptinventorynumber: 'testInterface1'
        //           }
        //         ]
        //       }
        //     ]
        //   }
        // }, 
        // ! Transaction Type: Inventory Transfer
        // {
        //   department: 5,
        //   cseg_pm_channel: 1,
        //   cseg_xpm_product_bn: 1,
        //   location: 1,
        //   transferlocation: 2,
        //   type: 'inventorytransfer',
        //   item: {
        //     items: [
        //       {
        //         item: 60,
        //         location: 1,
        //         adjustqtyby: 1,
        //         department: 5,
        //         cseg_pm_channel: 1,
        //         cseg_xpm_product_bn: 1,
        //         // avgunitcost: 1060.61,
        //         inventorydetail: [
        //           {
        //             issueinventorynumber: 'testInterface1',
        //             quantity: 1,
        //             // receiptinventorynumber: 'testInterface1'
        //           }
        //         ]
        //       }
        //     ]
        //   }
        // },
        // ! Transaction Type: Transfer Order
        // {
        //   department: 5,
        //   cseg_pm_channel: 1,
        //   cseg_xpm_product_bn: 1,
        //   location: 2,
        //   transferlocation: 1,
        //   employee: 10,
        //   memo:'Test Interface',
        //   type: 'transferorder',
        //   item: {
        //     items: [
        //       {
        //         item: 60,
        //         location: 2,
        //         adjustqtyby: 1,
        //         department: 5,
        //         cseg_pm_channel: 1,
        //         cseg_xpm_product_bn: 1,
        //         // avgunitcost: 1060.61,
        //         inventorydetail: [
        //           {
        //             issueinventorynumber: 'testInterface1',
        //             quantity: 1,
        //             // receiptinventorynumber: 'testInterface1'
        //           }
        //         ]
        //       }
        //     ]
        //   }
        // },
        // ! Transaction Type: FulFillment Order
        {
          id: 2502,
          custbody_xpm_typetransfer_item_fulfill: 1,
          type: 'itemfulfillment',
        }
      ]


      return JSON.parse(data)

    } catch (error) {
      let errorrec = record.create({
        type: 'customrecord_xv1_log_api_error',
        isDynamic: true
      })

      errorrec.setValue('custrecord_pm_error_message', error.message)
      let logrec = errorrec.save()
    }

    return []
  }

  function map(context) {
    let value = JSON.parse(context.value)
    log.debug('value', value)
    try {

      let objectKeys = Object.keys(value)

      let objectValues = {}
      let irhasLine = true

      {
        for (let i in objectKeys) {
          objectValues[objectKeys[i]] = value[objectKeys[i]]
          continue
          switch (objectKeys[i]) {
            case 'entity':
              try {
                let searchEntityResult = searchEntity(context[objectKeys[i]])
                if (!searchEntityResult) {
                  searchEntityResult = searchEntitywithId(context[objectKeys[i]])
                }
                log.debug('searchEntityResult', searchEntityResult)

                if (!searchEntityResult) {
                  searchEntityResult = searchEntitywithUUID(context[objectKeys[i]])
                }
                log.debug('searchEntityResult', searchEntityResult)
                log.debug('searchEntityResult.internalid', searchEntityResult.internalid)

                if (searchEntityResult.internalid) {
                  objectValues[objectKeys[i]] = searchEntityResult.internalid
                }
              } catch (error) {
                log.error('searchEntity error', error)
                throw 'Entity not found'
              }
              break;
            case 'terms':
              try {
                let searchTermResult = searchTermsfromInterfaceRecord([context[objectKeys[i]]])
                log.debug('searchTermResult', searchTermResult[0]?.term)
                if (searchTermResult.length) {
                  objectValues[objectKeys[i]] = searchTermResult[0]?.term
                }
                log.debug('objectValues[objectKeys[i]]', objectValues[objectKeys[i]])
              } catch (error) {
                log.error('searchEntity error', error)
                throw 'Term not found'
              }
              break;
            case 'department':
              try {
                let department
                objectValues[objectKeys[i]] = 15
              } catch (error) {
                log.error('searchDepartment error', error)
                throw 'Department not found'
              }
              break;
            case 'shipper_vat':
              let val = context[objectKeys[i]]

              log.debug('shipper_vat ... ', val)

              if (val) {
                hasvat = true
              }
              break;
            default:

              break;
          }
        }
      }

      let tranrec = ""
      if (value.type == 'itemfulfillment' || value.type == 'itemreceipt') {
        tranrec = record.transform({
          fromType: 'transferorder',
          fromId: value.refid,
          toType: value.type,
          isDynamic: true,
        });
      } else {
        if (value.internalid) {
          tranrec = record.load({
            type: value.type,
            isDynamic: true,
            id: value.internalid
          })
        } else {
          tranrec = record.create({
            type: value.type,
            isDynamic: true
          })
        }
      }

      let sublistType = 'inventory'

      if (value.type == 'transferorder' || value.type == 'itemreceipt') {
        sublistType = 'item'
      }

      // Remove All Line 
      if (value.internalid) {
        let lineCount = tranrec.getLineCount({
          sublistId: sublistType
        })

        for (let i = lineCount - 1; i >= 0; i--) {
          tranrec.selectLine({
            sublistId: sublistType,
            line: i
          })

          // if has subrecord
          let subrecord = tranrec.getCurrentSublistSubrecord({
            sublistId: sublistType,
            fieldId: 'inventorydetail',
            line: i
          })

          if (subrecord) {
            let sublineCount = subrecord.getLineCount({
              sublistId: 'inventoryassignment'
            })

            for (let j = sublineCount - 1; j >= 0; j--) {
              subrecord.removeLine({
                sublistId: 'inventoryassignment',
                line: j
              })
            }
          }

          tranrec.removeLine({
            sublistId: sublistType,
            line: i
          })
        }
      }

      let objectValuesKeys = Object.keys(objectValues)
      let allDepartment = []
      let allamount = []
      let allquantity = []

      for (let obj in objectValuesKeys) {
        continue
        if (objectValuesKeys[obj] == 'item') {
          let item = objectValues[objectValuesKeys[obj]]
          let items = item.items
          for (let i in items) {

            let itemKeys = Object.keys(items[i])
            for (let itemObj in itemKeys) {
              if (itemKeys[itemObj] == 'department') {
                allDepartment.push(items[i][itemKeys[itemObj]])
              } else if (itemKeys[itemObj] == 'rate') {
                allamount.push({
                  index: i,
                  amount: items[i][itemKeys[itemObj]]
                })
              }

              if (itemKeys[itemObj] == 'quantity') {
                allquantity.push({
                  index: i,
                  quantity: items[i][itemKeys[itemObj]]
                })
              }
            }
          }
        }
      }


      for (let obj in objectValuesKeys) {
        if (objectValuesKeys[obj] == 'item') {

          if (value.type == 'itemreceipt') {
            irhasLine = true
          } else {
            let item = objectValues[objectValuesKeys[obj]]
            let items = item.items

            for (let i in items) {
              let itemKeys = Object.keys(items[i])
              tranrec.selectLine({
                sublistId: sublistType,
                line: i
              })

              log.debug('itemKeys', itemKeys)

              for (let itemObj in itemKeys) {
                if (itemKeys[itemObj] == 'inventorydetail') {
                  log.debug('items[i]', items[i])
                  let invKeys = Object.keys(items[i][itemKeys[itemObj]])
                  log.debug('invKeys', invKeys)

                  for (let invObj in invKeys) {
                    if (invKeys[invObj] == 'inventoryassignment') {
                      let invKeyf = items[i][itemKeys[itemObj]][invKeys[invObj]]

                      let subRecord = tranrec.getCurrentSublistSubrecord({
                        sublistId: sublistType,
                        fieldId: itemKeys[itemObj],
                        line: i,
                      });
                      invKeyf.forEach((inv) => {
                        let invKey = Object.keys(inv)
                        subRecord.selectNewLine(invKeys[invObj])
                        log.debug('subRecord', subRecord)
                        for (let invObjCh in invKey) {

                          if (invKey[invObjCh] == 'issueinventorynumber' || invKey[invObjCh] == 'receiptinventorynumber') {
                            log.debug('invKeys[invObj]', invKeys[invObj])
                            log.debug('invKey[invObjCh]', invKey[invObjCh])
                            log.debug('inv[invKey[invObjCh]]', inv[invKey[invObjCh]])

                            subRecord.setCurrentSublistText({
                              sublistId: invKeys[invObj],
                              fieldId: invKey[invObjCh],
                              text: inv[invKey[invObjCh]],
                              line: i
                            })
                          } else {
                            subRecord.setCurrentSublistValue({
                              sublistId: invKeys[invObj],
                              fieldId: invKey[invObjCh],
                              value: inv[invKey[invObjCh]],
                              line: i
                            })
                          }
                        }
                        subRecord.commitLine(invKeys[invObj])
                      })
                    } else {
                      tranrec.setCurrentSublistValue({
                        sublistId: sublistType,
                        fieldId: itemKeys[itemObj],
                        value: items[i][itemKeys[itemObj]],
                        line: i
                      })
                    }
                  }



                  // let inventorydetail = items[i][itemKeys[itemObj]]
                  // var subRecord = tranrec.getCurrentSublistSubrecord({
                  //   sublistId: sublistType,
                  //   fieldId: 'inventorydetail',
                  //   line: i,
                  // });

                  // log.debug('inventorydetail', inventorydetail)

                  // inventorydetail.map((inv, index) => {
                  //   let invKeys = Object.keys(inv)
                  //   subRecord.selectNewLine('inventoryassignment')
                  //   for (let invObj in invKeys) {
                  //     if (invKeys[invObj] == 'issueinventorynumber') {
                  //       subRecord.setCurrentSublistText({
                  //         sublistId: 'inventoryassignment',
                  //         fieldId: invKeys[invObj],
                  //         text: inv[invKeys[invObj]],
                  //         line: index
                  //       })
                  //     } else {
                  //       subRecord.setCurrentSublistValue({
                  //         sublistId: 'inventoryassignment',
                  //         fieldId: invKeys[invObj],
                  //         value: inv[invKeys[invObj]],
                  //         line: index
                  //       })
                  //     }
                  //   }
                  //   subRecord.commitLine('inventoryassignment')
                  // })
                }
                else {
                  tranrec.setCurrentSublistValue({
                    sublistId: sublistType,
                    fieldId: itemKeys[itemObj],
                    value: items[i][itemKeys[itemObj]],
                    line: i
                  })
                }
              }

              tranrec.commitLine({
                sublistId: sublistType
              })
            }
          }
        } else if (objectValuesKeys[obj] == 'trandate' || objectValuesKeys[obj] == 'duedate') {
          let spltdate = objectValues[objectValuesKeys[obj]].includes('/') ? objectValues[objectValuesKeys[obj]].split('/') : objectValues[objectValuesKeys[obj]].split('-')
          let date
          if (objectValues[objectValuesKeys[obj]].includes('/')) date = new Date(spltdate[2], spltdate[1] - 1, spltdate[0],)
          else date = new Date(spltdate[0], spltdate[1] - 1, spltdate[2])

          tranrec.setValue({
            fieldId: objectValuesKeys[obj],
            value: date
          })

        } else if (objectValuesKeys[obj] == 'custbody_xpm_last_interface_time') {
          tranrec.setText({
            fieldId: objectValuesKeys[obj],
            text: objectValues[objectValuesKeys[obj]]
          })
        }
        else {
          tranrec.setValue({
            fieldId: objectValuesKeys[obj],
            value: objectValues[objectValuesKeys[obj]]
          })
        }


        // TODO Create Transaction
        // log.debug('Usage meter Create Transaction End', runtime.getCurrentScript().getRemainingUsage())
        // return {
        //   status: 'success',
        //   message: 'Transaction created',
        //   TransactionId: tranid
        // }
      }

      tranrec.setValue('custbody_pm_create_from_api', true)

      tranid = tranrec.save({
        enableSourcing: true,
        ignoreMandatoryFields: true
      })


      // Add Inventory Detail Information
      // if (value.type == 'inventoryadjustment') {
      //   let currec = record.load({
      //     type: value.type,
      //     id: tranid,
      //     isDynamic: true
      //   })


      //   let allSerial = getAllItemAndSerial(currec, lineType(currec))
      //   log.debug('allSerial', allSerial)
      //   let searchInventorySerialResult = searchInventorySerial(allSerial.map((serial) => serial.item), allSerial.map((serial) => serial.serial))
      //   log.debug('searchInventorySerialResult', searchInventorySerialResult)

      //   allSerial.forEach((serial) => {

      //     let findSerial = searchInventorySerialResult.find((ser) => ser.item == serial.item && ser.inventorynumber == serial.serial)

      //     let serialrec = record.load({
      //       type: 'inventorynumber',
      //       id: findSerial.internalId,
      //       isDynamic: true
      //     })

      //     serialrec.setValue('custitemnumber_pm_inv_number_weight', serial.weight)
      //     serialrec.setValue('custitemnumber_pm_inv_number_size', serial.size)
      //     serialrec.setValue('custitemnumber_pm_inv_number_ct', serial.sizect)
      //     serialrec.setValue('custitemnumber_pm_inv_number_shape', serial.shape)
      //     serialrec.setValue('custitemnumber_pm_inv_number_color', serial.color)
      //     serialrec.setValue('custitemnumber_pm_inv_number_cogs', serial.cogs)
      //     serialrec.setValue('custitemnumber_pm_inv_number_clarity', serial.clarity)
      //     serialrec.setValue('custitemnumber_pm_inv_number_cps', serial.cps)
      //     serialrec.setValue('custitemnumber_pm_inv_number_rap', serial.rapdis)

      //     serialrec.save()
      //   })

      // }

      // Add Line Info In Item Receipt
      if (value.type == 'itemreceipt') {
        let currec = record.load({
          type: value.type,
          id: tranid,
          isDynamic: true
        })

        let allSerial = getAllItemAndSerial(currec, lineType(currec))
        log.debug('allSerial', allSerial)
        let searchInventorySerialResult = searchInventorySerial(allSerial.map((serial) => serial.item), allSerial.map((serial) => serial.serial))
        log.debug('searchInventorySerialResult', searchInventorySerialResult)


        let items = value.item.items
        log.debug('items', items)

        allSerial.forEach((serial) => {

          let itemFilter = items.filter((item) => item.item == serial.item && item.inventorynumber == serial.serial)

          if (itemFilter.length) {
            log.debug('itemFilter', itemFilter)
            for (let i in itemFilter) {
              let itemKeys = Object.keys(itemFilter[0])
              log.debug('itemKeys', itemKeys)
              currec.selectLine({
                sublistId: sublistType,
                line: serial.line
              })

              for (let itemObj in itemKeys) {

                log.debug('itemObj', itemObj)
                log.debug('itemFilter[i][itemKeys[itemObj]]', itemFilter[i][itemKeys[itemObj]])
                currec.setCurrentSublistValue({
                  sublistId: sublistType,
                  fieldId: itemKeys[itemObj],
                  value: itemFilter[i][itemKeys[itemObj]],
                  line: serial.line
                })

              }

              currec.commitLine({
                sublistId: sublistType
              })
            }



          }


        })

        currec.save()
      }

    } catch (error) {
      try {
        let errorrec = record.create({
          type: 'customrecord_xv1_log_api_error',
          isDynamic: true
        })

        errorrec.setValue('custrecord_pm_error_rec_type', value.type)
        errorrec.setValue('custrecord_pm_error_message', error.message)
        errorrec.setValue('custrecord_pm_error_body', JSON.stringify(value))
        let logrec = errorrec.save()
      } catch (error) {
        log.error('Error Log Error', error)
      }
      log.error('Map error', error)

    }
  }

  function getAllItemAndSerial(rec, lineType) {
    try {
      let line = rec.getLineCount({ sublistId: lineType })
      log.debug('line', line)
      let allItem = []
      for (let i = 0; i < line; i++) {
        rec.selectLine({ sublistId: lineType, line: i })

        let item = rec.getCurrentSublistValue({ sublistId: lineType, fieldId: 'item', line: i })
        let subrec = rec.getCurrentSublistSubrecord({ sublistId: lineType, fieldId: 'inventorydetail', line: i })
        let sublineCount = subrec.getLineCount({ sublistId: 'inventoryassignment' })

        let weight = rec.getCurrentSublistValue({ sublistId: lineType, fieldId: 'custcol_xpm_item_weight', line: i })
        let size = rec.getCurrentSublistValue({ sublistId: lineType, fieldId: 'custcol_xpm_item_size', line: i })
        let sizect = rec.getCurrentSublistValue({ sublistId: lineType, fieldId: 'custcol_xpm_item_size_ct', line: i })
        let shape = rec.getCurrentSublistValue({ sublistId: lineType, fieldId: 'custcol_xpm_gems_shape', line: i })
        let color = rec.getCurrentSublistValue({ sublistId: lineType, fieldId: 'custcol_xpm_item_color', line: i })
        let cogs = rec.getCurrentSublistValue({ sublistId: lineType, fieldId: 'custcol_xpm_po_item_rate', line: i })
        let clarity = rec.getCurrentSublistValue({ sublistId: lineType, fieldId: 'custcol_xpm_item_clarity', line: i })
        let cps = rec.getCurrentSublistValue({ sublistId: lineType, fieldId: 'custcol_xpm_item_c_p_s', line: i })
        let rapdis = rec.getCurrentSublistValue({ sublistId: lineType, fieldId: 'custcol_xpm_item_rap_dis', line: i })

        if (sublineCount) {
          for (let sline = 0; sline < sublineCount; sline++) {
            subrec.selectLine({ sublistId: 'inventoryassignment', line: sline })
            let id = subrec.getCurrentSublistValue({ sublistId: 'inventoryassignment', fieldId: 'internalid', line: sline })
            // let serial = subrec.getCurrentSublistValue({ sublistId: 'inventoryassignment', fieldId: 'issueinventorynumber', line: sline })
            let serial_text = ''
            if (rec.type == 'inventoryadjustment' || rec.type == 'itemreceipt') {
              serial_text = subrec.getCurrentSublistText({ sublistId: 'inventoryassignment', fieldId: 'receiptinventorynumber', line: sline })
            } else {
              serial_text = subrec.getCurrentSublistText({ sublistId: 'inventoryassignment', fieldId: 'issueinventorynumber', line: sline })
            }
            let location = subrec.getCurrentSublistValue({ sublistId: 'inventoryassignment', fieldId: 'location', line: sline })
            let line_id = subrec.getCurrentSublistValue({ sublistId: 'inventoryassignment', fieldId: 'lineid', line: sline })
            let quantity = subrec.getCurrentSublistValue({ sublistId: 'inventoryassignment', fieldId: 'quantity', line: sline })
            let status = subrec.getCurrentSublistValue({ sublistId: 'inventoryassignment', fieldId: 'status', line: sline })
            allItem.push({
              item: item,
              id: id,
              product_code: item,
              serial: serial_text,
              location: location,
              line_id: line_id,
              quantity: quantity,
              status: status,
              weight: weight,
              size: size,
              sizect: sizect,
              shape: shape,
              color: color,
              cogs: cogs,
              clarity: clarity,
              cps: cps,
              rapdis: rapdis,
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

  function lineType(rec) {
    if (rec.type == 'inventorytransfer' || rec.type == 'inventoryadjustment') {
      return 'inventory'
    } else {
      return 'item'
    }
  }

  function searchInventorySerial(item, serial) {
    try {
      let filters = [
        ["item", "anyof", item]
      ]

      log.debug('serial', serial)

      let serialArr = []
      if (serial.length) {
        serial.forEach((ser) => {
          if (serialArr.length) serialArr.push(["OR", ["inventorynumber", "is", ser]])
          else serialArr.push(["inventorynumber", "is", ser])
        })
        filters.push('AND', serialArr)
      }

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
            inventorynumber: result.getValue('inventorynumber')
          })
        });
      });

      return results;
    } catch (error) {
      log.error('searchInventorySerial error', error)
      return []
    }
  }

  function reduce(context) {

  }

  function summarize(summary) {

  }

  return {
    getInputData: getInputData,
    map: map,
    // reduce: reduce,
    // summarize: summarize
  }
});
