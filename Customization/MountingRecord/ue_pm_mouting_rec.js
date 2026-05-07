/**
 *@NApiVersion 2.1
 *@NScriptType UserEventScript
 */
define(['N/record', 'N/search'], function (record, search) {

  function beforeLoad(context) {

  }

  function beforeSubmit(context) {

  }

  function afterSubmit(context) {
    const rec = context.newRecord;
    try {
      let mtrec = record.load({
        type: 'customrecord_pm_mounting_parent',
        id: rec.id,
        isDynamic: true
      })

      let searchMountingInfoResult = searchMountingInfo(rec.id)

      if (searchMountingInfoResult.length) {
        let total = 0
        // searchMountingInfoResult.forEach((e) => {
        //   total += parseFloat(e.price)
        // })

        // mtrec.setValue('custrecord_pm_mounting_sum_price', total)




        try {
          // Set Price all Line
          log.debug('searchMountingInfoResult', searchMountingInfoResult)
          let item = [...new Set(searchMountingInfoResult.map(i => i.item))]
          let serial = [...new Set(searchMountingInfoResult.map(i => i.serial).filter(i => i))]

          let seachInventoryDetailResult = searchInventorySerial(item, serial)
          log.debug('seachInventoryDetailResult', seachInventoryDetailResult)

          let itemrec = record.load({
            type: record.Type.INVENTORY_ITEM,
            id: item[0]
          })


          if (serial.length) {
            // let searchInventorySerialResult = searchInventorySerial(item[0], serial)
            // if (searchInventorySerialResult.length) {
            //   price = parseFloat(searchInventorySerialResult[0].price) || price
            // }
          }

          let linecount = mtrec.getLineCount({
            sublistId: 'recmachcustrecord_pm_mounting_info_fg'
          })

          for (let i = 0; i < linecount; i++) {
            mtrec.selectLine({
              sublistId: 'recmachcustrecord_pm_mounting_info_fg',
              line: i
            })

            let lineitem = mtrec.getCurrentSublistValue({
              sublistId: 'recmachcustrecord_pm_mounting_info_fg',
              fieldId: 'custrecord_pm_mounting_info_item'
            })

            let serial = mtrec.getCurrentSublistText({
              sublistId: 'recmachcustrecord_pm_mounting_info_fg',
              fieldId: 'custrecord_pm_mounting_info_serial'
            }) || mtrec.getCurrentSublistValue({
              sublistId: 'recmachcustrecord_pm_mounting_info_fg',
              fieldId: 'custrecord_pm_mounting_info_def_serial'
            })

            let lineprice = 0
            let filteritem = searchMountingInfoResult.filter(f => f.item == lineitem)

            if (filteritem.length) {
              lineprice = parseFloat(filteritem[0].item_price) || 0
            }

            log.debug('lineprice', lineprice)
            log.debug('seachInventoryDetailResult', seachInventoryDetailResult.length)

            if (seachInventoryDetailResult.length) {
              log.debug('serial', serial)
              log.debug('lineitem', lineitem)
              let filterserial = seachInventoryDetailResult.filter(f => f.inventorynumber == serial && f.item == lineitem)
              if (filterserial.length) {
                lineprice = parseFloat(filterserial[0].price) || lineprice

                log.debug('filterserial[0].price', filterserial[0].price)
                log.debug('lineprice', lineprice)
                log.debug('filterserial', filterserial)
                let serial_no = mtrec.getCurrentSublistValue({
                  sublistId: 'recmachcustrecord_pm_mounting_info_fg',
                  fieldId: 'custrecord_pm_mounting_info_serial'
                })
                log.debug('serial_no', serial_no)
                if (!serial_no) {
                  serial_no = filterserial[0].inventorynumber
                  mtrec.setCurrentSublistValue({
                    sublistId: 'recmachcustrecord_pm_mounting_info_fg',
                    fieldId: 'custrecord_pm_mounting_info_serial',
                    value: filterserial[0].internalId
                  })
                }

              }
            }

            mtrec.setCurrentSublistValue({
              sublistId: 'recmachcustrecord_pm_mounting_info_fg',
              fieldId: 'custrecord_pm_mounting_info_price',
              value: lineprice
            })

            let getlineprice = mtrec.getCurrentSublistValue({
              sublistId: 'recmachcustrecord_pm_mounting_info_fg',
              fieldId: 'custrecord_pm_mounting_info_price'
            })


            total += getlineprice


            let price = mtrec.getCurrentSublistValue({
              sublistId: 'recmachcustrecord_pm_mounting_info_fg',
              fieldId: 'custrecord_pm_mounting_info_price'
            })
            log.debug('price', price)

            mtrec.commitLine({
              sublistId: 'recmachcustrecord_pm_mounting_info_fg'
            })
          }


        } catch (error) {
          log.error('Set Price all Line error', error)
        }
        mtrec.setValue('custrecord_pm_mounting_sum_price', total)

        mtrec.save()
      }



    } catch (error) {
      log.error('afterSubmit error', error)
    }
  }

  function searchMountingInfo(id) {
    try {
      var customrecord_pm_mounting_infoSearchObj = search.create({
        type: "customrecord_pm_mounting_info",
        filters:
          [
            ["custrecord_pm_mounting_info_fg", "anyof", id]
          ],
        columns:
          [
            "scriptid",
            "custrecord_pm_mounting_info_fg",
            "custrecord_pm_mounting_info_item",
            search.createColumn({ name: "custitem_pm_sell_price_avg", join: 'custrecord_pm_mounting_info_item' }),
            "custrecord_pm_mounting_info_diamond",
            "custrecord_pm_mounting_info_serial",
            "custrecord_pm_mounting_info_price",
            "custrecord_pm_mounting_info_po",
            "custrecord_pm_mounting_info_remark",
            "custrecord_pm_mounting_info_last_inf",
            "custrecord_pm_mounting_info_def_serial"
          ]
      })

      var results = []
      const pagedData = customrecord_pm_mounting_infoSearchObj.runPaged({
        pageSize: 1000
      });

      pagedData.pageRanges.forEach(function (pageRange) {
        const page = pagedData.fetch({ index: pageRange.index });
        page.data.forEach(function (result) {
          results.push({
            scriptid: result.getValue('scriptid'),
            fg: result.getValue('custrecord_pm_mounting_info_fg'),
            item: result.getValue('custrecord_pm_mounting_info_item'),
            body: result.getValue('custrecord_pm_mounting_info_body'),
            diamond: result.getValue('custrecord_pm_mounting_info_diamond'),
            serial: result.getText('custrecord_pm_mounting_info_serial') || result.getValue('custrecord_pm_mounting_info_def_serial'),
            price: result.getValue('custrecord_pm_mounting_info_price'),
            po: result.getValue('custrecord_pm_mounting_info_po'),
            remark: result.getValue('custrecord_pm_mounting_info_remark'),
            last_inf: result.getValue('custrecord_pm_mounting_info_last_inf'),
            item_price: result.getValue({ name: "custitem_pm_sell_price_avg", join: 'custrecord_pm_mounting_info_item' }),
            def_serial: result.getValue('custrecord_pm_mounting_info_def_serial')
          })
        });
      });

      return results;
    } catch (error) {
      log.error('searchMountingInfo error', error)
      return []
    }
  }


  // function seachInventoryDetail(id) {
  //   try {
  //     let filters = [
  //       ["inventorynumber", "anyof", id]
  //     ]
  //     log.debug('filters', filters)


  //     var inventorydetailSearchObj = search.create({
  //       type: "inventorydetail",
  //       filters: filters,
  //       columns:
  //         [
  //           "item",
  //           "inventorynumber",
  //           "binnumber",
  //           "status",
  //           "quantity",
  //           "itemcount",
  //           "expirationdate",
  //           "location",
  //           "custitemnumber_pm_inv_number_price"
  //         ]
  //     });

  //     var results = []
  //     const pagedData = inventorydetailSearchObj.runPaged({
  //       pageSize: 1000
  //     });


  //     pagedData.pageRanges.forEach(function (pageRange) {
  //       const page = pagedData.fetch({ index: pageRange.index });
  //       page.data.forEach(function (result) {
  //         results.push({
  //           item: result.getValue('item'),
  //           item_text: result.getText('item'),
  //           inventorynumber: result.getValue('inventorynumber'),
  //           inventorynumber_text: result.getText('inventorynumber'),
  //           binnumber: result.getValue('binnumber'),
  //           status: result.getValue('status'),
  //           quantity: result.getValue('quantity'),
  //           itemcount: result.getValue('itemcount'),
  //           expirationdate: result.getValue('expirationdate'),
  //           location: result.getValue('location'),
  //           price: result.getValue('custitemnumber_pm_inv_number_price')
  //         })
  //       });
  //     });

  //     return results;
  //   } catch (error) {
  //     log.debug('apikey error', error)
  //     return []
  //   }
  // }

  function searchInventorySerial(item, serial) {
    try {
      log.debug('item', item)

      let filters = [
        ["item", "anyof", item]
      ]

      // Filter serial
      let serialFilter = []
      if (serial.length) {
        serial.forEach((ser) => {
          if (serialFilter.length) serialFilter.push("OR", ["inventorynumber", "is", ser])
          else serialFilter.push(["inventorynumber", "is", ser])
        })
        filters.push('AND', serialFilter)
      }


      log.debug('filters', filters)
      // log.debug('serial', serial)

      // let serialArr = []
      // if (serial.length) {
      //   serial.forEach((ser) => {
      //     if (serialArr.length) serialArr.push("OR", ["inventorynumber", "is", ser])
      //     else serialArr.push(["inventorynumber", "is", ser])
      //   })
      //   filters.push('AND', serialArr)
      // }

      log.debug('filters', filters)

      var inventorynumberSearchObj = search.create({
        type: "inventorynumber",
        filters: filters,
        columns:
          [
            "internalid",
            "item",
            "inventorynumber",
            "custitemnumber_pm_inv_number_weight",
            "custitemnumber_pm_inv_number_size",
            "custitemnumber_pm_inv_number_ct",
            "custitemnumber_pm_inv_number_shape",
            "custitemnumber_pm_inv_number_color",
            "custitemnumber_pm_inv_number_cogs",
            "custitemnumber_pm_inv_number_clarity",
            "custitemnumber_pm_item_number_vendor_code",
            "custitemnumber_pm_inv_number_price"
            // "custitemnumber_pm_inv_number_cps",
            // "custitemnumber_pm_inv_number_rap",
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
            weight: result.getValue('custitemnumber_pm_inv_number_weight'),
            size: result.getValue('custitemnumber_pm_inv_number_size'),
            sizect: result.getValue('custitemnumber_pm_inv_number_ct'),
            shape: result.getValue('custitemnumber_pm_inv_number_shape'),
            color: result.getValue('custitemnumber_pm_inv_number_color'),
            cogs: result.getValue('custitemnumber_pm_inv_number_cogs'),
            clarity: result.getValue('custitemnumber_pm_inv_number_clarity'),
            vendorcode: result.getValue('custitemnumber_pm_item_number_vendor_code'),
            price: result.getValue('custitemnumber_pm_inv_number_price'),
            // cps: result.getValue('custitemnumber_pm_inv_number_cps'),
            // rap: result.getValue('custitemnumber_pm_inv_number_rap')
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
    // beforeSubmit: beforeSubmit,
    afterSubmit: afterSubmit
  }
});
