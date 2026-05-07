/**
 *@NApiVersion 2.1
 *@NScriptType Suitelet
 */
define(['N/record'], function (record) {

  function onRequest(context) {
    // var objRecord = record.copy({
    //   type: record.Type.INVENTORY_ADJUSTMENT,
    //   id: 1157,
    //   isDynamic: true,
    //   // defaultValues: {
    //   //     subsidiary: 107
    //   // }
    // });

    // objRecord.save()
    // return
    let value = {
      // tranid:'test1',
      account: 113,
      department: 5,
      adjlocation: 1,
      cseg_pm_channel: 1,
      cseg_xpm_product_bn: 1,
      type: 'inventoryadjustment',
      item: {
        items: [
          {
            item: 8,
            location: 1,
            adjustqtyby: 1,
            department: 5,
            cseg_pm_channel: 1,
            cseg_xpm_product_bn: 1,
            trandate: '5/2/2025',
            avgunitcost: 1060.61,
            inventorydetail: [
              {
                receiptinventorynumber: 'reess',
                quantity: 1,
              }
            ]
          }
        ]
      }
    }

    try {
      log.debug('value', value)
      let objectKeys = Object.keys(value)

      let objectValues = {}
      // let hasvat = false
      // let hasvat2 = false
      // let whtamountresult = 0
      // let account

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

      log.debug('value.type', value.type)

      let tranrec = record.create({
        type: value.type,
        isDynamic: true
      })
      tranrec.setValue('customform', '')

      let sublistType = 'inventory'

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

      // log.debug('objectValuesKeys', objectValuesKeys)

      for (let obj in objectValuesKeys) {
        // log.debug('objectValuesKeys[obj]', objectValuesKeys[obj])
        if (objectValuesKeys[obj] == 'item') {
          let item = objectValues[objectValuesKeys[obj]]
          let items = item.items

          for (let i in items) {
            let itemKeys = Object.keys(items[i])
            tranrec.selectLine({
              sublistId: sublistType,
              line: i
            })

            for (let itemObj in itemKeys) {
              log.debug('itemKeys[itemObj]', itemKeys[itemObj])
              if (itemKeys[itemObj] == 'inventorydetail') {

                let inventorydetail = items[i][itemKeys[itemObj]]

                // Get Location
                // let location = tranrec.getSublistValue({
                //   sublistId: sublistType,
                //   fieldId: 'location',
                //   line: i
                // })
                // log.debug('location', location)

                // log.debug('i', i)
                var subRecord = tranrec.getCurrentSublistSubrecord({
                  sublistId: 'inventory',
                  fieldId: 'inventorydetail',
                  line: i,
                });

                inventorydetail.map((inv, index) => {
                  let invKeys = Object.keys(inv)
                  subRecord.selectNewLine('inventoryassignment')
                  for (let invObj in invKeys) {
                    // if (invKeys[invObj] == 'issueinventorynumber' || invKeys[invObj] == 'receiptinventorynumber') {
                    //   subRecord.setCurrentSublistValue({
                    //     sublistId: 'inventoryassignment',
                    //     fieldId: invKeys[invObj],
                    //     value: inv[invKeys[invObj]],
                    //     line: index
                    //   })
                    // } else {

                    subRecord.setCurrentSublistValue({
                      sublistId: 'inventoryassignment',
                      fieldId: invKeys[invObj],
                      value: inv[invKeys[invObj]],
                      line: index
                    })
                    // }
                  }
                  subRecord.commitLine('inventoryassignment')

                  log.debug('subRecord', subRecord)
                })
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
        } else if (objectValuesKeys[obj] == 'trandate' || objectValuesKeys[obj] == 'duedate') {
          // log.debug('dddddate', objectValues[objectValuesKeys[obj]])
          let spltdate = objectValues[objectValuesKeys[obj]].includes('/') ? objectValues[objectValuesKeys[obj]].split('/') : objectValues[objectValuesKeys[obj]].split('-')
          let date
          if (objectValues[objectValuesKeys[obj]].includes('/')) date = new Date(spltdate[2], spltdate[1] - 1, spltdate[0],)
          else date = new Date(spltdate[0], spltdate[1] - 1, spltdate[2])
          log.debug('datedate', date)


          tranrec.setValue({
            fieldId: objectValuesKeys[obj],
            value: date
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

      // log.debug('tranrec', tranrec)

      // let date = tranrec.getValue('trandate')
      // log.debug('date', date)

      let lineCount = tranrec.getLineCount({
        sublistId: 'inventory'
      })

      log.debug('lineCount', lineCount)

      let tranid = tranrec.save({
        enableSourcing: false,
        ignoreMandatoryFields: false
      })
      log.debug('tranid', tranid)

    } catch (error) {
      log.error('error', error)
    }
  }

  return {
    onRequest: onRequest
  }
});
