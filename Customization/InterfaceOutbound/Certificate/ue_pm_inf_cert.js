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
      // let val = {
      //   id: rec.id,
      //   is_active: rec.getValue('isinactive'),
      //   product_code: rec.getValue('custrecord_pm_item_cer_parent'),
      //   certificate_serial: rec.getValue('custrecord_pm_cer_serial'),
      //   certificate_type: rec.getValue('custrecord_pm_cer_type'),
      //   certificate_no: rec.getValue('custrecord_pm_cer_cernumber'),
      //   is_paper: rec.getValue('custrecord_pm_cer_paper') ? 'Yes' : 'No',
      //   is_digital: rec.getValue('custrecord_pm_cer_digital') ? 'Yes' : 'No',
      //   update_by: rec.getText('custrecord_pm_cer_updater'),
      //   certificate_date: rec.getValue('custrecord_pm_cer_date_update'),
      //   certificate_remark: rec.getValue('custrecord_pm_cer_remark'),
      //   update_at: rec.getValue('custrecord_pm_cer_last_inf'),
      // }
      // log.debug('val', val)

      let serial = rec.getValue('custrecord_pm_cer_serial')

      if (serial) {
        triggerSerial(rec, context);
      }

    } catch (error) {
      log.error('error', error)
    }
  }

  function triggerSerial(cur, context) {
    try {
      let currecntRec = record.load({
        type: cur.type,
        id: cur.id,
        isDynamic: true,
      });

      let item = currecntRec.getValue('custrecord_pm_item_cer_parent')
      let serial = currecntRec.getText('custrecord_pm_cer_serial')
      log.debug('item', item)
      log.debug('serial', serial)

      let searchInventorySerialResult = searchInventorySerial(item, [serial])
      let searchinventoryDetailResult = seachInventoryDetail(searchInventorySerialResult.map(e => e.internalId))

      searchInventorySerialResult = searchInventorySerialResult.map((item) => {
        let inventoryDetailFilter = searchinventoryDetailResult.filter((serial) => serial.item == item.item && serial.inventorynumber_text == item.inventorynumber)
        // log.debug('inventoryDetailFilter', inventoryDetailFilter)

        let location = ''
        if (inventoryDetailFilter.length) {
          location = inventoryDetailFilter[0]?.location
        }
        return {
          ...item,
          location: location,
        }

      })

      log.debug('searchInventorySerialResult', searchInventorySerialResult)
      if (!searchInventorySerialResult.length) return
      let searchCertificateResult = searchCertificate(item, [serial])
      log.debug('searchCertificateResult', searchCertificateResult)


      let plant_id = ''
      let stockid = ''

      try {
        plant_id = searchInventorySerialResult[0].location
        let searchLocationResult = searchLocation(plant_id)
        plant_id = searchLocationResult.length ? searchLocationResult[0].traninternalprefix : plant_id

        let locrec = record.load({
          type: 'location',
          id: searchInventorySerialResult[0].location,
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

      } catch (error) {
        log.error('get location error', error)
      }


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

              let cerfilter = searchCertificateResult.filter((cer) => cer.item == serial.item && cer.defferedserial == serial.inventorynumber)
              log.debug('cerfilter', cerfilter)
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
              log.debug('response.body 1', response.body)
              let res = JSON.parse(response.body)
              let serial_custom_object_res = res.detail.serial_custom_object
              log.debug('serial_custom_object_res', serial_custom_object_res)

              let cerfilter = searchCertificateResult.filter((cer) => cer.item == serial.item && cer.defferedserial == serial.inventorynumber)
              log.debug('cerfilter', cerfilter)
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

          currecntRec.setValue('custrecord_pm_cer_last_inf', new Date())
          currecntRec.save()
        }

      })

    } catch (error) {
      log.error('triggerSerial error', error)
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
      log.debug('seachInventoryDetail error', error)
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

  return {
    // beforeLoad: beforeLoad,
    // beforeSubmit: beforeSubmit,
    afterSubmit: afterSubmit
  }
});
