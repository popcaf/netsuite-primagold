/**
 *@NApiVersion 2.1
 *@NScriptType UserEventScript
 */
define(['N/search', 'N/https', 'N/url', 'N/runtime', 'N/task', 'N/record', 'N/file'], function (search, https, url, runtime, task, record, file) {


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
      //   name: rec.getValue('name'),
      //   custrecord_pm_vendor_code_item: rec.getValue('custrecord_pm_vendor_code_item'),
      //   custrecord_pm_vender_code_size: rec.getValue('custrecord_pm_vender_code_size'),
      //   custrecord_pm_vender_code_size_stop: rec.getValue('custrecord_pm_vender_code_size_stop'),
      //   custrecordpm_vender_code_last_inf: rec.getValue('custrecordpm_vender_code_last_inf'),
      // }
      // log.debug('val', val)
      let item = rec.getValue('custrecord_pm_vendor_code_item')
      triggerItem(item)

      let tranrec = record.load({
        type: rec.type,
        id: rec.id,
        isDynamic: true
      })

      tranrec.setValue('custrecord_vender_code_last_inf', new Date())
      tranrec.save()
    } catch (error) {
      log.error('error', error)
    }
  }

  function triggerItem(item) {
    try {
      // let searchCollectionItemResult = searchCollectionItem(item);
      // let searchChildProductResults = searchChildProduct(item, [], []);
      // log.debug('searchCollectionItemResult', searchCollectionItemResult)
      // log.debug('searchChildProductResults', searchChildProductResults)
      const rec = record.load({
        type: 'inventoryitem',
        id: item,
        isDynamic: true
      })

      let is_serial = rec.getValue('baserecordtype') == 'serializedinventoryitem' ? 1 : 0


      let taxchedule = rec.getText('taxschedule')
      let article_type = rec.getText('custitem_pm_pos_z')
      // if (taxchedule == 'GOODS') {
      //   article_type = 'ZFIN'
      // } else if (taxchedule == 'GOLD') {
      //   article_type = 'ZGOLD'
      // }

      let url = `https://${runtime.accountId}.app.netsuite.com`
      let image = rec.getValue('custitem_pm_item_image')
      log.debug('image', image)

      let image_url = ''
      if (image) {
        image_url = url + file.load({
          id: image
        }).url
      }

      // Add Collection
      let collection = []
      let searchCollectionResult = searchCollection(rec.id);
      let similar = [];
      // let getSimilarItemsFromCustomRecordResult = getSimilarItemsFromCustomRecord(rec.id);
      if (searchCollectionResult.length) {
        collection = searchCollectionResult.map(e => e.internalId)
        // searchCollectionResult.forEach(function (result) {
        //   collection.push({
        //     "collection_id": result.internalId,
        //   })
        // })
      }
      // if (getSimilarItemsFromCustomRecordResult.length) {
      //   getSimilarItemsFromCustomRecordResult.forEach(function (result) {
      //     similar.push(result)
      //   })
      //   // searchCollectionResult.forEach(function (result) {
      //   //   collection.push({
      //   //     "collection_id": result.internalId,
      //   //   })
      //   // })
      // }
      // log.debug('similar', similar)


      // let childProduct = []
      // let searchChildProductResult = searchChildProduct(rec.id, [], [])
      // if (searchChildProductResult.length) {
      //   searchChildProductResult.forEach(function (result) {
      //     childProduct.push({
      //       "external_id": result.eid,
      //       "barcode": result.barcode,
      //       "price": result.price,
      //       "attribute": [
      //         {
      //           "attribute_code": "SIZE",
      //           "attribute_name": "size/ไซส์",
      //           "attribute_value": result.size
      //         },
      //         {
      //           "attribute_code": "COLOR",
      //           "attribute_name": "สี",
      //           "attribute_value": result.color
      //         },
      //       ]
      //     })
      //   })
      // }

      let submodelrec = ''
      let submodel = rec.getValue('custitem_pm_item_susbmodel')
      let modelnameeng = ''

      if (submodel) {
        submodelrec = record.load({
          type: 'customrecord_pm_product_supmodel',
          id: submodel
        });

        modelnameeng = submodelrec.getValue('custrecord_pm_submodel_type_name')
      }


      let body = {
        "name": rec.getValue('displayname'),
        // "name": 'Connfigproduct01',
        // "price": rec.getSublistValue({ sublistId: 'price1', fieldId: 'price_1_', line: 0 }) || rec.getValue('custitem_pm_sell_price_avg'), //Price
        "price": rec.getValue('custitem_pm_sell_price_avg') ? rec.getValue('custitem_pm_sell_price_avg') : 0, //Price
        "cost": rec.getValue('custitem_pm_item_cogs_avg') ? rec.getValue('custitem_pm_item_cogs_avg') : 0, //Cost
        "status": rec.getValue('isinactive') ? 0 : 1, // 0 = Inactive, 1 = Active
        "ah_1_no": rec.getValue('custitem_pm_product_code'),
        "ah_1_name": rec.getText('custitem_pm_product'),
        "ah_2_no": rec.getText('custitem_pm_item_susbmodel'),
        "ah_2_name": rec.getValue('custitem_pm_item_sub_name'),
        "ah_3_no": rec.getValue('custitem_pm_item_model_category'),
        "ah_3_name": rec.getText('custitem_pm_item_category'),
        "ah_4_no": rec.getValue('custitem_pm_item_style_des'),
        "ah_4_name": rec.getText('custitem_pm_item_style'),

        // Fixed Data
        // "ah_1_no": "589", // "W" Model Coode
        // "ah_1_name": "PRIMA GOLD", // "Catname"
        // "ah_2_no": "590",  // "W" Model Coode
        // "ah_2_name": "ทอง24K", // "Catname"
        // "ah_3_no": "670",  // "W" Model Coode
        // "ah_3_name": "A", // "Catname"
        // "ah_4_no": "671",  // "W" Model Coode
        // "ah_4_name": "0010", // "Catname"

        "article_type": article_type ? article_type : 'ZFIN', //ZFIN = "GOOD", ZGOLD = "GOLD"
        "article_no": rec.getValue('itemid'),
        // "article_no": "Connfigproduct01",
        "barcode": rec.getValue('itemid'), //Generate by DCRM
        // "barcode": 'Connfigproduct01',
        "description": rec.getValue('displayname') + " " + rec.getValue('custitem_pm_item_model_des'), //(NS)Model Name 
        "image_url": image_url, //	IMAGE
        // "additional_images": [
        //   "image_url1", // URL
        //   "image_url2" // URL
        // ], //IMAGE TAG
        // "gold_ratio_excluding_vat": rec.getValue('custitem_pm_gold_ratio').toFixed(2), //" (NS)Gold Exception Ratio Percentage" "80.00%"
        // "gold_type": rec.getText('custitem_pm_product_body_rate'), //(NS)Gold Type
        "gold_type": rec.getText('custitem_pm_rate_deduction'), //(NS)Gold Type
        "product_brand": rec.getText('custitem_pm_product_code'), // (NS)Brand //custitem_pm_product
        "product_model": rec.getText('custitem_pm_item_susbmodel'), // (NS)Model
        "product_sub_model": rec.getText('custitem_pm_item_category'),
        "sale_status": rec.getText('custitem_pm_model_status'), // (Ns)Sale Status
        "is_serial": is_serial,
        // "child_product": childProduct, //Child Product
        "weight": rec.getValue('weight').toString(), //(NS)Weight
        "not_for_sale": rec.getValue('custitem_pm_not_for_sale') ? 1 : 0,
        "custom_attributes": [
          {
            "name": "product_name_th",
            "value": ""
          },
          {
            "name": "birth_date",
            "value": rec.getText('custitem_pm_birthday')
          },
          {
            "name": "avg_weight",
            "value": rec.getValue('weight').toString()
          },
          {
            "name": "standard_size",
            "value": rec.getText('custitem_pm_standard_size')
          },
          {
            "name": "gender_code",
            "value": rec.getValue('custitem_pm_gender_code')
          },
          {
            "name": "gender_name",
            "value": rec.getText('custitem_pm_gender_format')
          },
          {
            "name": "product_type_code",
            "value": rec.getValue('custitem_pm_product_code')
          },
          {
            "name": "product_type_name",
            "value": rec.getText('custitem_pm_item_susbmodel')
          },
          {
            "name": "collection_name",
            "value": rec.getText('custitem_pm_collection_name')
          },
          {
            "name": "collection_code",
            "value": rec.getText('custitem_pm_collection_code')
          },
          {
            "name": "inspiration_code",
            "value": rec.getText('custitem_pm_inspire_code')
          },
          {
            "name": "inspiration_name",
            "value": rec.getText('custitem_pm_inspire_initial')
          },
          {
            "name": "style_code",
            "value": rec.getValue('custitem_pm_item_style_des')
          },
          {
            "name": "style_name",
            "value": rec.getText('custitem_pm_item_style')
          },
          {
            "name": "design_name",
            "value": rec.getText('custitem_pm_item_design_lot')
          },
          {
            "name": "design_code",
            // "value": rec.getValue('custitem_pm_item_design_lot')
            "value": ""
          },
          {
            "name": "price_calculation_type",
            "value": rec.getText('custitem_pm_pricetype')
          },
          {
            "name": "price_per_gram",
            "value": rec.getValue('custitem_pm_sell_price_avg').toString()
          },
          {
            "name": "body_type",
            "value": rec.getText('custitem_pm_product_body')
          },
          {
            "name": "connector_type",
            "value": rec.getText('custitem_pm_joint_type')
          },
          {
            "name": "connector_weight",
            "value": rec.getValue('custitem_pm_joint_weight').toString()
          },
          {
            "name": "total_average_weight",
            "value": rec.getValue('weight').toString()
          },
          {
            "name": "has_carat_diamond",
            "value": rec.getValue('custitem_pm_diamond_carat') ? 'Yes' : 'No'
          },
          {
            "name": "has_certificate",
            "value": rec.getValue('custitem_pm_item_cer') ? 'Yes' : 'No'
          },
          {
            "name": "cseg_xpm_product_bn",
            "value": rec.getText('cseg_xpm_product_bn').toString()
          },
          {
            "name": "size_3d",
            "value": rec.getValue('custitem_pm_size3d')
          },
          {
            "name": "buy_back_gold_type",
            "value": rec.getText('custitem_pm_rate_buy')
          },
          {
            "name": "diamond_flaw_color",
            "value": rec.getValue('custitem_pm_center_diamond')
          },
          {
            "name": "inspiration_init",
            "value": rec.getValue('custitem_pm_inspire_initial')
          },
          {
            "name": "product_body_gold_rate",
            "value": rec.getValue('custitem_pm_product_body_rate')
          },
          {
            "name": "name_sub_model",
            "value": rec.getValue('custitem_pm_item_sub_name')
          },
          {
            "name": "product_price_type",
            "value": rec.getText('custitem_pm_product_body')
          },
          {
            "name": "class_item",
            "value": rec.getText('custitem_pm_class_item')
          },
          {
            "name": "product_body_type",
            "value": rec.getText('custitem_pm_productbody_code')
          },
          {
            "name": "product_price_class",
            "value": rec.getText('custitem_pm_class_item')
          },
          {
            "name": "model_type",
            "value": rec.getText('custitem_pm_model_type')
          },
          {
            "name": "model_type_code",
            "value": rec.getValue('custitem_pm_model_type_code')
          },
          {
            "name": "product_name_eng",
            "value": rec.getValue('custitem_pm_display_eng')
          },
          {
            "name": "diamond_info",
            "value": rec.getValue('custitem_pm_diamond_center_ct')
          },
          {
            "name": "model_name_eng",
            "value": modelnameeng
          },
          {
            "name": "product_sub_model_en",
            "value": rec.getValue('custitem_pm_item_category_eng')
          },
          {
            "name": "allow_branch_use_order_form",
            "value": rec.getValue('custitem_pm_allow') ? 'Yes' : 'No'
          },
          {
            "name": "body_mounting",
            "value": rec.getValue('custitem_pm_body_mount') ? 'Yes' : 'No'
          },
          {
            "name": "diamond_mounting",
            "value": rec.getValue('custitem_pm_item_dia_mout') ? 'Yes' : 'No'
          }
        ],
        "collections": collection,
        "relate_product": similar,
        // "vendor": vendorResult
        //   [
        //   // "",
        //   // ""
        // ] //similar 
      }

      if (rec.getValue('custitem_pm_gold_ratio')) {
        body.gold_ratio_excluding_vat = rec.getValue('custitem_pm_gold_ratio').toFixed(2)
      }

      // Additional Image
      let additional_images = []
      let addImg = rec.getValue('custitem_pm_image')
      if (addImg) {
        let addImgUrl = url + file.load({
          id: addImg
        }).url
        additional_images.push(addImgUrl)
      }

      if (additional_images.length) {
        body.additional_images = additional_images
      }

      let searchGemInfomationResult = searchGemInfomation(rec.id)
      log.debug('searchGemInfomationResult', searchGemInfomationResult)
      if (searchGemInfomationResult.length) {
        let val = []
        // code: result.getValue('custrecord_pm_gem_info_code'),
        //     name: result.getValue('custrecord_pm_gem_info_name'),
        //     qty: result.getValue('custrecord_pm_gem_info_qty'),
        //     color: result.getValue('custrecord_pm_gem_info_color'),
        //     ct: result.getValue('custrecord_pm_gem_info_ct'),
        //     tag: result.getValue('custrecord_pm_gem_info_tag'),
        //     last_inf: result.getValue('custrecord_pm_gem_last_inf')
        searchGemInfomationResult.forEach(function (result) {
          val.push({
            "custom_object_name": "Gem",
            "answer_id": result.exid ? result.exid : 0,
            "answers": [
              {
                "name": "gem_code",
                "value": result.code
              },
              {
                "name": "product_name",
                "value": result.name
              },
              {
                "name": "quantity",
                "value": result.qty
              },
              {
                "name": "color_code",
                "value": result.color
              },
              {
                "name": "gem_color_code",
                "value": result.color
              },
              {
                "name": "weight",
                "value": result.ct
              },
              {
                "name": "price_tag",
                "value": result.tag
              }
            ]
          })
        })
        body.custom_object = val
      }

      let vendor = [];
      let vendorResult = searchCustomVendorRecords(rec.id);
      log.debug('vendorResult', vendorResult);
      if (vendorResult.length) {
        let val = []
        // code: result.getValue('custrecord_pm_gem_info_code'),
        //     name: result.getValue('custrecord_pm_gem_info_name'),
        //     qty: result.getValue('custrecord_pm_gem_info_qty'),
        //     color: result.getValue('custrecord_pm_gem_info_color'),
        //     ct: result.getValue('custrecord_pm_gem_info_ct'),
        //     tag: result.getValue('custrecord_pm_gem_info_tag'),
        //     last_inf: result.getValue('custrecord_pm_gem_last_inf')
        vendorResult.forEach(function (result) {
          val.push({
            "custom_object_name": "Vendor Code",
            "answer_id": result.exid ? result.exid : 0,
            "answers": [
              {
                "name": "Name",
                "value": result.name
              },
              {
                "name": "Size Start",
                "value": result.sizeStart
              },
              {
                "name": "Size Stop",
                "value": result.sizeStop
              },
              {
                "name": "Last Interface Date",
                "value": result.lastInfDate
              }
            ]
          })
        })

        if (body.custom_object && body.custom_object.length) {
          body.custom_object.push(...val)
        } else {
          body.custom_object = val
        }

      }

      log.debug('body', body)
      let searchApiKeyResult = searchApiKey();
      log.debug('searchApiKeyResult', searchApiKeyResult)
      if (searchApiKeyResult.length) {
        const headers = {
          "API-KEY": searchApiKeyResult[0].api_key,
          "Content-Type": "application/json",
        }
        let endpoint = searchApiKeyResult[0].url + '/product/simple'

        let hasinpos = rec.getValue('custitem_pm_pos_external_id')
        // let apilogrec = record.create({
        //   type: 'customrecord_pm_api_log',
        //   isDynamic: true
        // })

        log.debug('hasinpos', hasinpos)
        try {
          if (!hasinpos) {
            // Create Item
            log.debug('body', body)
            const response = https.post({
              url: endpoint,
              body: JSON.stringify(body),
              headers: headers
            })
            log.debug('response', response.body)
            let data = JSON.parse(response.body)
            log.debug('data', data)

            if (data.result == 1) {
              let detail = data.detail
              let itemrec = record.load({
                type: rec.type,
                id: rec.id,
                isDynamic: true
              })

              // itemrec.setValue('custitem_pm_pos_external_id', detail.custom_object.product_id)
              itemrec.setValue('custitem_pm_pos_external_id', detail.product_id)

              // if (detail.config.child_product.length) {
              //   searchChildProductResult.forEach(function (result) {
              //     let chresFilter = detail.config.child_product.filter(e => e.barcode == result.barcode)

              //     if (chresFilter.length) {
              //       let childrec = record.submitFields({
              //         type: 'customrecord_pm_child_product',
              //         id: result.internalId,
              //         values: {
              //           custrecord_pm_child_product_eid: chresFilter[0].external_id,
              //         }
              //       })
              //     }
              //   })

              //   // itemrec.setValue('custitem_pm_pos_child_external_id', detail.child_product[0].external_id)
              // }
              try {
                if (detail.custom_object.length) {
                  try {
                    log.debug('detail.custom_object.custom_object', detail.custom_object)
                    let filterGem = detail.custom_object.filter(e => e.custom_object_name == 'Gem')
                    if (filterGem.length) {
                      let count = 0
                      searchGemInfomationResult.forEach(function (result, i) {
                        if (!result.exid) {
                          if (filterGem.length) {
                            let gemrec = record.submitFields({
                              type: 'customrecord_pm_gem_info',
                              id: result.internalId,
                              values: {
                                custrecord_pm_gem_pos_ex_id: filterGem[count].answer_id,
                                custrecord_pm_gem_last_inf: new Date()
                              }
                            })
                            count++
                          }
                        }
                      })
                    }
                  } catch (error) {
                    log.error('error', error)
                  }

                  try {
                    let filterVendor = detail.custom_object.filter(e => e.custom_object_name == 'Vendor Code')
                    if (filterVendor.length) {
                      log.debug('filterVendor', filterVendor)
                      let count = 0
                      vendorResult.forEach(function (result, i) {
                        log.debug('result', result)
                        if (!result.exid) {
                          if (filterVendor.length) {
                            let venderrec = record.submitFields({
                              type: 'customrecord_pm_vendor_code',
                              id: result.internalId,
                              values: {
                                custrecord_pm_vendor_code_exid: filterVendor[count].answer_id,
                                custrecord_vender_code_last_inf: new Date()
                              }
                            })
                            log.debug('venderrec', venderrec)
                            count++
                          }
                        }
                      })
                    }
                  } catch (error) {
                    log.error('vendor error', error)
                  }
                }
              } catch (error) {
                log.error('gem error', error)
              }

              itemrec.setValue('custitem_pm_last_interface', new Date())
              itemrec.save()
              createLog('Item', 'POST', body, response.body)

            } else {
              log.debug('edit', 'edit')
              const response = https.put({
                url: endpoint,
                body: JSON.stringify(body),
                headers: headers
              })
              let data = JSON.parse(response.body)
              if (data.result == 1) {
                let detail = data.detail
                let itemrec = record.load({
                  type: rec.type,
                  id: rec.id,
                  isDynamic: true
                })

                log.debug('detail', detail)

                // itemrec.setValue('custitem_pm_pos_external_id', detail.product_id)
                // if (detail.config.child_product.length) {
                //   searchChildProductResult.forEach(function (result) {
                //     let chresFilter = detail.config.child_product.filter(e => e.barcode == result.barcode)

                //     if (chresFilter.length) {
                //       let childrec = record.submitFields({
                //         type: 'customrecord_pm_child_product',
                //         id: result.internalId,
                //         values: {
                //           custrecord_pm_child_product_eid: chresFilter[0].external_id,
                //         }
                //       })
                //     }
                //   })

                //   // itemrec.setValue('custitem_pm_pos_child_external_id', detail.child_product[0].external_id)
                // }

                try {
                  if (detail.custom_object.length) {
                    try {
                      log.debug('detail.custom_object', detail.custom_object)
                      let filterGem = detail.custom_object.filter(e => e.custom_object_name == 'Gem')
                      if (filterGem.length) {
                        let count = 0
                        searchGemInfomationResult.forEach(function (result, i) {
                          if (!result.exid) {
                            if (filterGem.length) {
                              let gemrec = record.submitFields({
                                type: 'customrecord_pm_gem_info',
                                id: result.internalId,
                                values: {
                                  custrecord_pm_gem_pos_ex_id: filterGem[count].answer_id,
                                  custrecord_pm_gem_last_inf: new Date()
                                }
                              })
                              count++
                            }
                          }
                        })
                      }
                    } catch (error) {
                      log.error('error', error)
                    }
                  }

                  try {
                    let filterVendor = detail.custom_object.filter(e => e.custom_object_name == 'Vendor Code')
                    if (filterVendor.length) {
                      log.debug('filterVendor', filterVendor)
                      let count = 0
                      vendorResult.forEach(function (result, i) {
                        log.debug('result', result)
                        if (!result.exid) {
                          if (filterVendor.length) {
                            let venderrec = record.submitFields({
                              type: 'customrecord_pm_vendor_code',
                              id: result.internalId,
                              values: {
                                custrecord_pm_vendor_code_exid: filterVendor[count].answer_id,
                                custrecord_vender_code_last_inf: new Date()
                              }
                            })
                            log.debug('venderrec', venderrec)
                            count++
                          }
                        }
                      })
                    }

                  } catch (error) {
                    log.error('vendor error', error)
                  }
                } catch (error) {
                  log.error('gem error', error)
                }


                itemrec.setValue('custitem_pm_last_interface', new Date())
                itemrec.save()
                createLog('Item', 'PUT', body, response.body)
              } else {
                log.debug('error', data.message)
                createLog('Item', 'PUT', body, response.body)
              }


              createLog('Item', 'POST', body, response.body)
            }
          } else {
            // Update Item
            // body.product_id = rec.getValue('custitem_pm_pos_external_id')

            // let poschexid = rec.getValue('custitem_pm_pos_child_external_id')
            // if (poschexid) {
            //   body.child_product[0].external_id = poschexid
            // }
            // log.debug('body', body)
            log.debug('preparepost', 'preparepost')

            const response = https.put({
              url: endpoint,
              body: JSON.stringify(body),
              headers: headers
            })
            let data = JSON.parse(response.body)
            log.debug('data', data)
            if (data.result == 1) {
              let detail = data.detail
              let itemrec = record.load({
                type: rec.type,
                id: rec.id,
                isDynamic: true
              })

              log.debug('detail', detail)

              // itemrec.setValue('custitem_pm_pos_external_id', detail.product_id)
              // if (detail.config.child_product.length) {
              //   searchChildProductResult.forEach(function (result) {
              //     let chresFilter = detail.config.child_product.filter(e => e.barcode == result.barcode)

              //     if (chresFilter.length) {
              //       let childrec = record.submitFields({
              //         type: 'customrecord_pm_child_product',
              //         id: result.internalId,
              //         values: {
              //           custrecord_pm_child_product_eid: chresFilter[0].external_id,
              //         }
              //       })
              //     }
              //   })

              //   // itemrec.setValue('custitem_pm_pos_child_external_id', detail.child_product[0].external_id)
              // }

              try {
                if (detail.custom_object.length) {
                  try {
                    log.debug('detail.custom_object.custom_object', detail.custom_object)
                    let filterGem = detail.custom_object.filter(e => e.custom_object_name == 'Gem')
                    if (filterGem.length) {
                      let count = 0
                      searchGemInfomationResult.forEach(function (result, i) {
                        if (!result.exid) {
                          if (filterGem.length) {
                            let gemrec = record.submitFields({
                              type: 'customrecord_pm_gem_info',
                              id: result.internalId,
                              values: {
                                custrecord_pm_gem_pos_ex_id: filterGem[count].answer_id,
                                custrecord_pm_gem_last_inf: new Date()
                              }
                            })
                            count++
                          }
                        }
                      })
                    }
                  } catch (error) {
                    log.error('gem error', error)
                  }

                  try {
                    let filterVendor = detail.custom_object.filter(e => e.custom_object_name == 'Vendor Code')
                    if (filterVendor.length) {
                      log.debug('filterVendor', filterVendor)
                      let count = 0
                      vendorResult.forEach(function (result, i) {
                        log.debug('result', result)
                        if (!result.exid) {
                          if (filterVendor.length) {
                            let venderrec = record.submitFields({
                              type: 'customrecord_pm_vendor_code',
                              id: result.internalId,
                              values: {
                                custrecord_pm_vendor_code_exid: filterVendor[count].answer_id,
                                custrecord_vender_code_last_inf: new Date()
                              }
                            })
                            log.debug('venderrec', venderrec)
                            count++
                          }
                        }
                      })
                    }
                  } catch (error) {
                    log.error('vendor error', error)
                  }
                }
              } catch (error) {
                log.error(' error', error)
              }


              itemrec.setValue('custitem_pm_last_interface', new Date())
              itemrec.save()
              createLog('Item', 'PUT', body, response.body)
            } else {
              log.debug('error', data.message)
              createLog('Item', 'PUT', body, response.body)
            }
          }



          // try {
          //   let searchInventorySerialResult = searchInventorySerial(rec.id, [])
          //   let searchinventoryDetailResult = seachInventoryDetail(searchInventorySerialResult.map((serial) => serial.internalId))

          //   // log.debug('allSerial', allSerial)
          //   // log.debug('searchInventorySerialResult', searchInventorySerialResult)
          //   // log.debug('searchinventoryDetailResult', searchinventoryDetailResult)

          //   searchInventorySerialResult = searchInventorySerialResult.map((item) => {
          //     let inventoryDetailFilter = searchinventoryDetailResult.filter((serial) => serial.item == item.item && serial.inventorynumber_text == item.inventorynumber)
          //     // log.debug('inventoryDetailFilter', inventoryDetailFilter)

          //     let location = ''
          //     if (inventoryDetailFilter.length) {
          //       location = inventoryDetailFilter[0]?.location
          //     }
          //     return {
          //       ...item,
          //       location: location,
          //     }

          //   })

          //   log.debug('searchInventorySerialResult', searchInventorySerialResult)
          //   if (!searchInventorySerialResult.length) return
          //   let searchCertificateResult = searchCertificate(rec.id, searchInventorySerialResult.map((serial) => serial.inventorynumber))
          //   log.debug('searchCertificateResult', searchCertificateResult)

          //   // let plant_id = rec.getValue('adjlocation')
          //   let location = [... new Set(searchInventorySerialResult.map((serial) => serial.location))]
          //   let searchLocationResult = searchLocation(location)
          //   // searchLocationResult = searchLocationResult.concat(searchLocation(searchLocationResult.map((loc) => loc.parent)))
          //   log.debug('searchLocationResult', searchLocationResult)
          //   // plant_id = searchLocationResult.length ? searchLocationResult[0].traninternalprefix : plant_id
          //   // return
          //   searchInventorySerialResult.forEach((serial) => {

          //     // let plant_id = serial.location


          //     // let locrec = record.load({
          //     //   type: 'location',
          //     //   id: serial.location,
          //     //   isDynamic: true
          //     // })

          //     let locationFilter = searchLocationResult.filter((loc) => loc.id == serial.location)

          //     let plant_id = locationFilter.length ? locationFilter[0].traninternalprefix.split('-')[0] : ''

          //     let stockid = serial.location

          //     // let parent = locrec.getValue('custrecord_pm_location_parent')
          //     // if (parent) {
          //     //   let parentrec = record.load({
          //     //     type: 'location',
          //     //     id: parent,
          //     //     isDynamic: true
          //     //   })
          //     //   plant_id = parentrec.getValue('traninternalprefix')
          //     //   stockid = parentrec.id

          //     // } else {
          //     //   plant_id = locrec.getValue('traninternalprefix')
          //     //   stockid = locrec.id
          //     // }

          //     log.debug('usage', runtime.getCurrentScript().getRemainingUsage())

          //     let serial_custom_field = [
          //       {
          //         "name": "memo",
          //         "value": serial.memo
          //       },
          //       {
          //         "name": "size",
          //         "value": serial.size
          //       },
          //       {
          //         "name": "size_ct",
          //         "value": serial.sizect
          //       },
          //       {
          //         "name": "shape",
          //         "value": serial.shape
          //       },
          //       {
          //         "name": "color",
          //         "value": serial.color
          //       },
          //       {
          //         "name": "cogs",
          //         "value": serial.cogs
          //       },
          //       {
          //         "name": "clarity",
          //         "value": serial.clarity
          //       }
          //     ]

          //     let serial_custom_object = []
          //     let certificateFilter = searchCertificateResult.filter((cer) => cer.item == serial.item && cer.defferedserial == serial.inventorynumber)
          //     if (certificateFilter.length) {
          //       certificateFilter.forEach((cer) => {
          //         let certype = ''
          //         if (cer.paper) certype += 'paper'
          //         if (cer.digital) certype += (certype.length ? ', ' : '') + 'digital'


          //         serial_custom_object.push({
          //           "custom_object_name": "certificate",
          //           "answer_id": cer.posid ? cer.posid : 0, // custom record id
          //           "answers": [
          //             {
          //               "name": "cert_provider",
          //               "value": cer.certype
          //             },
          //             {
          //               "name": "cert_number",
          //               "value": cer.cerno
          //             },
          //             {
          //               "name": "cert_type",
          //               "value": certype
          //             },
          //             {
          //               "name": "remark",
          //               "value": cer.remark
          //             }
          //           ]
          //         })
          //       })
          //     }


          //     // if (context.type == context.UserEventType.CREATE) {
          //     //   let date = new Date()
          //     //   let dd = date.getDate()
          //     //   let mm = date.getMonth() + 1
          //     //   let yyyy = date.getFullYear()

          //     //   serial_custom_field.push({
          //     //     "name": "create_date",
          //     //     "value": `${yyyy}-${mm}-${dd}` //yyyy-mm-dd
          //     //   })
          //     // }
          //     // rec.getValue('adjlocation')
          //     let body = {
          //       "barcode": serial.item_text,
          //       // "barcode": '105E1648-01',

          //       "serial": serial.inventorynumber,
          //       // "serial": 'ct333',
          //       "serial_detail": "",
          //       "price": serial.price,
          //       "weight": serial.weight,
          //       "plant_id": plant_id,
          //       // "stock_external_id": "", // ไม่ใส่ไปคลัง default
          //       "stock_external_id": stockid.toString(), // ไม่ใส่ไปคลัง default
          //       "serial_custom_field": serial_custom_field,

          //       // Add Certificate
          //       // "serial_custom_object": [
          //       //   {
          //       //     "custom_object_name": "certificate",
          //       //     "answers": [
          //       //       {
          //       //         "name": "cert_provider",
          //       //         "value": "GIA"
          //       //       },
          //       //       {
          //       //         "name": "cert_number",
          //       //         "value": "01234"
          //       //       },
          //       //       {
          //       //         "name": "cert_type",
          //       //         "value": "paper, digital"
          //       //       },
          //       //       {
          //       //         "name": "remark",
          //       //         "value": "remark free text"
          //       //       }
          //       //     ]
          //       //   },
          //       //   {
          //       //     "custom_object_name": "certificate",
          //       //     "answers": [
          //       //       {
          //       //         "name": "cert_provider",
          //       //         "value": "GIA"
          //       //       },
          //       //       {
          //       //         "name": "cert_number",
          //       //         "value": "99999"
          //       //       },
          //       //       {
          //       //         "name": "cert_type",
          //       //         "value": "paper, digital"
          //       //       },
          //       //       {
          //       //         "name": "remark",
          //       //         "value": "remark free text"
          //       //       }
          //       //     ]
          //       //   }
          //       // ]
          //       serial_custom_object: serial_custom_object
          //     }
          //     log.debug('body', body)

          //     let searchApiKeyResult = searchApiKey()
          //     if (searchApiKeyResult.length) {
          //       const headers = {
          //         "API-KEY": searchApiKeyResult[0].api_key,
          //         "Content-Type": "application/json",
          //       }
          //       let endpoint = searchApiKeyResult[0].url + '/product/serial'

          //       // if (context.type == context.UserEventType.CREATE) {
          //       // Create Item
          //       const response = https.post({
          //         url: endpoint,
          //         body: JSON.stringify(body),
          //         headers: headers
          //       })
          //       createLog('Inventory Number', 'POST', body, response.body)
          //       log.debug('response', response)
          //       let pres = JSON.parse(response.body)
          //       if (pres.result == 0) {
          //         // }
          //         // else if (context.type == context.UserEventType.EDIT) {
          //         //   // Update Item
          //         const response = https.put({
          //           url: endpoint,
          //           body: JSON.stringify(body),
          //           headers: headers
          //         })

          //         log.debug('response', response)
          //         createLog('Inventory Number', 'PUT', body, JSON.parse(response.body))

          //         let res = JSON.parse(response.body)
          //         try {
          //           let serial_custom_object_res = res.detail.serial_custom_object
          //           if (serial_custom_object_res.length) {
          //             let count = 0
          //             for (let i = 0; i < searchCertificateResult.length; i++) {
          //               if (!searchCertificateResult[i].posid) {
          //                 try {
          //                   record.submitFields({
          //                     type: 'customrecord_pm_item_cer',
          //                     id: searchCertificateResult[i].internalId,
          //                     values: {
          //                       custrecord_pm_cer_pos_id: serial_custom_object_res[i].answer_id,
          //                       custrecord_pm_cer_last_inf: new Date()
          //                     },
          //                     options: {
          //                       enableSourcing: false,
          //                       ignoreMandatoryFields: true
          //                     }
          //                   })
          //                   count++
          //                 } catch (error) {
          //                   log.error('record.submitFields error', error)
          //                 }
          //               }
          //             }
          //           }
          //         } catch (error) {
          //           log.error('serial_custom_object_res error', error)
          //         }
          //       }
          //     }

          //   })
          //   log.debug('usage sec', runtime.getCurrentScript().getRemainingUsage())

          // } catch (error) {
          //   log.error('Serial error', error)
          //   createLog('Inventory Number', 'POST', body, error)
          // }


        } catch (error) {
          log.error('Create/Update error', error)
        }
      }

    } catch (error) {
      log.error('triggerItem error', error)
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

  function searchCollection(item) {
    try {
      var itemcollectionSearchObj = search.create({
        type: "itemcollection",
        filters:
          [
            ["item.internalid", "anyof", item],
          ],
        columns:
          [
            "internalid",
            "name",
            "description",
            "type"
          ]
      })

      var results = []
      const pagedData = itemcollectionSearchObj.runPaged({
        pageSize: 1000
      });


      pagedData.pageRanges.forEach(function (pageRange) {
        const page = pagedData.fetch({ index: pageRange.index });
        page.data.forEach(function (result) {
          results.push({
            internalId: result.getValue('internalid'),
            name: result.getValue('name'),
            description: result.getValue('description'),
            type: result.getValue("type"),
          })
        });
      });

      return results;
    } catch (error) {
      log.debug('searchCollection error', error)
      return []
    }
  }

  function getSimilarItemsFromCustomRecord(itemId) {
    try {
      const similarItemSearch = search.create({
        type: 'customrecord_pm_similar',
        filters: [
          ['custrecord_pm_similar', 'anyof', itemId]
        ],
        columns: [
          'custrecord_pm_similar_2'
        ]
      });

      const results = [];
      similarItemSearch.run().each(result => {
        const similarItemId = result.getText({ name: 'custrecord_pm_similar_2' });
        results.push(similarItemId);
        return true;
      });

      log.debug('Similar Items Found', results);
      return results;

    } catch (e) {
      log.error('Error fetching similar items', e);
      return [];
    }
  }

  function searchCustomVendorRecords(itemId) {
    try {
      const vendorCodeSearch = search.create({
        type: 'customrecord_pm_vendor_code',
        filters: [
          ['custrecord_pm_vendor_code_item', 'anyof', itemId]
        ],
        columns: [
          'internalid',
          'custrecord_pm_vendor_code_item',
          'name',
          'custrecord_pm_vender_code_size',
          'custrecord_pm_vender_code_size_stop',
          'custrecord_vender_code_last_inf',
          'custrecord_pm_vendor_code_exid'
        ]
      });

      const results = [];

      vendorCodeSearch.run().each(result => {
        const answers = [
          {
            name: "Name",
            value: result.getValue('name') || ''
          },
          {
            name: "Size Start",
            value: result.getValue('custrecord_pm_vender_code_size') || ''
          },
          {
            name: "Size Stop",
            value: result.getValue('custrecord_pm_vender_code_size_stop') || ''
          },
          {
            name: "Last Interface Date",
            value: result.getValue('custrecord_vender_code_last_inf') || ''
          }
        ];

        results.push({
          internalId: result.getValue('internalid'),
          name: result.getValue('name') || '',
          sizeStart: result.getValue('custrecord_pm_vender_code_size') || '',
          sizeStop: result.getValue('custrecord_pm_vender_code_size_stop') || '',
          lastInfDate: result.getValue('custrecord_vender_code_last_inf'),
          exid: result.getValue('custrecord_pm_vendor_code_exid') || '',
        });

        return true;
      });

      log.debug('Related Records from searchCustomVendorRecords', results);
      return results;

    } catch (e) {
      log.error('Error searchCustomVendorRecords', e);
      return [];
    }
  }

  function searchChildProduct(item, color, size) {
    try {
      let filter = [
        ["custrecord_pm_child_product_item", "anyof", item],
      ]

      if (color.length) {
        let colorFilter = []
        color.forEach((ser) => {
          if (colorFilter.length) colorFilter.push("OR", ["custrecord_pm_child_product_color", "is", ser])
          else colorFilter.push(["custrecord_pm_child_product_color", "is", ser])
        })

        if (colorFilter.length) {
          filter.push('AND', colorFilter)
        }
      }

      if (size.length) {
        let sizeFilter = []
        size.forEach((ser) => {
          if (sizeFilter.length) sizeFilter.push("OR", ["custrecord_pm_child_product_size", "is", ser])
          else sizeFilter.push(["custrecord_pm_child_product_size", "is", ser])
        })

        if (sizeFilter.length) {
          filter.push('AND', sizeFilter)
        }
      }

      var customrecord_pm_child_productSearchObj = search.create({
        type: "customrecord_pm_child_product",
        filters: filter,
        columns:
          [
            "internalid",
            "custrecord_pm_child_product_eid",
            "custrecord_pm_child_product_item",
            "custrecord_pm_child_product_barcode",
            "custrecord_pm_child_product_price",
            "custrecord_pm_child_product_size",
            "custrecord_pm_child_product_color"
          ]
      })

      var results = []
      var val = []
      var i = 0
      // var resultSet = transactionSearchObj.run();
      const pagedData = customrecord_pm_child_productSearchObj.runPaged({
        pageSize: 1000
      });

      pagedData.pageRanges.forEach(function (pageRange) {
        const page = pagedData.fetch({ index: pageRange.index });
        page.data.forEach(function (result) {
          results.push({
            internalId: result.getValue('internalid'),
            eid: result.getValue('custrecord_pm_child_product_eid'),
            item: result.getValue('custrecord_pm_child_product_item'),
            barcode: result.getValue('custrecord_pm_child_product_barcode'),
            price: result.getValue('custrecord_pm_child_product_price'),
            size: result.getValue('custrecord_pm_child_product_size'),
            color: result.getValue('custrecord_pm_child_product_color'),
          })
        });
      });

      return results;

    } catch (error) {
      log.debug('searchMounting error', error)
      return []
    }
  }

  function searchGemInfomation(item) {
    try {
      var customrecord_pm_gem_infoSearchObj = search.create({
        type: "customrecord_pm_gem_info",
        filters:
          [
            ["custrecord_pm_gem_info_parent", "anyof", item]
          ],
        columns:
          [
            "internalId",
            'custrecord_pm_gem_info_parent',
            "custrecord_pm_gem_info_code",
            "custrecord_pm_gem_info_name",
            "custrecord_pm_gem_info_qty",
            "custrecord_pm_gem_info_color",
            "custrecord_pm_gem_info_ct",
            "custrecord_pm_gem_info_tag",
            "custrecord_pm_gem_last_inf",
            "custrecord_pm_gem_pos_ex_id"
          ]
      })

      var results = []
      var val = []
      var i = 0
      // var resultSet = transactionSearchObj.run();
      const pagedData = customrecord_pm_gem_infoSearchObj.runPaged({
        pageSize: 1000
      });

      pagedData.pageRanges.forEach(function (pageRange) {
        const page = pagedData.fetch({ index: pageRange.index });
        page.data.forEach(function (result) {
          results.push({
            internalId: result.getValue('internalid'),
            code: result.getValue('custrecord_pm_gem_info_name'),
            name: result.getText('custrecord_pm_gem_info_code'),
            qty: result.getValue('custrecord_pm_gem_info_qty'),
            color: result.getText('custrecord_pm_gem_info_color'),
            ct: result.getValue('custrecord_pm_gem_info_ct'),
            tag: result.getValue('custrecord_pm_gem_info_tag'),
            last_inf: result.getValue('custrecord_pm_gem_last_inf'),
            exid: result.getValue('custrecord_pm_gem_pos_ex_id')
          })
        });
      });

      return results;

    } catch (error) {
      log.debug('searchMounting error', error)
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
      rec.setValue('custrecord_pm_api_log_response', response)

      rec.save()
    } catch (error) {
      log.error('createLog error', error)
    }
  }

  function searchInventorySerial(item, serial) {
    try {
      log.debug('searchInventorySerial', item)
      let filters = [
        ["isonhand", "is", "T"],
        "AND",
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
            'location',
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
      log.debug('searchLocation', id)
      var locationSearchObj = search.create({
        type: "location",
        filters:
          [
            ["internalid", "anyof", id]
          ],
        columns:
          [
            "internalid",
            // "parent",
            "name",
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
            name: result.getValue('name'),
            // parent: result.getValue('parent'),
            traninternalprefix: result.getValue('traninternalprefix')
          })
        });
      });

      return results;
    } catch (error) {
      log.error('searchLocation error', error)
      return []
    }
  }

  return {
    // beforeLoad: beforeLoad,
    // beforeSubmit: beforeSubmit,
    afterSubmit: afterSubmit
  }
});
