/**
 *@NApiVersion 2.1
 *@NScriptType Restlet
 */
define(['N/record', 'N/search', 'N/runtime'], function (record, search, runtime) {

  function _get(context) {

  }

  function _post(context) {
    try {
      let adjcontext = context
      let transfercontext = context

      createInventoryTransfer(transfercontext)

      //delay 3 seconds to make sure inventory transfer created first
      // pause(1);

      let value = createTransactionn(adjcontext, 'post')

      try {
        createLog('Transaction', 'POST', context, value, 'Inventory Adjustment')
      } catch (error) {
        log.error('Create Log Error', error)
      }

      return value
    } catch (error) {
      throw error
    }
  }

  function _put(context) {
    let value = createTransactionn(context, 'put')
    try {
      createLog('Transaction', 'PUT', context, value, 'Inventory Adjustment')
    } catch (error) {
      log.error('Create Log Error', error)
    }
    return value
  }

  function _delete(context) {

  }

  function createInventoryTransfer(context) {
    try {
      let value = context
      log.debug('value createInventoryTransfer', value)
      let objectKeys = Object.keys(value)

      let objectValues = {}
      let irhasLine = true

      // transfer first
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

      // Create Inventort transfer when quuantity less than 0
      let adj_item_less_zero = []
      let items_that_need_it = []
      try {
        if (objectValues['item']) {
          let items = objectValues['item'].items
          log.debug('items', items)
          for (let i in items) {
            if (items[i]['adjustqtyby'] < 0) {
              adj_item_less_zero.push(items[i])
            }
          }
        }

        log.debug('adj_item_less_zero', adj_item_less_zero)

        if (adj_item_less_zero.length) {
          // create condtions
          // ["item","anyof","6585"],"AND",["inventorynumber","is","3333"]
          let conditions = []
          for (let i in adj_item_less_zero) {
            let condition = []
            condition.push(["inventorynumber", "is", adj_item_less_zero[i]['inventorydetail']['inventoryassignment'][0]['issueinventorynumber']])
            condition.push("AND")
            condition.push(["formulatext: {item}", "is", adj_item_less_zero[i]['item']])
            conditions.push(condition)
          }
          let searchInventoryNumberResult = searchInventoryNumber(conditions)
          log.debug('searchInventoryNumberResult', searchInventoryNumberResult)

          // compare location from inventory number and adj location
          // if location different push to items_that_need_it
          for (let i in adj_item_less_zero) {
            let inventorynumber_filter = searchInventoryNumberResult.filter((inv) =>
              inv.item_text == adj_item_less_zero[i]['item'] &&
              inv.inventorynumber == adj_item_less_zero[i]['inventorydetail']['inventoryassignment'][0]['issueinventorynumber']
            )
            log.debug('inventorynumber_filter', inventorynumber_filter)
            if (inventorynumber_filter.length) {
              if (inventorynumber_filter[0]['location'] != objectValues['adjlocation']) {
                adj_item_less_zero[i]['locationnew'] = inventorynumber_filter[0]['location']
                adj_item_less_zero[i]['transferlocation'] = objectValues['adjlocation']

                // quantity to positive
                adj_item_less_zero[i]['adjustqtyby'] = adj_item_less_zero[i]['adjustqtyby']
                adj_item_less_zero[i]['inventorydetail']['inventoryassignment'][0]['quantity'] = adj_item_less_zero[i]['inventorydetail']['inventoryassignment'][0]['quantity']

                items_that_need_it.push(adj_item_less_zero[i])
              }
            }
          }
          log.debug('items_that_need_it', items_that_need_it)

          if (items_that_need_it.length) {
            // Group With location
            let group_with_location = [... new Set(items_that_need_it.map(item => item.locationnew))];
            // add Header from objectValues that are not item

            for (let i in group_with_location) {
              group_with_location = group_with_location.map((loc) => {
                let items = items_that_need_it.filter((item) => item.locationnew == loc)
                let transfer_location = items[0]['transferlocation']

                let trandate = objectValues['trandate']
                let department = objectValues['department']
                let cseg_pm_channel = objectValues['cseg_pm_channel']
                let cseg_xpm_product_bn = objectValues['cseg_xpm_product_bn']
                let custbody_xpm_last_interface_time = objectValues['custbody_xpm_last_interface_time']

                // pop location and transfer location from items
                items = items.map((item) => {

                  return {
                    item: item['item'],
                    location: loc,
                    department: item['department'],
                    cseg_pm_channel: item['cseg_pm_channel'],
                    cseg_xpm_product_bn: item['cseg_xpm_product_bn'],
                    adjustqtyby: item['adjustqtyby'],
                    inventorydetail: item['inventorydetail'],
                  }
                })
                return {
                  memo: `Transfer for negative adjustment quantity`,
                  trandate: trandate,
                  transferlocation: transfer_location,
                  location: loc,
                  department: department,
                  cseg_pm_channel: cseg_pm_channel,
                  cseg_xpm_product_bn: cseg_xpm_product_bn,
                  custbody_xpm_last_interface_time: custbody_xpm_last_interface_time,
                  items: items
                }
              })
            }

            log.debug('group_with_location', group_with_location)

            group_with_location.forEach((transfer) => {
              let transferrec = record.create({
                type: 'inventorytransfer',
                isDynamic: true
              })

              let objectValuesKeystf = Object.keys(transfer)

              for (let obj in objectValuesKeystf) {
                if (objectValuesKeystf[obj] == 'items') {
                  let items = transfer[objectValuesKeystf[obj]]
                  for (let i in items) {
                    log.debug('items[i]', items[i])
                    transferrec.selectNewLine({
                      sublistId: 'inventory'
                    })

                    let itemKeys = Object.keys(items[i])
                    log.debug('itemKeys', itemKeys)
                    for (let itemObj in itemKeys) {
                      if (itemKeys[itemObj] == 'inventorydetail') {
                        let invKeys = Object.keys(items[i][itemKeys[itemObj]])

                        for (let invObj in invKeys) {
                          if (invKeys[invObj] == 'inventoryassignment') {
                            let invKeyf = items[i][itemKeys[itemObj]][invKeys[invObj]]

                            let subRecord = transferrec.getCurrentSublistSubrecord({
                              sublistId: 'inventory',
                              fieldId: itemKeys[itemObj],
                              line: i,
                            });
                            invKeyf.forEach((inv) => {
                              let invKey = Object.keys(inv)
                              subRecord.selectNewLine(invKeys[invObj])
                              log.debug('subRecord', subRecord)
                              for (let invObjCh in invKey) {

                                if (invKey[invObjCh] == 'issueinventorynumber' || invKey[invObjCh] == 'receiptinventorynumber' || invKey[invObjCh] == 'status') {
                                  subRecord.setCurrentSublistText({
                                    sublistId: invKeys[invObj],
                                    fieldId: invKey[invObjCh],
                                    text: inv[invKey[invObjCh]],
                                    line: i
                                  })
                                } else if (invKey[invObjCh] == 'quantity') {
                                  subRecord.setCurrentSublistValue({
                                    sublistId: invKeys[invObj],
                                    fieldId: invKey[invObjCh],
                                    value: Math.abs(inv[invKey[invObjCh]]),
                                    line: i
                                  })
                                }
                                else {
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
                              sublistId: 'inventory',
                              fieldId: itemKeys[itemObj],
                              value: items[i][itemKeys[itemObj]],
                              line: i
                            })
                          }
                        }

                      } else if (itemKeys[itemObj] == 'item') {
                        const id_item = getInternal({
                          type: "inventoryitem",
                          filters: [["name", "is", items[i][itemKeys[itemObj]]]],
                        });

                        if (id_item.length) {
                          try {
                            transferrec.setCurrentSublistValue({
                              sublistId: 'inventory',
                              fieldId: 'item',
                              value: id_item[0].internalid,
                              line: i
                            })
                          } catch (error) {
                            throw `Item ${items[i][itemKeys[itemObj]]} not found`
                          }
                        }
                      } else if (itemKeys[itemObj] == 'department' || itemKeys[itemObj] == 'cseg_pm_channel' || itemKeys[itemObj] == 'cseg_xpm_product_bn') {
                        transferrec.setCurrentSublistText({
                          sublistId: 'inventory',
                          fieldId: itemKeys[itemObj],
                          text: items[i][itemKeys[itemObj]],
                          line: i
                        })
                      } else if (itemKeys[itemObj] == 'adjustqtyby') {
                        transferrec.setCurrentSublistValue({
                          sublistId: 'inventory',
                          fieldId: itemKeys[itemObj],
                          value: Math.abs(items[i][itemKeys[itemObj]]),
                          line: i
                        })
                      }
                      else {
                        log.debug('itemKeys[itemObj] line else', itemKeys[itemObj])
                        log.debug('transfer[objectValuesKeystf[obj]] line else', items[i][itemKeys[itemObj]])
                        if (itemKeys[itemObj] !== 'location' || itemKeys[itemObj] !== 'transferlocation') {
                          transferrec.setCurrentSublistValue({
                            sublistId: 'inventory',
                            fieldId: itemKeys[itemObj],
                            value: items[i][itemKeys[itemObj]],
                            line: i
                          })
                        }
                      }
                    }
                    log.debug('commit line', i)
                    transferrec.commitLine({
                      sublistId: 'inventory'
                    })
                  }


                } else if (objectValuesKeystf[obj] == 'trandate') {
                  let spltdate = transfer[objectValuesKeystf[obj]].includes('/') ? transfer[objectValuesKeystf[obj]].split('/') : transfer[objectValuesKeystf[obj]].split('-')
                  let date
                  if (transfer[objectValuesKeystf[obj]].includes('/')) date = new Date(spltdate[2], spltdate[1] - 1, spltdate[0],)
                  else date = new Date(spltdate[0], spltdate[1] - 1, spltdate[2])
                  transferrec.setValue({
                    fieldId: objectValuesKeystf[obj],
                    value: date
                  })
                } else if (objectValuesKeystf[obj] == 'department' || objectValuesKeystf[obj] == 'cseg_pm_channel' || objectValuesKeystf[obj] == 'cseg_xpm_product_bn') {

                  transferrec.setText({
                    fieldId: objectValuesKeystf[obj],
                    text: transfer[objectValuesKeystf[obj]]
                  })
                  log.debug('...')
                  let value_set = transferrec.getValue(objectValuesKeystf[obj])
                  log.debug('value_set', value_set)
                }
                else {
                  transferrec.setValue({
                    fieldId: objectValuesKeystf[obj],
                    value: transfer[objectValuesKeystf[obj]]
                  })


                }
              }



              let transferid = transferrec.save({
                enableSourcing: true,
                // ignoreMandatoryFields: true
              })

              log.debug('transferid', transferid)
            })

          }

        }
      } catch (error) {
        log.error('Create Inventory Transfer error', error)
        return {
          status: 'error',
          message: 'Error creating Inventory Transfer for items with negative adjustment quantity'
        }
      }
    } catch (error) {
      log.error('createInventoryTransfer error', error)
      throw error
    }
  }

  function createTransactionn(context, apitype) {
    let value = context
    log.debug('value createTransactionn', value)
    try {
      if (apitype == 'put') {
        if (!value.tranid) {
          throw 'Document Number (tranid) is required'
        }
        let searchedInternalId = searchTransactionByDocNumber(value.tranid)
        log.debug('searchedInternalId', searchedInternalId)
        if (!searchedInternalId) {
          throw 'Transaction not found with document number: ' + value.tranid
        }
        value.internalid = searchedInternalId
      }

      let objectKeys = Object.keys(value)

      let objectValues = {}
      let irhasLine = true


      log.debug('usage after create transfer', runtime.getCurrentScript().getRemainingUsage())

      objectValues = {}
      {
        for (let i in objectKeys) {
          objectValues[objectKeys[i]] = value[objectKeys[i]]
          continue
        }
      }

      log.debug('objectValues !!!', objectValues)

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
          type: 'inventoryadjustment',
          isDynamic: true,
          id: value.internalid
        })
      } else {
        tranrec = record.create({
          type: 'inventoryadjustment',
          isDynamic: true
        })
        // }
      }
      value.type = tranrec.type
      let sublistType = 'inventory'

      if (value.type == 'transferorder' || value.type == 'itemreceipt') {
        sublistType = 'item'
      }

      // Zero out existing lines, save, then delete them and add the new ones.
      // Setting adjustqtyby to 0 and clearing inventoryassignment, then saving,
      // reverses the original inventory effect so the serial numbers are
      // released. Otherwise re-adding the same serials fails with
      // "serial numbers are already in inventory" because NetSuite validates
      // serials at line-commit time against current DB state.
      if (value.internalid && value.item) {
        let lineCount = tranrec.getLineCount({
          sublistId: sublistType
        })

        if (lineCount > 0) {
          for (let i = 0; i < lineCount; i++) {
            tranrec.selectLine({
              sublistId: sublistType,
              line: i
            })

            let subrecord = tranrec.getCurrentSublistSubrecord({
              sublistId: sublistType,
              fieldId: 'inventorydetail'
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

            tranrec.setCurrentSublistValue({
              sublistId: sublistType,
              fieldId: 'adjustqtyby',
              value: 0
            })

            tranrec.commitLine({
              sublistId: sublistType
            })
          }

          tranrec.save({
            enableSourcing: true,
            ignoreMandatoryFields: true
          })

          tranrec = record.load({
            type: 'inventoryadjustment',
            isDynamic: true,
            id: value.internalid
          })

          let cleanLineCount = tranrec.getLineCount({
            sublistId: sublistType
          })
          for (let i = cleanLineCount - 1; i >= 0; i--) {
            tranrec.removeLine({
              sublistId: sublistType,
              line: i
            })
          }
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
                } else if (itemKeys[itemObj] == 'item' ||
                  // itemKeys[itemObj] == 'location' ||
                  itemKeys[itemObj] == 'department' ||
                  itemKeys[itemObj] == 'cseg_pm_channel'
                  || itemKeys[itemObj] == 'cseg_xpm_product_bn'
                  || itemKeys[itemObj] == 'units') {

                  if (itemKeys[itemObj] == 'cseg_xpm_product_bn') {
                    const id_product = getInternal({
                      type: "customrecord_cseg_xpm_product_bn",
                      filters: [["name", "is", items[i][itemKeys[itemObj]]]],
                    });

                    if (id_product.length) {
                      tranrec.setCurrentSublistValue({
                        sublistId: sublistType,
                        fieldId: 'cseg_xpm_product_bn',
                        value: id_product[0].internalid,
                        line: i
                      })
                    }
                  } else if (itemKeys[itemObj] == 'item') {
                    const id_item = getInternal({
                      type: "inventoryitem",
                      filters: [["name", "is", items[i][itemKeys[itemObj]]]],
                    });

                    log.debug('id_item', id_item)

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
                  }

                  else if (itemKeys[itemObj] == 'location') {
                    const id_location = getInternal({
                      type: "location",
                      filters: [["name", "contains", items[i][itemKeys[itemObj]]]],
                    });

                    if (id_location.length) {
                      tranrec.setCurrentSublistValue({
                        sublistId: sublistType,
                        fieldId: 'location',
                        value: id_location[0]?.internalid,
                        line: i
                      })
                    }
                  }
                  else {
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
                  log.debug('itemKeys[itemObj]', itemKeys[itemObj])
                  log.debug('items[i][itemKeys[itemObj]]', items[i][itemKeys[itemObj]])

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
          objectValuesKeys[obj] == 'account' ||
          objectValuesKeys[obj] == 'department' ||
          // objectValuesKeys[obj] == 'location' ||
          objectValuesKeys[obj] == 'cseg_pm_channel' ||
          objectValuesKeys[obj] == 'cseg_xpm_product_bn'
          // objectValuesKeys[obj] == 'adjlocation'
        ) {
          tranrec.setText({
            fieldId: objectValuesKeys[obj],
            text: objectValues[objectValuesKeys[obj]]
          })
        }
        // else if (objectValuesKeys[obj] == 'location' || objectValuesKeys[obj] == 'adjlocation') {
        //   const id_location = getInternal({
        //     type: "location",
        //     filters: [["name", "contains", objectValues[objectValuesKeys[obj]]]],
        //   });

        //   log.debug('objectValuesKeys[obj]', objectValuesKeys[obj])
        //   log.debug('id_location', id_location[0].internalid)

        //   if (id_location.length) {
        //     tranrec.setValue({
        //       fieldId: objectValuesKeys[obj],
        //       value: id_location[0].internalid
        //     })
        //   }
        // }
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
        return {
          status: 'Success',
          message: 'Inventory Adjust created',
          transactionid: tranid
        }
      } else {
        return {
          status: 'Success',
          message: 'Inventory Adjust updated',
          transactionid: tranid
        }
      }

    } catch (error) {
      // try {
      //   let errorrec = record.create({
      //     type: 'customrecord_xv1_log_api_error',
      //     isDynamic: true
      //   })

      //   errorrec.setValue('custrecord_pm_error_rec_type', value.type)
      //   errorrec.setValue('custrecord_pm_error_message', error.message)
      //   errorrec.setValue('custrecord_pm_error_body', JSON.stringify(value))
      //   let logrec = errorrec.save()
      // } catch (error) {
      //   log.error('Error Log Error', error)
      // }
      // log.error('Map error', error)

      return {
        status: 'Error',
        message: error.message,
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

  function searchTransactionByDocNumber(docNumber) {
    try {
      const tranSearchObj = search.create({
        type: 'inventoryadjustment',
        filters: [
          ['type', 'anyof', 'InvAdjst'],
          'AND',
          ['numbertext', 'is', docNumber],
          'AND',
          ['mainline', 'is', 'T']
        ],
        columns: ['internalid']
      })

      let internalid = null
      tranSearchObj.run().each(function (result) {
        internalid = result.getValue('internalid')
        return false
      })

      return internalid
    } catch (error) {
      log.error('searchTransactionByDocNumber error', error)
      return null
    }
  }

  function searchInventoryNumber(conditions) {
    try {
      let filters = [
        [
          ["isonhand", "is", "T"],
          "OR",
          ["quantityintransit", "greaterthanorequalto", "1"]
        ]
      ]

      if (conditions.length) {
        filters.push("AND")
        let con = []
        conditions.forEach((condition) => {
          if (con.length) {
            con.push("OR")
          }
          con.push(condition)
        })
        filters.push(con)
      } else {
        return []
      }

      log.debug('filters', filters)


      const inventorynumberSearchObj = search.create({
        type: "inventorynumber",
        filters: filters,
        columns:
          [
            "internalid",
            "inventorynumber",
            "item",
            search.createColumn({
              name: "displayname",
              join: "item"
            }),
            "location",
            "memo",
            "location",
            "quantityonhand",
            "quantityavailable",
            "quantityonorder",
            "isonhand",
            "quantityintransit"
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
            internalId: result.getValue('internalid'),
            inventorynumber: result.getValue('inventorynumber'),
            item: result.getValue('item'),
            item_text: result.getText('item'),
            item_displayname: result.getValue({ name: 'displayname', join: 'item' }),
            location: result.getValue('location'),
            memo: result.getValue('memo'),
            quantityonhand: result.getValue('quantityonhand'),
            quantityavailable: result.getValue('quantityavailable'),
            quantityonorder: result.getValue('quantityonorder'),
            isonhand: result.getValue('isonhand'),
            quantityintransit: result.getValue('quantityintransit'),
          })
        });
      });

      return results;
    } catch (error) {
      log.error('searchInventorySerial error', error)
      return []
    }
  }

  function pause(waitTime) { //seconds
    try {
      var endTime = new Date().getTime() + waitTime * 1000;
      var now = null;
      do {
        //throw in an API call to eat time
        now = new Date().getTime(); //
      } while (now < endTime);
    } catch (e) {
      log.error("ERROR", "not enough sleep");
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
