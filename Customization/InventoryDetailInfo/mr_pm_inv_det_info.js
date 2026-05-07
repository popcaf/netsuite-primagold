/**
 *@NApiVersion 2.1
 *@NScriptType MapReduceScript
 */
define(["N/record", "N/file", "N/runtime", "N/search", "N/https"], function (
  record,
  file,
  runtime,
  search,
  https
) {
  function getInputData() {
    try {
      let params = runtime
        .getCurrentScript()
        .getParameter({ name: "custscript_mr_pm_inv_det_params" });

      params = JSON.parse(params);
      log.debug("params", params);

      let currec = record.load({
        type: params.type,
        id: params.id,
        isDynamic: true,
      });

      let allSerial = getAllItemAndSerialCur(currec, lineType(currec));
      log.debug("allSerial", allSerial);
      return allSerial;
    } catch (error) {
      log.error("error", error);
      return [];
    }
  }

  function map(context) {
    try {
      let allSerial = [JSON.parse(context.value)];
      log.debug("allSerial", allSerial);
      let isfromapi = allSerial[0].api
      let tranid = allSerial[0].tranid || ''
      let memo = allSerial[0].memo || ''
      let documentnumber = allSerial[0].documentnumber || ''
      let searchInventorySerialResult = searchInventorySerial(
        allSerial.map((serial) => serial.item),
        allSerial.map((serial) => serial.serial)
      );

      let price_update_perunit = []
      let price_update_pergram = []

      try {
        let items_perunit = allSerial.filter((serial) => serial.pricetype == '1')
        let items_pergram = allSerial.filter((serial) => serial.pricetype == '2')

        if (items_perunit.length) {
          price_update_perunit = searchPricePerUnit(items_perunit.map((serial) => serial.item))
        }

        if (items_pergram.length) {
          price_update_pergram = searchPricePerGram(items_pergram.map((serial) => serial.submodel), items_pergram.map((serial) => serial.category))
        }

      } catch (error) {
        log.error("pricetype error", error);
      }

      allSerial.forEach((serial) => {
        try {
          let findSerial = searchInventorySerialResult.find(
            (ser) =>
              ser.item == serial.item && ser.inventorynumber == serial.serial
          );

          log.debug("findSerial", findSerial);

          let serialrec = record.load({
            type: "inventorynumber",
            id: findSerial.internalId,
            // isDynamic: true
          });

          if (serial.weight)
            serialrec.setValue(
              "custitemnumber_pm_inv_number_weight",
              serial.weight
            );
          if (serial.size)
            serialrec.setValue(
              "custitemnumber_pm_inv_number_size",
              serial.size
            );
          if (serial.sizect)
            serialrec.setValue(
              "custitemnumber_pm_inv_number_ct",
              serial.sizect
            );
          if (serial.shape)
            serialrec.setValue(
              "custitemnumber_pm_inv_number_shape",
              serial.shape
            );
          if (serial.color)
            serialrec.setValue(
              "custitemnumber_pm_inv_number_color",
              serial.color
            );
          if (serial.cogs)
            serialrec.setValue(
              "custitemnumber_pm_inv_number_cogs",
              serial.cogs
            );
          if (serial.clarity)
            serialrec.setValue(
              "custitemnumber_pm_inv_number_clarity",
              serial.clarity
            );
          if (serial.vendorcode)
            serialrec.setValue(
              "custitemnumber_pm_item_number_vendor_code",
              serial.vendorcode
            );

          if (serial.cps)
            serialrec.setValue("custitemnumber_pm_inv_number_cps", serial.cps);

          if (serial.rapdis)
            serialrec.setValue(
              "custitemnumber_pm_inv_number_rap",
              serial.rapdis
            );

          if (serial.amount)
            serialrec.setValue(
              "custitemnumber_pm_inv_number_price",
              serial.amount
            );

          if (serial.kpi)
            serialrec.setValue("custitemnumber_pm_inv_number_price_kpi", serial.kpi);


          try {
            // Update Price Item Per Unit
            if (serial.pricetype == '1') {
              log.debug('price_update_perunit', price_update_perunit)
              let price_perunit = price_update_perunit.find((price) => price.parent == serial.item)
              log.debug("price_perunit", price_perunit)
              let advstart_date = serialrec.getValue('custitemnumber_pm_inv_number_startdate')

              if (!advstart_date && price_perunit) {
                serialrec.setText('custitemnumber_pm_inv_number_startdate', price_perunit.stardate)
                serialrec.setValue('custitemnumber_pm_inv_number_adv_price', price_perunit.normal)
                serialrec.setValue('custitemnumber_pm_inv_number_adv_price_kpi', price_perunit.kpi)
              }
            } else if (serial.pricetype == '2') {
              // Update Price Item Per Gram
              log.debug('price_update_pergram', price_update_pergram)
              let price_pergram = price_update_pergram.find((price) => price.submodel == serial.submodel && price.category == serial.category)
              log.debug("price_pergram", price_pergram)
              let advstart_date = serialrec.getValue('custitemnumber_pm_inv_number_startdate')
              if (!advstart_date && price_pergram && serial.weight) {
                serialrec.setText('custitemnumber_pm_inv_number_startdate', price_pergram.stardate)
                serialrec.setValue('custitemnumber_pm_inv_number_adv_price', price_pergram.normal * serial.weight)
                serialrec.setValue('custitemnumber_pm_inv_number_adv_price_kpi', price_pergram.kpi * serial.weight)
              }
            }

          } catch (error) {
            log.error("update price error", error);
          }

          let id = serialrec.save({
            ignoreMandatoryFields: true,
            enableSourcing: true,
          });

          log.debug("serial id", id);
        } catch (error) {
          log.error("Set Detail error", error);
        }
      });

      let searchCertificateResult = searchCertificate(
        allSerial.map((serial) => serial.item),
        allSerial.map((serial) => serial.serial)
      );

      try {
        if (allSerial[0].recordtype !== 'itemreceipt') {
          if (searchCertificateResult.length) {
            searchCertificateResult.forEach((cer) => {
              try {
                let inventoryFilter = searchInventorySerialResult.find(
                  (ser) =>
                    ser.item == cer.item &&
                    ser.inventorynumber == cer.defferedserial
                );
                if (inventoryFilter) {
                  record.submitFields({
                    type: "customrecord_pm_item_cer",
                    id: cer.internalId,
                    values: {
                      custrecord_pm_cer_serial: inventoryFilter.internalId,
                    },
                  });
                }
              } catch (error) {
                log.error("setCer error", error);
              }
            });
          }
        }
      } catch (error) {
        log.error("setCer error", error);
      }

      try {
        let searchMountingResult = searchMounting(
          allSerial.map((serial) => serial.item),
          allSerial.map((serial) => serial.serial)
        );

        log.debug("searchMountingResult", searchMountingResult);

        if (searchMountingResult.length) {
          searchMountingResult.forEach((mount) => {
            try {
              let inventoryFilter = searchInventorySerialResult.find(
                (ser) =>
                  ser.item == mount.item &&
                  ser.inventorynumber == mount.defferedserial
              );
              let certificateFilter = searchCertificateResult.filter(
                (ser) =>
                  ser.item == mount.item &&
                  ser.defferedserial == mount.defferedserial
              );

              if (inventoryFilter) {
                if (certificateFilter.length) {
                  record.submitFields({
                    type: "customrecord_pm_mounting_info",
                    id: mount.internalId,
                    values: {
                      custrecord_pm_mounting_info_serial:
                        inventoryFilter.internalId,
                      custrecord_pm_mounting_info_cer:
                        certificateFilter[0]?.cerno,
                    },
                  });
                } else {
                  record.submitFields({
                    type: "customrecord_pm_mounting_info",
                    id: mount.internalId,
                    values: {
                      custrecord_pm_mounting_info_serial:
                        inventoryFilter.internalId,
                    },
                  });
                }
              }
            } catch (error) {
              log.error("setMounting error", error);
            }
          });

          try {
            // Update Mounting Parent Status
            // let mountrec = record.load({
            //   type: "customrecord_pm_mounting_parent",
            //   id: searchMountingResult[0].mountingparentid,
            //   isDynamic: true,
            // });
            // mountrec.save()

            let parentAllId = [... new Set(searchMountingResult.map((mount) => mount.mountingid))];
            log.debug("parentAllId", parentAllId);
            parentAllId.forEach((parentId) => {
              let mountrec = record.load({
                type: "customrecord_pm_mounting_parent",
                id: parentId,
                isDynamic: true,
              });
              mountrec.save()
            })
          } catch (error) {
            log.error("setMounting Parent error", error);
          }
        }



      } catch (error) {
        log.error("setMounting error", error);
      }

      // Send API Inventory Number
      // Interface Inventory Number
      try {
        let searchInventorySerialForSendSerialResult = searchInventorySerialForSendSerial(
          allSerial.map((serial) => serial.item),
          allSerial.map((serial) => serial.serial)
        );

        let seachInventoryDetailForSendSerialResult = seachInventoryDetailForSendSerial(
          allSerial.map((serial) => serial.item),
          allSerial.map((serial) => serial.serial)
        );

        log.debug('searchInventorySerialForSendSerialResult', searchInventorySerialForSendSerialResult)
        if (!searchInventorySerialForSendSerialResult.length) return
        let searchCertificateforSendSerialResult = searchCertificateforSendSerial(allSerial.map((serial) => serial.item), allSerial.map((serial) => serial.serial))
        log.debug('searchCertificateforSendSerialResult', searchCertificateforSendSerialResult)


        let plant_id = ''
        let stockid = ''

        searchInventorySerialForSendSerialResult.forEach((serial) => {
          log.debug('serial;llllll', serial)
          // if (serial.quantityavailable == 0 && serial.isonhand == false && serial.quantityonorder == 0 && serial.quantityintransit == 0) {

          //   // /Delete Serial
          //   let searchApiKeyResult = searchApiKey()
          //   const headers = {
          //     "API-KEY": searchApiKeyResult[0].api_key,
          //     "Content-Type": "application/json",
          //   }
          //   let endpoint = searchApiKeyResult[0].url + '/product/serial/delete'
          //   log.debug('endpoint', endpoint)
          //   body = {
          //     "barcode": serial.item_text,
          //     "serial": serial.inventorynumber
          //   }

          //   const response = https.post({
          //     url: endpoint,
          //     headers: headers,
          //     body: JSON.stringify(body)
          //   });

          //   log.debug('response delete', response)
          //   createLog('Inventory Number', 'POST', body, response.body)

          // } else {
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
          let certificateFilter = searchCertificateforSendSerialResult.filter((cer) => cer.item == serial.item && cer.defferedserial == serial.inventorynumber)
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


          // if (context.type == context.UserEventType.CREATE) {
          //   let date = new Date()
          //   let dd = date.getDate()
          //   let mm = date.getMonth() + 1
          //   let yyyy = date.getFullYear()

          //   serial_custom_field.push({
          //     "name": "create_date",
          //     "value": `${yyyy}-${mm}-${dd}` //yyyy-mm-dd
          //   })
          // }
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
            serial_custom_object: serial_custom_object,
            is_create_manual: isfromapi ? false : true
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

            if (isfromapi) {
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

            } else {

              body.ref_doc = tranid
              body.memo = tranid
              // body.memo = memo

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
          }
          // }
        })



      } catch (error) {
        log.error("Interface Inventory Number error", error);
      }
      return

      let child_product = [
        ...new Set(
          allSerial.map((serial) => {
            return JSON.stringify({
              item: serial.item,
              size: serial.size,
              color: serial.color,
            });
          })
        ),
      ].map((serial) => JSON.parse(serial));

      //set amount in child product
      child_product = child_product.map((serial) => {
        let allItemFilter = allSerial.filter((ser) => {
          return (
            serial.item == ser.item &&
            serial.size == ser.size &&
            serial.color == ser.color
          );
        });
        let amount = 0;
        if (allItemFilter.length) {
          amount = allItemFilter[0].amount;
        }
        return {
          ...serial,
          amount: amount,
        };
      });

      let searchChildProductResult = searchChildProduct(
        child_product.map((serial) => serial.item),
        child_product.map((serial) => serial.color),
        child_product.map((serial) => serial.size)
      );
      log.debug("searchChildProductResult", searchChildProductResult);
      child_product.forEach((child) => {
        try {
          let childFilter = searchChildProductResult.find(
            (ser) =>
              ser.item == child.item &&
              ser.color == child.color &&
              ser.size == child.size
          );
          log.debug("childFilter", childFilter);
          if (childFilter) {
            record.submitFields({
              type: "customrecord_pm_child_product",
              id: childFilter.internalId,
              values: {
                custrecord_pm_child_product_price: child.amount,
              },
            });
          } else {
            let childrec = record.create({
              type: "customrecord_pm_child_product",
              isDynamic: true,
            });

            childrec.setValue("custrecord_pm_child_product_item", child.item);
            childrec.setValue("custrecord_pm_child_product_color", child.color);
            childrec.setValue("custrecord_pm_child_product_size", child.size);
            childrec.setValue(
              "custrecord_pm_child_product_price",
              child.amount
            );
            childrec.setValue(
              "custrecord_pm_child_product_barcode",
              child.item + child.size + child.color
            );
            childrec.save();
          }
        } catch (error) {
          log.error("setChildProduct error", error);
        }
      });
    } catch (error) {
      log.error("map error", error);
    }
  }

  function reduce(context) { }

  function summarize(summary) {
    let params = runtime
      .getCurrentScript()
      .getParameter({ name: "custscript_mr_pm_inv_det_params" });
    params = JSON.parse(params);

    let currec = record.load({
      type: params.type,
      id: params.id,
      isDynamic: true,
    });

    let allSerial = getAllItemAndSerialCur(currec, lineType(currec));
    log.debug("allSerial", allSerial);
    let searchInventorySerialResult = searchInventorySerial(
      allSerial.map((serial) => serial.item),
      allSerial.map((serial) => serial.serial)
    );
    log.debug("searchInventorySerialResult", searchInventorySerialResult);

    currec.save({
      ignoreMandatoryFields: true,
      enableSourcing: true,
    });

    let uniqueItem = [...new Set(allSerial.map((serial) => serial.item))];

    uniqueItem.forEach((item) => {
      let iterec = record.load({
        type: "inventoryitem",
        id: item,
        isDynamic: true,
      });
      iterec.save();
    });

    log.debug("success", "success");
  }

  function getAllItemAndSerial(rec, lineType) {
    try {
      let line = rec.getLineCount({ sublistId: lineType });

      let allItem = [];
      for (let i = 0; i < line; i++) {
        // rec.selectLine({ sublistId: lineType, line: i })

        let item = rec.getSublistValue({
          sublistId: lineType,
          fieldId: "item",
          line: i,
        });
        let amount = rec.getSublistValue({
          sublistId: lineType,
          fieldId: "unitcost",
          line: i,
        });
        if (rec.type == "itemreceipt") {
          amount = rec.getSublistValue({
            sublistId: lineType,
            fieldId: "rate",
            line: i,
          });

          let exchangeRate = rec.getValue({
            fieldId: "exchangerate",
          })

          amount = amount * exchangeRate;
        }

        let subrec = rec.getSublistSubrecord({
          sublistId: lineType,
          fieldId: "inventorydetail",
          line: i,
        });
        let sublineCount = subrec.getLineCount({
          sublistId: "inventoryassignment",
        });

        if (sublineCount) {
          for (let sline = 0; sline < sublineCount; sline++) {
            // subrec.selectLine({ sublistId: 'inventoryassignment', line: sline })
            let id = subrec.getSublistValue({
              sublistId: "inventoryassignment",
              fieldId: "internalid",
              line: sline,
            });
            // let serial = subrec.getSublistValue({ sublistId: 'inventoryassignment', fieldId: 'issueinventorynumber', line: sline })
            let serial_text = "";
            if (
              rec.type == "inventoryadjustment" ||
              rec.type == "itemreceipt"
            ) {
              serial_text = subrec.getSublistText({
                sublistId: "inventoryassignment",
                fieldId: "receiptinventorynumber",
                line: sline,
              });
            } else {
              serial_text = subrec.getSublistText({
                sublistId: "inventoryassignment",
                fieldId: "issueinventorynumber",
                line: sline,
              });
            }
            let location = subrec.getSublistValue({
              sublistId: "inventoryassignment",
              fieldId: "location",
              line: sline,
            });
            let line_id = subrec.getSublistValue({
              sublistId: "inventoryassignment",
              fieldId: "lineid",
              line: sline,
            });
            let quantity = subrec.getSublistValue({
              sublistId: "inventoryassignment",
              fieldId: "quantity",
              line: sline,
            });
            let status = subrec.getSublistValue({
              sublistId: "inventoryassignment",
              fieldId: "status",
              line: sline,
            });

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
              line: i,
            });
          }
        }
      }

      return allItem;
    } catch (error) {
      log.error("getAllItemAndSerial error", error);
      return [];
    }
  }

  function getAllItemAndSerialCur(rec, lineType) {
    try {
      let line = rec.getLineCount({ sublistId: lineType });

      let itemArr = [];
      for (let i = 0; i < line; i++) {
        let item = rec.getSublistValue({
          sublistId: lineType,
          fieldId: "item",
          line: i,
        });
        itemArr.push(item);
      }

      let searchItemResult = searchItem(itemArr);
      log.debug("searchItemResult", searchItemResult);

      let allItem = [];
      for (let i = 0; i < line; i++) {
        rec.selectLine({ sublistId: lineType, line: i });

        let item = rec.getCurrentSublistValue({
          sublistId: lineType,
          fieldId: "item",
          line: i,
        });
        log.debug("item...", item);
        let subrec = rec.getCurrentSublistSubrecord({
          sublistId: lineType,
          fieldId: "inventorydetail",
          line: i,
        });
        let sublineCount = subrec.getLineCount({
          sublistId: "inventoryassignment",
        });
        let weight = rec.getCurrentSublistValue({
          sublistId: lineType,
          fieldId: "custcol_xpm_item_weight",
          line: i,
        });

        // cal inventory detail price
        // pergram = (avaragecost / itemweight) * weight
        // perunit = avaragecost

        let exchangeRate = rec.getValue({
          fieldId: "exchangerate",
        })

        let amount = "";
        let kpi = ''

        // if (rec.type == 'itemreceipt') {
        //   amount = rec.getSublistValue({ sublistId: lineType, fieldId: 'custcol_xpm_po_item_rate', line: i })
        // }

        let submodel = ''
        let category = ''

        let pricetype = ''

        let api
        try {
          api = rec.getValue('custbody_pm_create_from_api')
        } catch (error) {
          log.error('get api error', error)
        }

        let itemFilter = searchItemResult.find(
          (itemf) => itemf.internalId == item
        );
        if (itemFilter) {
          pricetype = itemFilter.pricetype
          if (itemFilter.pricetype == "1") { // per unit
            if (itemFilter.sell_price_avg) {
              amount = itemFilter.sell_price_avg;
              kpi = itemFilter.kpi
            }
          } else if (itemFilter.pricetype == "2") { // per gram
            submodel = itemFilter.submodel
            category = itemFilter.category
            if (((itemFilter.sell_price_avg && itemFilter.weight) || itemFilter.price_per_gram_now) && weight) {
              // amount = (itemFilter.sell_price_avg / itemFilter.weight) * weight;
              amount = (itemFilter.price_per_gram_now || (itemFilter.sell_price_avg / itemFilter.weight)) * weight;
            }

            if (((itemFilter.kpi && itemFilter.weight) || itemFilter.price_per_gram_now_kpi) && weight) {
              // kpi = (itemFilter.kpi / itemFilter.weight) * weight
              kpi = (itemFilter.price_per_gram_now_kpi || (itemFilter.kpi / itemFilter.weight)) * weight
              // kpi = itemFilter.kpi * weight
            }
          }
        }

        let size = rec.getCurrentSublistValue({
          sublistId: lineType,
          fieldId: "custcol_xpm_item_size",
          line: i,
        });
        let sublistFields = rec.getSublistFields({
          sublistId: lineType,
        });
        // log.debug("sublistFields", sublistFields);
        // log.debug("line", i);
        // log.debug("lineType", lineType);
        // log.debug("sizexxxxx", rec.getSublistValue({
        //   sublistId: lineType,
        //   fieldId: "custcol_xpm_item_size",
        //   line: i,
        // }));
        let sizect = rec.getCurrentSublistValue({
          sublistId: lineType,
          fieldId: "custcol_xpm_item_size_ct",
          line: i,
        });
        let shape = rec.getCurrentSublistValue({
          sublistId: lineType,
          fieldId: "custcol_xpm_gems_shape",
          line: i,
        });
        let color = rec.getCurrentSublistValue({
          sublistId: lineType,
          fieldId: "custcol_xpm_item_color",
          line: i,
        });
        let cogs =
          rec.getSublistValue({
            sublistId: lineType,
            fieldId: "unitcost",
            line: i,
          }) ||
          rec.getCurrentSublistValue({
            sublistId: lineType,
            fieldId: "custcol_xpm_po_item_rate",
            line: i,
          });

        if (rec.type == "itemreceipt") {
          cogs = rec.getCurrentSublistValue({
            sublistId: lineType,
            fieldId: "rate",
            line: i,
          })

          cogs = parseFloat(cogs) * parseFloat((exchangeRate || 1));
        }

        if (rec.type == 'vendorbill' || rec.type == 'check') {
          cogs = rec.getCurrentSublistValue({
            sublistId: lineType,
            fieldId: "rate",
            line: i,
          })
        }

        let clarity = rec.getCurrentSublistValue({
          sublistId: lineType,
          fieldId: "custcol_xpm_item_clarity",
          line: i,
        });
        let vendorcode = rec.getCurrentSublistText({
          sublistId: lineType,
          fieldId: "custcol_xpm_po_item_vendor_code",
          line: i,
        });
        let cps = rec.getCurrentSublistValue({
          sublistId: lineType,
          fieldId: "custcol_xpm_item_c_p_s",
          line: i,
        });
        let rapdis = rec.getCurrentSublistValue({
          sublistId: lineType,
          fieldId: "custcol_xpm_item_rap_dis",
          line: i,
        });

        if (sublineCount) {
          for (let sline = 0; sline < sublineCount; sline++) {
            subrec.selectLine({
              sublistId: "inventoryassignment",
              line: sline,
            });
            let id = subrec.getCurrentSublistValue({
              sublistId: "inventoryassignment",
              fieldId: "internalid",
              line: sline,
            });
            // let serial = subrec.getCurrentSublistValue({ sublistId: 'inventoryassignment', fieldId: 'issueinventorynumber', line: sline })
            let serial_text = "";
            let serialid = subrec.getCurrentSublistValue({
              sublistId: "inventoryassignment",
              fieldId: "receiptinventorynumber",
              line: sline,
            });

            // if (!serialid) {
            //   serialid = subrec.getCurrentSublistValue({
            //     sublistId: "inventoryassignment",
            //     fieldId: "issueinventorynumber",
            //     line: sline,
            //   });
            // }

            if (
              rec.type == "inventoryadjustment" ||
              rec.type == "itemreceipt" || rec.type == 'vendorbill' || rec.type == 'check'
            ) {
              serial_text = subrec.getCurrentSublistText({
                sublistId: "inventoryassignment",
                fieldId: "receiptinventorynumber",
                line: sline,
              });
              // serialid = subrec.getCurrentSublistValue({ sublistId: 'inventoryassignment', fieldId: 'receiptinventorynumber', line: sline })
            } else {
              serial_text = subrec.getCurrentSublistText({
                sublistId: "inventoryassignment",
                fieldId: "issueinventorynumber",
                line: sline,
              });
            }
            let location = subrec.getCurrentSublistValue({
              sublistId: "inventoryassignment",
              fieldId: "location",
              line: sline,
            });
            let line_id = subrec.getCurrentSublistValue({
              sublistId: "inventoryassignment",
              fieldId: "lineid",
              line: sline,
            });
            let quantity = subrec.getCurrentSublistValue({
              sublistId: "inventoryassignment",
              fieldId: "quantity",
              line: sline,
            });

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

            let status = subrec.getCurrentSublistValue({
              sublistId: "inventoryassignment",
              fieldId: "status",
              line: sline,
            });

            let adjqty = 0
            if (rec.type == "inventoryadjustment") {
              adjqty = rec.getCurrentSublistValue({
                sublistId: lineType,
                fieldId: "adjustqtyby",
                line: i,
              });
            }

            let tranid = rec.getValue('tranid') || ''
            let memo = rec.getValue('memo') || ''

            //  Update 6/1/2026
            if (quantity > 0) {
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
                cps: cps,
                rapdis: rapdis,
                amount: amount,
                submodel: submodel,
                category: category,
                pricetype: pricetype,
                kpi: kpi,
                line: i,
                recordtype: rec.type,
                api: api ? true : false,
                tranid: tranid,
                memo: memo
              });
            }
          }
        }
      }
      log.debug("allItem", allItem);
      return allItem;
    } catch (error) {
      log.error("getAllItemAndSerial error", error);
      return [];
    }
  }

  function lineType(rec) {
    if (rec.type == "inventorytransfer" || rec.type == "inventoryadjustment") {
      return "inventory";
    } else {
      return "item";
    }
  }

  function searchInventorySerial(item, serial) {
    try {
      let filters = [["item", "anyof", item]];

      log.debug("serial", serial);

      let serialArr = [];
      if (serial.length) {
        serial.forEach((ser) => {
          if (serialArr.length)
            serialArr.push("OR", ["inventorynumber", "is", ser]);
          else serialArr.push(["inventorynumber", "is", ser]);
        });
        filters.push("AND", serialArr);
      }

      log.debug("filters", filters);

      var inventorynumberSearchObj = search.create({
        type: "inventorynumber",
        filters: filters,
        columns: [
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
          "custitemnumber_pm_inv_number_cps",
          "custitemnumber_pm_inv_number_rap",
        ],
      });

      var results = [];
      const pagedData = inventorynumberSearchObj.runPaged({
        pageSize: 1000,
      });

      pagedData.pageRanges.forEach(function (pageRange) {
        const page = pagedData.fetch({ index: pageRange.index });
        page.data.forEach(function (result) {
          results.push({
            internalId: result.getValue("internalid"),
            item: result.getValue("item"),
            inventorynumber: result.getValue("inventorynumber"),
            weight: result.getValue("custitemnumber_pm_inv_number_weight"),
            size: result.getValue("custitemnumber_pm_inv_number_size"),
            sizect: result.getValue("custitemnumber_pm_inv_number_ct"),
            shape: result.getValue("custitemnumber_pm_inv_number_shape"),
            color: result.getValue("custitemnumber_pm_inv_number_color"),
            cogs: result.getValue("custitemnumber_pm_inv_number_cogs"),
            clarity: result.getValue("custitemnumber_pm_inv_number_clarity"),
            vendorcode: result.getValue(
              "custitemnumber_pm_item_number_vendor_code"
            ),
            cps: result.getValue("custitemnumber_pm_inv_number_cps"),
            rap: result.getValue("custitemnumber_pm_inv_number_rap"),
          });
        });
      });

      return results;
    } catch (error) {
      log.error("searchInventorySerial error", error);
      return [];
    }
  }

  function searchInventorySerialForSendSerial(item, serial) {
    try {
      let filters = [
        ["item", "anyof", item],
        "AND",
        [
          ["quantityintransit", "greaterthanorequalto", "1"],
          "OR",
          ["isonhand", "is", "T"],
          "OR",
          ["custitemnumber_pm_inv_number_gp", "is", "T"]
        ]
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
            "custitemnumber_pm_inv_number_startdate",
            // "quantityavailable",
            // "isonhand",
            // "quantityonorder",
            // "quantityintransit"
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
            // quantityavailable: result.getValue('quantityavailable'),
            // isonhand: result.getValue('isonhand'),
            // quantityonorder: result.getValue('quantityonorder'),
            // quantityintransit: result.getValue('quantityintransit')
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

  function seachInventoryDetailForSendSerial(id) {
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
            "custitem_pm_sell_price_avg",
            'custitem_pm_gram_now',
            'custitem_pm_gram_now_kpi',
            "otherprices",
            "custitem_pm_item_susbmodel",
            "custitem_pm_item_category"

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
            sell_price_avg: result.getValue('custitem_pm_sell_price_avg'),
            kpi: result.getValue('price7'),
            price_per_gram_now: result.getValue('custitem_pm_gram_now'),
            price_per_gram_now_kpi: result.getValue('custitem_pm_gram_now_kpi'),
            submodel: result.getValue('custitem_pm_item_susbmodel'),
            category: result.getValue('custitem_pm_item_category')
          })
        });
      });

      return results;

    } catch (error) {
      log.debug('searchItem error', error)
      return []
    }
  }

  function searchCertificate(item, serial) {
    try {
      let filters = [["custrecord_pm_item_cer_parent", "anyof", item]];

      if (serial.length) {
        let serialFilter = [];
        serial.forEach((ser) => {
          if (serialFilter.length)
            serialFilter.push("OR", [
              "custrecord_pm_cer_def_serial",
              "is",
              ser,
            ]);
          else serialFilter.push(["custrecord_pm_cer_def_serial", "is", ser]);
        });

        if (serialFilter.length) {
          filters.push("AND", serialFilter);
        }
      }

      var customrecord_pm_item_cerSearchObj = search.create({
        type: "customrecord_pm_item_cer",
        filters: filters,
        columns: [
          "internalid",
          "custrecord_pm_item_cer_parent",
          "custrecord_pm_cer_def_serial",
          "custrecord_pm_cer_cernumber",
        ],
      });

      var results = [];
      var val = [];
      var i = 0;
      // var resultSet = transactionSearchObj.run();
      const pagedData = customrecord_pm_item_cerSearchObj.runPaged({
        pageSize: 1000,
      });

      pagedData.pageRanges.forEach(function (pageRange) {
        const page = pagedData.fetch({ index: pageRange.index });
        page.data.forEach(function (result) {
          results.push({
            internalId: result.getValue("internalid"),
            item: result.getValue("custrecord_pm_item_cer_parent"),
            defferedserial: result.getValue("custrecord_pm_cer_def_serial"),
            cerno: result.getValue("custrecord_pm_cer_cernumber"),
          });
        });
      });

      return results;
    } catch (error) {
      log.debug("searchCertificate error", error);
      return [];
    }
  }

  function searchCertificateforSendSerial(item, serial) {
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
      log.debug('searchCertificateforSendSerial error', error)
      return []
    }
  }

  function searchMounting(item, serial) {
    try {
      let filters = [["custrecord_pm_mounting_info_item", "anyof", item]];

      if (serial.length) {
        let serialFilter = [];
        serial.forEach((ser) => {
          if (serialFilter.length)
            serialFilter.push("OR", [
              "custrecord_pm_mounting_info_def_serial",
              "is",
              ser,
            ]);
          else
            serialFilter.push([
              "custrecord_pm_mounting_info_def_serial",
              "is",
              ser,
            ]);
        });

        if (serialFilter.length) {
          filters.push("AND", serialFilter);
        }
      }

      var customrecord_pm_item_cerSearchObj = search.create({
        type: "customrecord_pm_mounting_info",
        filters: filters,
        columns: [
          "internalid",
          "custrecord_pm_mounting_info_item",
          "custrecord_pm_mounting_info_def_serial",
          "custrecord_pm_mounting_info_fg"
        ],
      });

      var results = [];
      var val = [];
      var i = 0;
      // var resultSet = transactionSearchObj.run();
      const pagedData = customrecord_pm_item_cerSearchObj.runPaged({
        pageSize: 1000,
      });

      pagedData.pageRanges.forEach(function (pageRange) {
        const page = pagedData.fetch({ index: pageRange.index });
        page.data.forEach(function (result) {
          results.push({
            internalId: result.getValue("internalid"),
            item: result.getValue("custrecord_pm_mounting_info_item"),
            defferedserial: result.getValue(
              "custrecord_pm_mounting_info_def_serial"
            ),
            mountingid: result.getValue("custrecord_pm_mounting_info_fg"),
          });
        });
      });

      return results;
    } catch (error) {
      log.debug("searchMounting error", error);
      return [];
    }
  }

  function searchChildProduct(item, color, size) {
    try {
      let filter = [["custrecord_pm_child_product_item", "anyof", item]];

      if (color.length) {
        let colorFilter = [];
        color.forEach((ser) => {
          if (colorFilter.length)
            colorFilter.push("OR", [
              "custrecord_pm_child_product_color",
              "is",
              ser,
            ]);
          else
            colorFilter.push(["custrecord_pm_child_product_color", "is", ser]);
        });

        if (colorFilter.length) {
          filter.push("AND", colorFilter);
        }
      }

      if (size.length) {
        let sizeFilter = [];
        size.forEach((ser) => {
          if (sizeFilter.length)
            sizeFilter.push("OR", [
              "custrecord_pm_child_product_size",
              "is",
              ser,
            ]);
          else sizeFilter.push(["custrecord_pm_child_product_size", "is", ser]);
        });

        if (sizeFilter.length) {
          filter.push("AND", sizeFilter);
        }
      }

      var customrecord_pm_child_productSearchObj = search.create({
        type: "customrecord_pm_child_product",
        filters: filter,
        columns: [
          "internalid",
          "custrecord_pm_child_product_eid",
          "custrecord_pm_child_product_item",
          "custrecord_pm_child_product_barcode",
          "custrecord_pm_child_product_price",
          "custrecord_pm_child_product_size",
          "custrecord_pm_child_product_color",
        ],
      });

      var results = [];
      var val = [];
      var i = 0;
      // var resultSet = transactionSearchObj.run();
      const pagedData = customrecord_pm_child_productSearchObj.runPaged({
        pageSize: 1000,
      });

      pagedData.pageRanges.forEach(function (pageRange) {
        const page = pagedData.fetch({ index: pageRange.index });
        page.data.forEach(function (result) {
          results.push({
            internalId: result.getValue("internalid"),
            eid: result.getValue("custrecord_pm_child_product_eid"),
            item: result.getValue("custrecord_pm_child_product_item"),
            barcode: result.getValue("custrecord_pm_child_product_barcode"),
            price: result.getValue("custrecord_pm_child_product_price"),
            size: result.getValue("custrecord_pm_child_product_size"),
            color: result.getValue("custrecord_pm_child_product_color"),
          });
        });
      });

      return results;
    } catch (error) {
      log.debug("searchMounting error", error);
      return [];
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

  function searchPricePerUnit(item) {
    try {
      const customrecord_pm_price_per_unitSearchObj = search.create({
        type: "customrecord_pm_price_per_unit",
        filters:
          [
            ["custrecord_pm_price_per_unit_parent", "anyof", item]
          ],
        columns:
          [
            "internalid",
            "custrecord_pm_price_per_unit_parent",
            search.createColumn({ name: "custrecord_pm_price_per_unit_stardate", sort: search.Sort.DESC }),
            "custrecord_pm_price_per_unit_enddate",
            "custrecord_pm_price_per_unit_cogs",
            "custrecord_pm_price_per_unit_class",
            "custrecord_pm_price_per_unit_normal",
            "custrecord_pm_price_per_unit_normal_bef7",
            "custrecord_pm_price_per_unit_kpi",
            "custrecord_pm_price_per_unit_profit",
            "custrecord_pm_price_per_unit_last_inf",
            "custrecord_pm_price_per_unit_wait_to_upd"
          ]
      });

      var results = []
      const pagedData = customrecord_pm_price_per_unitSearchObj.runPaged({
        pageSize: 1000
      });

      pagedData.pageRanges.forEach(function (pageRange) {
        const page = pagedData.fetch({ index: pageRange.index });
        page.data.forEach(function (result) {
          results.push({
            internalId: result.getValue('internalid'),
            parent: result.getValue('custrecord_pm_price_per_unit_parent'),
            stardate: result.getValue('custrecord_pm_price_per_unit_stardate'),
            enddate: result.getValue('custrecord_pm_price_per_unit_enddate'),
            cogs: result.getValue('custrecord_pm_price_per_unit_cogs'),
            class: result.getValue('custrecord_pm_price_per_unit_class'),
            normal: result.getValue('custrecord_pm_price_per_unit_normal'),
            normal_bef7: result.getValue('custrecord_pm_price_per_unit_normal_bef7'),
            kpi: result.getValue('custrecord_pm_price_per_unit_kpi'),
            profit: result.getValue('custrecord_pm_price_per_unit_profit'),
            last_inf: result.getValue('custrecord_pm_price_per_unit_last_inf'),
            wait_to_upd: result.getValue('custrecord_pm_price_per_unit_wait_to_upd')
          })
        });
      });

      return results;
    } catch (error) {
      log.error('searchInventorySerial error', error)
      return []
    }
  }

  function searchPricePerGram(submodel, category) {
    try {
      const customrecord_pm_price_per_gram_lineSearchObj = search.create({
        type: "customrecord_pm_price_per_gram_line",
        filters:
          [
            ["custrecord_pm_price_g_sub_model", "is", submodel],
            "AND",
            ["custrecord_pm_price_g_cat", "is", category]
          ],
        columns:
          [
            "internalid",
            "custrecord_pm_price_g_sub_model",
            "custrecord_pm_price_g_cat",
            search.createColumn({ name: "custrecord_pm_price_g_strartdate", sort: search.Sort.DESC }),
            "custrecord_pm_price_g_enddate",
            "custrecord_pm_price_g_normal",
            "custrecord_pm_price_g_normal_bef_7",
            "custrecord_pm_price_g_kpi",
            "custrecord_pm_price_g_last_inf"
          ]
      });

      var results = []
      const pagedData = customrecord_pm_price_per_gram_lineSearchObj.runPaged({
        pageSize: 1000
      });

      pagedData.pageRanges.forEach(function (pageRange) {
        const page = pagedData.fetch({ index: pageRange.index });
        page.data.forEach(function (result) {
          results.push({
            internalId: result.getValue('internalid'),
            submodel: result.getValue('custrecord_pm_price_g_sub_model'),
            category: result.getValue('custrecord_pm_price_g_cat'),
            stardate: result.getValue('custrecord_pm_price_g_strartdate'),
            enddate: result.getValue('custrecord_pm_price_g_enddate'),
            normal: result.getValue('custrecord_pm_price_g_normal'),
            normal_bef7: result.getValue('custrecord_pm_price_g_normal_bef_7'),
            kpi: result.getValue('custrecord_pm_price_g_kpi'),
            last_inf: result.getValue('custrecord_pm_price_g_last_inf')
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
    getInputData: getInputData,
    map: map,
    // reduce: reduce,
    summarize: summarize,
  };
});
