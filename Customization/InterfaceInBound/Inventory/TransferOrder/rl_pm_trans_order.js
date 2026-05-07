/**
 *@NApiVersion 2.1
 *@NScriptType Restlet
 */
define(['N/record', 'N/search'], function (record, search) {

  function _get(context) {

  }

  function _post(context) {
    let value = createTransactionn(context, 'post')
    return value
  }

  function _put(context) {
    let value = createTransactionn(context, 'put')
    return value
  }

  function _delete(context) {

  }

  function createTransactionn(context, apitype) {
    let value = context
    log.debug('value', value)
    try {

      if (!value.internalid && apitype == 'put') {
        throw 'Internal Id is required'
      }

      let searchTransferOrderResult = searchTransferOrder(value.tranid)
      log.debug('searchTransferOrderResult', searchTransferOrderResult)
      if (searchTransferOrderResult.length && !value.internalid) {
        throw `Transfer Order ${value.tranid} already exist`
      }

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
      // if (value.type == 'itemfulfillment' || value.type == 'itemreceipt') {
      //   tranrec = record.transform({
      //     fromType: 'transferorder',
      //     fromId: value.refid,
      //     toType: value.type,
      //     isDynamic: true,
      //   });
      // } else {
      if (value.internalid) {
        tranrec = record.load({
          type: 'transferorder',
          isDynamic: true,
          id: value.internalid
        })
      } else {
        tranrec = record.create({
          type: 'transferorder',
          isDynamic: true
        })
        // }
      }
      value.type = tranrec.type
      let sublistType = 'inventory'

      if (value.type == 'transferorder' || value.type == 'itemreceipt') {
        sublistType = 'item'
      }

      // Remove All Line 
      if (value.internalid && value.item) {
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
                  let invKeys = Object.keys(items[i][itemKeys[itemObj]])

                  for (let invObj in invKeys) {
                    if (invKeys[invObj] == 'inventoryassignment') {
                      let invKeyf = items[i][itemKeys[itemObj]][invKeys[invObj]]

                      if (invKeyf.length) {
                        let subRecord = tranrec.getCurrentSublistSubrecord({
                          sublistId: sublistType,
                          fieldId: itemKeys[itemObj],
                          line: i,
                        });
                        log.debug('subRecord', subRecord)

                        invKeyf.forEach((inv) => {
                          let invKey = Object.keys(inv)
                          subRecord.selectNewLine(invKeys[invObj])
                          log.debug('subRecord', subRecord)
                          for (let invObjCh in invKey) {

                            if (invKey[invObjCh] == 'issueinventorynumber' || invKey[invObjCh] == 'receiptinventorynumber' || invKey[invObjCh] == 'status') {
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
                      }
                    } else {
                      log.debug('itemKeys[itemObj]!1', itemKeys[itemObj])
                      log.debug('items[i][itemKeys[itemObj]]!1', items[i][itemKeys[itemObj]])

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
                } else if (itemKeys[itemObj] == 'item' || itemKeys[itemObj] == 'location' || itemKeys[itemObj] == 'department' || itemKeys[itemObj] == 'cseg_pm_channel'
                  || itemKeys[itemObj] == 'cseg_xpm_product_bn'
                  || itemKeys[itemObj] == 'units') {

                  if (itemKeys[itemObj] == 'cseg_xpm_product_bn') {
                    const id_product = getInternal({
                      type: "customrecord_cseg_xpm_product_bn",
                      filters: [["name", "is", items[i][itemKeys[itemObj]]]],
                    });

                    try {
                      tranrec.setCurrentSublistValue({
                        sublistId: sublistType,
                        fieldId: 'cseg_xpm_product_bn',
                        value: id_product[0].internalid,
                        line: i
                      })
                    } catch (error) {
                      throw `Product BN ${items[i][itemKeys[itemObj]]} not found`
                    }
                  } else if (itemKeys[itemObj] == 'location') {
                    const id_location = getInternal({
                      type: "location",
                      filters: [["name", "contains", items[i][itemKeys[itemObj]]]],
                    });

                    // log.debug('id_location', id_location)

                    if (id_location.length) {
                      try {
                        tranrec.setCurrentSublistValue({
                          sublistId: sublistType,
                          fieldId: 'location',
                          value: id_location[0].internalid,
                          line: i
                        })
                      } catch (error) {
                        throw `Location ${items[i][itemKeys[itemObj]]} not found`
                      }
                    }
                  } else if (itemKeys[itemObj] == 'item') {
                    const id_item = getInternal({
                      type: "inventoryitem",
                      filters: [["name", "is", items[i][itemKeys[itemObj]]]],
                    });

                    // log.debug('id_item', id_item)

                    if (id_item.length) {
                      try {
                        tranrec.setCurrentSublistValue({
                          sublistId: sublistType,
                          fieldId: 'item',
                          value: id_item[0].internalid,
                          line: i
                        })
                      } catch (error) {
                        throw `Item ${items[i][itemKeys[itemObj]]} not found`
                      }
                    }
                  } else if (itemKeys[itemObj] == 'department') {
                    const id_department = getInternal({
                      type: "department",
                      filters: [["name", "is", items[i][itemKeys[itemObj]]]],
                    });

                    // log.debug('id_department', id_department)

                    if (id_department.length) {
                      try {
                        tranrec.setCurrentSublistValue({
                          sublistId: sublistType,
                          fieldId: 'department',
                          value: id_department[0].internalid,
                          line: i
                        })
                      } catch (error) {
                        throw `Department ${items[i][itemKeys[itemObj]]} not found`
                      }
                    }
                  }
                  else {
                    log.debug('itemKeys[itemObj]', itemKeys[itemObj])
                    log.debug('items[i][itemKeys[itemObj]]', items[i][itemKeys[itemObj]])

                    tranrec.setCurrentSublistText({
                      sublistId: sublistType,
                      fieldId: itemKeys[itemObj],
                      text: items[i][itemKeys[itemObj]],
                      line: i
                    })
                  }
                  // log.debug('val', val)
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

        } else if (objectValuesKeys[obj] == 'custbody_xpm_last_interface_time' ||
          objectValuesKeys[obj] == 'customer' ||
          objectValuesKeys[obj] == 'account'
          || objectValuesKeys[obj] == 'department' ||
          // objectValuesKeys[obj] == 'location' ||
          objectValuesKeys[obj] == 'cseg_pm_channel' ||
          objectValuesKeys[obj] == 'cseg_xpm_product_bn' ||
          // objectValuesKeys[obj] == 'adjlocation' ||
          // objectValuesKeys[obj] == 'transferlocation' ||
          objectValuesKeys[obj] == 'custbody_xpm_type_of_transfer_order' ||
          objectValuesKeys[obj] == 'employee' ||
          objectValuesKeys[obj] == 'incoterm'

        ) {
          log.debug('objectValuesKeys[obj]', objectValuesKeys[obj])
          log.debug('objectValues[objectValuesKeys[obj]]', objectValues[objectValuesKeys[obj]])

          tranrec.setText({
            fieldId: objectValuesKeys[obj],
            text: objectValues[objectValuesKeys[obj]]
          })
        }
        //  else if (objectValuesKeys[obj] == 'location' || objectValuesKeys[obj] == 'adjlocation' || objectValuesKeys[obj] == 'transferlocation') {
        //   const id_location = getInternal({
        //     type: "location",
        //     filters: [["name", "contains", objectValues[objectValuesKeys[obj]]]],
        //   });

        //   log.debug('id_location', id_location)

        //   if (id_location.length) {
        //     try {
        //       tranrec.setValue({
        //         fieldId: objectValuesKeys[obj],
        //         value: id_location[0].internalid
        //       })
        //     } catch (error) {
        //       throw `Location ${objectValues[objectValuesKeys[obj]]} not found`
        //     }
        //   }
        // }
        else {
          log.debug('objectValuesKeys[obj]!!', objectValuesKeys[obj])
          log.debug('objectValues[objectValuesKeys[obj]]!!', objectValues[objectValuesKeys[obj]])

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

      tranid = tranrec.save(
        {
          enableSourcing: true,
          // ignoreMandatoryFields: true
        }
      )

      log.debug('tranid', tranid)

      // // Add Line Info In Item Receipt
      // if (value.type == 'itemreceipt') {
      //   let currec = record.load({
      //     type: value.type,
      //     id: tranid,
      //     isDynamic: true
      //   })c

      //   let allSerial = getAllItemAndSerial(currec, lineType(currec))
      //   log.debug('allSerial', allSerial)
      //   let searchInventorySerialResult = searchInventorySerial(allSerial.map((serial) => serial.item), allSerial.map((serial) => serial.serial))
      //   log.debug('searchInventorySerialResult', searchInventorySerialResult)


      //   let items = value.item.items
      //   log.debug('items', items)

      //   allSerial.forEach((serial) => {

      //     let itemFilter = items.filter((item) => item.item == serial.item && item.inventorynumber == serial.serial)

      //     if (itemFilter.length) {
      //       log.debug('itemFilter', itemFilter)
      //       for (let i in itemFilter) {
      //         let itemKeys = Objet.keys(itemFilter[0])
      //         log.debug('itemKeys', itemKeys)
      //         currec.selectLine({
      //           sublistId: sublistType,
      //           line: serial.line
      //         })

      //         for (let itemObj in itemKeys) {

      //           log.debug('itemObj', itemObj)
      //           log.debug('itemFilter[i][itemKeys[itemObj]]', itemFilter[i][itemKeys[itemObj]])
      //           currec.setCurrentSublistValue({
      //             sublistId: sublistType,
      //             fieldId: itemKeys[itemObj],
      //             value: itemFilter[i][itemKeys[itemObj]],
      //             line: serial.line
      //           })

      //         }

      //         currec.commitLine({
      //           sublistId: sublistType
      //         })
      //       }



      //     }


      //   })

      //   currec.save()
      // }

      if (apitype == 'post') {
        let response = {
          status: 'Success',
          message: 'Transfer Order created',
          transactionid: tranid
        }

        createLog('Transfer Order', 'POST', value, response, 'Transfer Order')
        return response
      } else {
        let response = {
          status: 'Success',
          message: 'Transfer Order updated',
          transactionid: tranid
        }

        createLog('Transfer Order', 'PUT', value, response, 'Transfer Order')
        return response
      }

    } catch (error) {
      return {
        status: 'Error',
        message: error.message || error,
      }

    }
  }


  function lineType(rec) {
    if (rec.type == 'inventorytransfer' || rec.type == 'inventoryadjustment') {
      return 'inventory'
    } else {
      return 'item'
    }
  }

  function getInternal(params) {
    try {
      // log.debug("params", params);
      let filter_search = {};
      filter_search.type = params.type;
      filter_search.filters = params.filters;
      var searchObj = search.create({
        ...filter_search,
        columns: ["internalid"],
      });
      var results = [];
      var val = [];
      var i = 0;
      var resultSet = searchObj.run();

      do {
        slice = resultSet.getRange({ start: i, end: i + 1000 });
        val = val.concat(slice);
        i += 1000;
      } while (slice.length >= 1000);

      results = val.map((e) => {
        return {
          internalid: e.getValue("internalid"),
        };
      });

      return results;
    } catch (error) {
      log.debug("🚀 ~ getInternal ~ error:", error);
    }
  }

  function searchTransferOrder(refid) {
    try {
      var transactionSearchObj = search.create({
        type: "transaction",
        filters:
          [

            ["type", "anyof", "TrnfrOrd"],
            "AND",
            ["numbertext", "is", refid],
            "AND",
            ["mainline", "is", "T"]
          ],
        columns:
          [
            "internalid",
            "tranid",
            'custbody_xpm_type_of_transfer_order'
          ]
      })

      var results = []
      const pagedData = transactionSearchObj.runPaged({
        pageSize: 1000
      });

      pagedData.pageRanges.forEach(function (pageRange) {
        const page = pagedData.fetch({ index: pageRange.index });
        page.data.forEach(function (result) {
          results.push({
            internalId: result.getValue('internalid'),
            tranid: result.getValue('tranid'),
            custbody_xpm_type_of_transfer_order: result.getValue('custbody_xpm_type_of_transfer_order')
          })
        });
      });

      return results;
    } catch (error) {
      log.error('searchTransferOrder error', error)
      return []
    }
  }

  function createLog(type, method, body, response, transtype) {
    try {
      let rec = record.create({
        type: 'customrecord_pm_api_log',
        isDynamic: true
      })

      rec.setText('custrecord_pm_api_log_rec_type', type)
      rec.setText('custrecord_pm_api_log_method', method)
      rec.setValue('custrecord_pm_api_transfer_type', 1)
      rec.setValue('custrecord_pm_api_log_body', JSON.stringify(body))
      rec.setValue('custrecord_pm_api_log_response', JSON.stringify(response))
      rec.setText('custrecord_pm_api_log_trans_type', transtype)

      rec.save()
    } catch (error) {
      log.error('createLog error', error)
    }
  }


  return {
    // get: _get,
    post: _post,
    put: _put,
    // delete: _delete
  }
});
