/**
 *@NApiVersion 2.1
 *@NScriptType UserEventScript
 */
define(['N/record', 'N/file', 'N/runtime', 'N/search', 'N/https'], function (record, file, runtime, search, https) {

  function beforeLoad(context) {

  }

  function beforeSubmit(context) {

  }

  function afterSubmit(context) {
    const rec = context.newRecord;
    try {
      // 
      let rec = record.load({ type: context.newRecord.type, id: context.newRecord.id, isDynamic: true })
      let allSerial = getAllItemAndSerialCur(rec, lineType(rec))
      let searchInventorySerialResult = searchInventorySerial(allSerial.map((serial) => serial.item), allSerial.map((serial) => serial.serial))
      let searchinventoryDetailResult = seachInventoryDetail(searchInventorySerialResult.map((serial) => serial.internalId))

      // log.debug('allSerial', allSerial)
      // log.debug('searchInventorySerialResult', searchInventorySerialResult)
      // log.debug('searchinventoryDetailResult', searchinventoryDetailResult)

      // searchInventorySerialResult = searchInventorySerialResult.map((item) => {
      //   let inventoryDetailFilter = searchinventoryDetailResult.filter((serial) => serial.item == item.item && serial.inventorynumber_text == item.inventorynumber)
      //   // log.debug('inventoryDetailFilter', inventoryDetailFilter)

      //   let location = ''
      //   if (inventoryDetailFilter.length) {
      //     location = inventoryDetailFilter[0]?.location
      //   }
      //   return {
      //     ...item,
      //     location: location,
      //   }

      // })

      log.debug('searchInventorySerialResult', searchInventorySerialResult)
      if (!searchInventorySerialResult.length) return
      let searchCertificateResult = searchCertificate(allSerial.map((serial) => serial.item), allSerial.map((serial) => serial.serial))
      log.debug('searchCertificateResult', searchCertificateResult)


      let plant_id = ''
      let stockid = ''

      searchInventorySerialResult.forEach((serial) => {
        log.debug('serial', serial)
        let serial_custom_field = [
          {
            "name": "memo",
            "value": serial.memo
          },
          {
            "name": "size",
            "value": serial.size
          },
          {
            "name": "size_ct",
            "value": serial.sizect
          },
          {
            "name": "shape",
            "value": serial.shape
          },
          {
            "name": "color",
            "value": serial.color
          },
          {
            "name": "cogs",
            "value": serial.cogs
          },
          {
            "name": "clarity",
            "value": serial.clarity
          }
        ]

        let serial_custom_object = []
        let certificateFilter = searchCertificateResult.filter((cer) => cer.item == serial.item && cer.defferedserial == serial.inventorynumber)
        log.debug('certificateFilter', certificateFilter)
        if (certificateFilter.length) {
          certificateFilter.forEach((cer) => {
            let certype = ''
            if (cer.paper) certype += 'paper'
            if (cer.digital) certype += (certype.length ? ', ' : '') + 'digital'


            serial_custom_object.push({
              "custom_object_name": "certificate",
              "answer_id": cer.posid ? cer.posid : 0, // custom record id
              "answers": [
                {
                  "name": "cert_provider",
                  "value": cer.certype
                },
                {
                  "name": "cert_number",
                  "value": cer.cerno
                },
                {
                  "name": "cert_type",
                  "value": certype
                },
                {
                  "name": "remark",
                  "value": cer.remark
                }
              ]
            })
          })
        }


        if (context.type == context.UserEventType.CREATE) {
          let date = new Date()
          let dd = date.getDate()
          let mm = date.getMonth() + 1
          let yyyy = date.getFullYear()

          serial_custom_field.push({
            "name": "create_date",
            "value": `${yyyy}-${mm}-${dd}` //yyyy-mm-dd
          })
        }
        // rec.getValue('adjlocation')

        let date = ''

        try {
          if (serial.startdate) {
            let advance_date = serial.startdate.split('/')
            let advdd = advance_date[0]
            let advmm = advance_date[1]
            let advyyyy = advance_date[2]

            date = `${advyyyy}-${advmm}-${advdd}` //yyyy-mm-dd
          }
        } catch (error) {
          log.error('advance_date error', error)
        }


        log.debug('serial.location', serial.location)

        try {
          if (stockid !== serial.location) {
            // plant_id = rec.getValue('adjlocation') || rec.getValue('location')
            plant_id = serial.location
            let searchLocationResult = searchLocation(plant_id)
            plant_id = searchLocationResult.length ? searchLocationResult[0].traninternalprefix : plant_id

            let locrec = record.load({
              type: 'location',
              id: serial.location,
              isDynamic: true
            })



            let parent = locrec.getValue('custrecord_pm_location_parent')
            if (parent) {
              let parentrec = record.load({
                type: 'location',
                id: parent,
                isDynamic: true
              })
              plant_id = parentrec.getValue('traninternalprefix')
              stockid = locrec.id

            } else {
              plant_id = locrec.getValue('traninternalprefix')
              stockid = locrec.id
            }
          }
        } catch (error) {
          log.error('get location error', error)
        }

        let body = {
          "barcode": serial.item_text,
          // "barcode": '105E1648-01',

          "serial": serial.inventorynumber,
          // "serial": 'ct333',
          "serial_detail": "",
          "price": serial.price || 0,
          "advance_price": serial.advance_price || 0,
          "advance_price_start_date": date,
          "weight": serial.weight || 0,
          "plant_id": plant_id,
          // "stock_external_id": "", // ไม่ใส่ไปคลัง default
          "stock_external_id": stockid.toString(), // ไม่ใส่ไปคลัง default
          "cost": serial.cogs || 0,
          "serial_custom_field": serial_custom_field,

          // Add Certificate
          // "serial_custom_object": [
          //   {
          //     "custom_object_name": "certificate",
          //     "answers": [
          //       {
          //         "name": "cert_provider",
          //         "value": "GIA"
          //       },
          //       {
          //         "name": "cert_number",
          //         "value": "01234"
          //       },
          //       {
          //         "name": "cert_type",
          //         "value": "paper, digital"
          //       },
          //       {
          //         "name": "remark",
          //         "value": "remark free text"
          //       }
          //     ]
          //   },
          //   {
          //     "custom_object_name": "certificate",
          //     "answers": [
          //       {
          //         "name": "cert_provider",
          //         "value": "GIA"
          //       },
          //       {
          //         "name": "cert_number",
          //         "value": "99999"
          //       },
          //       {
          //         "name": "cert_type",
          //         "value": "paper, digital"
          //       },
          //       {
          //         "name": "remark",
          //         "value": "remark free text"
          //       }
          //     ]
          //   }
          // ]
          serial_custom_object: serial_custom_object
        }

        log.debug('body 1', body)

        let searchApiKeyResult = searchApiKey()
        if (searchApiKeyResult.length) {
          const headers = {
            "API-KEY": searchApiKeyResult[0].api_key,
            "Content-Type": "application/json",
          }
          let endpoint = searchApiKeyResult[0].url + '/product/serial'

          // if (context.type == context.UserEventType.CREATE) {
          // Create Item
          const response = https.post({
            url: endpoint,
            body: JSON.stringify(body),
            headers: headers
          })
          createLog('Inventory Number', 'POST', body, response.body)
          log.debug('response', response)

          let bodys = JSON.parse(response.body)
          log.debug('bodys', bodys)

          if (bodys.result == 0) {
            // }
            // else if (context.type == context.UserEventType.EDIT) {
            //   // Update Item
            const response = https.put({
              url: endpoint,
              body: JSON.stringify(body),
              headers: headers
            })

            log.debug('response', response)
            createLog('Inventory Number', 'PUT', body, JSON.parse(response.body))
            try {
              log.debug('response.body', response.body)
              let res = JSON.parse(response.body)
              let serial_custom_object_res = res.detail.serial_custom_object
              log.debug('serial_custom_object_res', serial_custom_object_res)

              let cerfilter = searchCertificateResult.filter((cer) => cer.item == serial.item && (cer.serial == serial.inventorynumber || cer.defferedserial == serial.inventorynumber))

              if (serial_custom_object_res.length) {
                let count = 0
                for (let i = 0; i < cerfilter.length; i++) {
                  if (!cerfilter[i].posid) {
                    try {
                      record.submitFields({
                        type: 'customrecord_pm_item_cer',
                        id: cerfilter[i].internalId,
                        values: {
                          custrecord_pm_cer_pos_id: serial_custom_object_res[i].answer_id,
                          custrecord_pm_cer_last_inf: new Date()
                        },
                        options: {
                          enableSourcing: false,
                          ignoreMandatoryFields: true
                        }
                      })
                      count++
                    } catch (error) {
                      log.error('record.submitFields error', error)
                    }
                  }
                }
              }
            } catch (error) {
              log.error('serial_custom_object_res error', error)
            }

            // }
          } else {
            try {
              log.debug('response.body', response.body)
              let res = JSON.parse(response.body)
              let serial_custom_object_res = res.detail.serial_custom_object
              log.debug('serial_custom_object_res', serial_custom_object_res)

              let cerfilter = searchCertificateResult.filter((cer) => cer.item == serial.item && (cer.serial == serial.inventorynumber || cer.defferedserial == serial.inventorynumber))

              if (serial_custom_object_res.length) {
                let count = 0
                for (let i = 0; i < cerfilter.length; i++) {
                  if (!cerfilter[i].posid) {
                    try {
                      record.submitFields({
                        type: 'customrecord_pm_item_cer',
                        id: cerfilter[i].internalId,
                        values: {
                          custrecord_pm_cer_pos_id: serial_custom_object_res[i].answer_id,
                          custrecord_pm_cer_last_inf: new Date()
                        },
                        options: {
                          enableSourcing: false,
                          ignoreMandatoryFields: true
                        }
                      })
                      count++
                    } catch (error) {
                      log.error('record.submitFields error', error)
                    }
                  }
                }
              }
            } catch (error) {
              log.error('serial_custom_object_res error', error)
            }
          }
        }

      })





      return
      let serial_custom_field = [
        {
          "name": "memo",
          "value": rec.getValue('memo')
        },
        {
          "name": "size",
          "value": rec.getValue('custitemnumber_pm_inv_number_size')
        },
        {
          "name": "size_ct",
          "value": rec.getValue('custitemnumber_pm_inv_number_ct')
        },
        {
          "name": "shape",
          "value": rec.getValue('custitemnumber_pm_inv_number_shape')
        },
        {
          "name": "color",
          "value": rec.getValue('custitemnumber_pm_inv_number_color')
        },
        {
          "name": "cogs",
          "value": rec.getValue('custitemnumber_pm_inv_number_cogs')
        },
        {
          "name": "clarity",
          "value": rec.getValue('custitemnumber_pm_inv_number_clarity')
        }
      ]
      return



      if (context.type == context.UserEventType.CREATE) {
        let date = new Date()
        let dd = date.getDate()
        let mm = date.getMonth() + 1
        let yyyy = date.getFullYear()

        serial_custom_field.push({
          "name": "create_date",
          "value": `${yyyy}-${mm}-${dd}` //yyyy-mm-dd
        })
      }

      let item = rec.getValue('item')
      let serial = rec.getValue('inventorynumber')
      let seachInventoryDetailResult = seachInventoryDetail(item, serial)

      let itemname = ''
      let location = ''
      if (seachInventoryDetailResult.length) {
        itemname = seachInventoryDetailResult[0].item_text
        location = seachInventoryDetailResult[0].location
      }


      let body = {
        "barcode": itemname,
        "serial": rec.getValue('inventorynumber'),
        "serial_detail": "",
        "price": rec.getValue('custitemnumber_pm_inv_number_price'),
        "weight": rec.getValue('custitemnumber_pm_inv_number_weight'),
        // "plant_id": "PLANTID",
        "stock_external_id": "", // ไม่ใส่ไปคลัง default
        // "stock_external_id": location,
        "serial_custom_field": serial_custom_field,

        // Add Certificate
        // "serial_custom_object": [
        //   {
        //     "custom_object_name": "certificate",
        //     "answers": [
        //       {
        //         "name": "cert_provider",
        //         "value": "GIA"
        //       },
        //       {
        //         "name": "cert_number",
        //         "value": "01234"
        //       },
        //       {
        //         "name": "cert_type",
        //         "value": "paper, digital"
        //       },
        //       {
        //         "name": "remark",
        //         "value": "remark free text"
        //       }
        //     ]
        //   },
        //   {
        //     "custom_object_name": "certificate",
        //     "answers": [
        //       {
        //         "name": "cert_provider",
        //         "value": "GIA"
        //       },
        //       {
        //         "name": "cert_number",
        //         "value": "99999"
        //       },
        //       {
        //         "name": "cert_type",
        //         "value": "paper, digital"
        //       },
        //       {
        //         "name": "remark",
        //         "value": "remark free text"
        //       }
        //     ]
        //   }
        // ]
      }





      log.debug('body', body)


    } catch (error) {
      log.error('afterSubmit error', error)
    }
  }

  function getAllItemAndSerialCur(rec, lineType) {
    try {
      let line = rec.getLineCount({ sublistId: lineType })

      let itemArr = []
      for (let i = 0; i < line; i++) {
        let item = rec.getSublistValue({ sublistId: lineType, fieldId: 'item', line: i })
        itemArr.push(item)
      }

      let searchItemResult = searchItem(itemArr)
      log.debug('searchItemResult', searchItemResult)


      let allItem = []
      for (let i = 0; i < line; i++) {
        rec.selectLine({ sublistId: lineType, line: i })

        let item = rec.getCurrentSublistValue({ sublistId: lineType, fieldId: 'item', line: i })
        let subrec = rec.getCurrentSublistSubrecord({ sublistId: lineType, fieldId: 'inventorydetail', line: i })
        let sublineCount = subrec.getLineCount({ sublistId: 'inventoryassignment' })
        let weight = rec.getCurrentSublistValue({ sublistId: lineType, fieldId: 'custcol_xpm_item_weight', line: i })

        // cal inventory detail price
        // pergram = (avaragecost / itemweight) * weight
        // perunit = avaragecost


        let amount = ''
        // if (rec.type == 'itemreceipt') {
        //   amount = rec.getSublistValue({ sublistId: lineType, fieldId: 'custcol_xpm_po_item_rate', line: i })
        // }

        let itemFilter = searchItemResult.find((itemf) => itemf.internalId == item)
        if (itemFilter) {
          if (itemFilter.pricetype == '1') {
            if (itemFilter.sell_price_avg) {
              amount = itemFilter.sell_price_avg
            }
          } else if (itemFilter.pricetype == '2') {
            if (itemFilter.sell_price_avg && itemFilter.weight && weight) {
              amount = (itemFilter.sell_price_avg / itemFilter.weight) * weight
            }
          }

        }

        let size = rec.getCurrentSublistValue({ sublistId: lineType, fieldId: 'custcol_xpm_item_size', line: i })
        let sizect = rec.getCurrentSublistValue({ sublistId: lineType, fieldId: 'custcol_xpm_item_size_ct', line: i })
        let shape = rec.getCurrentSublistValue({ sublistId: lineType, fieldId: 'custcol_xpm_gems_shape', line: i })
        let color = rec.getCurrentSublistValue({ sublistId: lineType, fieldId: 'custcol_xpm_item_color', line: i })
        let cogs = rec.getSublistValue({ sublistId: lineType, fieldId: 'unitcost', line: i }) || rec.getCurrentSublistValue({ sublistId: lineType, fieldId: 'custcol_xpm_po_item_rate', line: i })
        let clarity = rec.getCurrentSublistValue({ sublistId: lineType, fieldId: 'custcol_xpm_item_clarity', line: i })
        let vendorcode = rec.getCurrentSublistText({ sublistId: lineType, fieldId: 'custcol_xpm_po_item_vendor_code', line: i })
        // let cps = rec.getCurrentSublistValue({ sublistId: lineType, fieldId: 'custcol_xpm_item_c_p_s', line: i })
        // let rapdis = rec.getCurrentSublistValue({ sublistId: lineType, fieldId: 'custcol_xpm_item_rap_dis', line: i })

        if (sublineCount) {
          for (let sline = 0; sline < sublineCount; sline++) {
            subrec.selectLine({ sublistId: 'inventoryassignment', line: sline })
            let id = subrec.getCurrentSublistValue({ sublistId: 'inventoryassignment', fieldId: 'internalid', line: sline })
            // let serial = subrec.getCurrentSublistValue({ sublistId: 'inventoryassignment', fieldId: 'issueinventorynumber', line: sline })
            let serial_text = ''
            let serialid = subrec.getCurrentSublistValue({ sublistId: 'inventoryassignment', fieldId: 'receiptinventorynumber', line: sline })
            if (rec.type == 'inventoryadjustment' || rec.type == 'itemreceipt') {
              serial_text = subrec.getCurrentSublistText({ sublistId: 'inventoryassignment', fieldId: 'receiptinventorynumber', line: sline })
              // serialid = subrec.getCurrentSublistValue({ sublistId: 'inventoryassignment', fieldId: 'receiptinventorynumber', line: sline })
            } else {
              serial_text = subrec.getCurrentSublistText({ sublistId: 'inventoryassignment', fieldId: 'issueinventorynumber', line: sline })
            }
            let location = subrec.getCurrentSublistValue({ sublistId: 'inventoryassignment', fieldId: 'location', line: sline })
            let line_id = subrec.getCurrentSublistValue({ sublistId: 'inventoryassignment', fieldId: 'lineid', line: sline })
            let quantity = subrec.getCurrentSublistValue({ sublistId: 'inventoryassignment', fieldId: 'quantity', line: sline })

            if (quantity < 0) {
              serialid = subrec.getCurrentSublistValue({
                sublistId: "inventoryassignment",
                fieldId: "issueinventorynumber",
                line: sline,
              });

              serial_text = subrec.getCurrentSublistText({
                sublistId: "inventoryassignment",
                fieldId: "issueinventorynumber",
                line: sline,
              });
            }

            let status = subrec.getCurrentSublistValue({ sublistId: 'inventoryassignment', fieldId: 'status', line: sline })
            allItem.push({
              item: item,
              id: id,
              product_code: item,
              serialid: serialid,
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
              vendorcode: vendorcode,
              // cps: cps,
              // rapdis: rapdis,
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

  function searchItem(id) {
    try {
      var itemSearchObj = search.create({
        type: "item",
        filters:
          [
            ["internalid", "anyof", id]
          ],
        columns:
          [
            "internalid",
            "custitem_pm_pricetype",
            "weight",
            "custitem_pm_sell_price_avg"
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
            internalId: result.getValue('internalid'),
            pricetype: result.getValue('custitem_pm_pricetype'),
            weight: result.getValue('weight'),
            sell_price_avg: result.getValue('custitem_pm_sell_price_avg')
          })
        });
      });

      return results;

    } catch (error) {
      log.debug('searchItem error', error)
      return []
    }
  }

  function searchInventorySerial(item, serial) {
    try {
      let filters = [
        ["item", "anyof", item]
        // ,
        // "AND",
        // ["isonhand", "is", "T"]
      ]

      log.debug('serial', serial)

      let serialArr = []
      if (serial.length) {
        serial.forEach((ser) => {
          if (serialArr.length) serialArr.push("OR", ["inventorynumber", "is", ser])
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
            'memo',
            "location",
            "custitemnumber_pm_inv_number_weight",
            "custitemnumber_pm_inv_number_size",
            "custitemnumber_pm_inv_number_ct",
            "custitemnumber_pm_inv_number_shape",
            "custitemnumber_pm_inv_number_color",
            "custitemnumber_pm_inv_number_cogs",
            "custitemnumber_pm_inv_number_clarity",
            "custitemnumber_pm_item_number_vendor_code",
            "custitemnumber_pm_inv_number_price",
            "custitemnumber_pm_inv_number_adv_price",
            "custitemnumber_pm_inv_number_startdate"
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
            item_text: result.getText('item'),
            inventorynumber: result.getValue('inventorynumber'),
            memo: result.getValue('memo'),
            location: result.getValue('location'),
            weight: result.getValue('custitemnumber_pm_inv_number_weight'),
            size: result.getValue('custitemnumber_pm_inv_number_size'),
            sizect: result.getValue('custitemnumber_pm_inv_number_ct'),
            shape: result.getValue('custitemnumber_pm_inv_number_shape'),
            color: result.getValue('custitemnumber_pm_inv_number_color'),
            cogs: result.getValue('custitemnumber_pm_inv_number_cogs'),
            clarity: result.getValue('custitemnumber_pm_inv_number_clarity'),
            vendorcode: result.getValue('custitemnumber_pm_item_number_vendor_code'),
            price: result.getValue('custitemnumber_pm_inv_number_price'),
            advance_price: result.getValue('custitemnumber_pm_inv_number_adv_price'),
            startdate: result.getValue('custitemnumber_pm_inv_number_startdate'),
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


  function searchLocation(id) {
    try {
      var locationSearchObj = search.create({
        type: "location",
        filters:
          [
            ["internalid", "anyof", id]
          ],
        columns:
          [
            "internalid",
            "traninternalprefix"
          ]
      });

      var results = []
      const pagedData = locationSearchObj.runPaged({
        pageSize: 1000
      });

      pagedData.pageRanges.forEach(function (pageRange) {
        const page = pagedData.fetch({ index: pageRange.index });
        page.data.forEach(function (result) {
          results.push({
            internalId: result.getValue('internalid'),
            traninternalprefix: result.getValue('traninternalprefix')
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

  function seachInventoryDetail(id) {
    try {
      let filters = [
        ["inventorynumber", "anyof", id]
      ]
      log.debug('filters', filters)


      var inventorydetailSearchObj = search.create({
        type: "inventorydetail",
        filters: filters,
        columns:
          [
            "item",
            "inventorynumber",
            "binnumber",
            "status",
            "quantity",
            "itemcount",
            "expirationdate",
            "location"
          ]
      });

      var results = []
      const pagedData = inventorydetailSearchObj.runPaged({
        pageSize: 1000
      });


      pagedData.pageRanges.forEach(function (pageRange) {
        const page = pagedData.fetch({ index: pageRange.index });
        page.data.forEach(function (result) {
          results.push({
            item: result.getValue('item'),
            item_text: result.getText('item'),
            inventorynumber: result.getValue('inventorynumber'),
            inventorynumber_text: result.getText('inventorynumber'),
            binnumber: result.getValue('binnumber'),
            status: result.getValue('status'),
            quantity: result.getValue('quantity'),
            itemcount: result.getValue('itemcount'),
            expirationdate: result.getValue('expirationdate'),
            location: result.getValue('location')
          })
        });
      });

      return results;
    } catch (error) {
      log.debug('apikey error', error)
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

  function createLog(type, method, body, response) {
    try {
      let rec = record.create({
        type: 'customrecord_pm_api_log',
        isDynamic: true
      })

      rec.setText('custrecord_pm_api_log_rec_type', type)
      rec.setText('custrecord_pm_api_log_method', method)
      rec.setValue('custrecord_pm_api_transfer_type', 2)
      rec.setValue('custrecord_pm_api_log_body', JSON.stringify(body))
      rec.setValue('custrecord_pm_api_log_response', JSON.stringify(response))

      rec.save()
    } catch (error) {
      log.error('createLog error', error)
    }
  }


  function searchCertificate(item, serial) {
    try {
      let filters = [
        ["custrecord_pm_item_cer_parent", "anyof", item]
      ]

      if (serial.length) {
        let serialFilter = []
        serial.forEach((ser) => {
          if (serialFilter.length) serialFilter.push("OR", [["custrecord_pm_cer_def_serial", "is", ser], "OR", ["formulatext: {custrecord_pm_cer_serial}", "is", ser]])
          else serialFilter.push([["custrecord_pm_cer_def_serial", "is", ser], "OR", ["formulatext: {custrecord_pm_cer_serial}", "is", ser]])
        })
        if (serialFilter.length) {
          filters.push('AND', serialFilter)
        }
      }

      log.debug('filterstttt', filters)

      var customrecord_pm_item_cerSearchObj = search.create({
        type: "customrecord_pm_item_cer",
        filters: filters,
        columns:
          [
            "internalid",
            "custrecord_pm_item_cer_parent",
            "custrecord_pm_cer_serial",
            "custrecord_pm_cer_def_serial",
            "custrecord_pm_cer_type",
            "custrecord_pm_cer_cernumber",
            "custrecord_pm_cer_remark",
            "custrecord_pm_cer_paper",
            "custrecord_pm_cer_digital",
            "custrecord_pm_cer_pos_id"
          ]
      })

      var results = []
      var val = []
      var i = 0
      // var resultSet = transactionSearchObj.run();
      const pagedData = customrecord_pm_item_cerSearchObj.runPaged({
        pageSize: 1000
      });

      pagedData.pageRanges.forEach(function (pageRange) {
        const page = pagedData.fetch({ index: pageRange.index });
        page.data.forEach(function (result) {
          results.push({
            internalId: result.getValue('internalid'),
            item: result.getValue('custrecord_pm_item_cer_parent'),
            defferedserial: result.getValue('custrecord_pm_cer_def_serial') || result.getText('custrecord_pm_cer_serial'),
            certype: result.getText('custrecord_pm_cer_type'),
            cerno: result.getValue('custrecord_pm_cer_cernumber'),
            remark: result.getValue('custrecord_pm_cer_remark'),
            paper: result.getValue('custrecord_pm_cer_paper'),
            digital: result.getValue('custrecord_pm_cer_digital'),
            posid: result.getValue('custrecord_pm_cer_pos_id')
          })
        });
      });

      return results;

    } catch (error) {
      log.debug('searchCertificate error', error)
      return []
    }
  }

  return {
    // beforeLoad: beforeLoad,
    // beforeSubmit: beforeSubmit,
    afterSubmit: afterSubmit
  }
});
