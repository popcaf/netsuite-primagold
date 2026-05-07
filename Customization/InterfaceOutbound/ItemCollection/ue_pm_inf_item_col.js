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
      // let searchItemCollectionResult = searchItemCollection(rec.id);
      // let val = []

      // searchItemCollectionResult.forEach(result => {
      //   val.push({
      //     id: rec.id,
      //     name: result.name,
      //     is_inactive: result.isInactive,
      //     description: result.description,
      //     product_code: result.item,
      //   })
      // })

      // log.debug('val', val)

      let searchApiKeyResult = searchApiKey();
      log.debug('searchApiKeyResult', searchApiKeyResult)

      if (searchApiKeyResult.length) {
        const headers = {
          "API-KEY": searchApiKeyResult[0].api_key,
          "Content-Type": "application/json",
        }

        let products = []

        let url = searchApiKeyResult[0].url + '/product/collection'
        let body = {
          // "id": rec.id.toString(), //(NS) INTERNAL ID
          "code": rec.id.toString(),//(NS) INTERNAL ID
          "name": rec.getValue('name'), //(NS) Name
          "description": rec.getValue('description'), //Description
          "external_id": rec.id.toString() //INTERNAL ID
        }

        let searchCollectionItemResult = searchCollection(rec.id);
        // log.debug('searchCollectionItemResult', searchCollectionItemResult)
        if (searchCollectionItemResult.length) {
          searchCollectionItemResult.forEach(result => {
            products.push(result.itemcode)
          })
        }
        if (products.length) {
          body.products = products
        }

        log.debug('body', body)

        if (context.type == context.UserEventType.CREATE) {
          const response = https.post({
            url: url,
            body: JSON.stringify(body),
            headers: headers
          })

          let responseBody = JSON.parse(response.body)
          createLog('Item Collection', 'POST', body, response.body)

          if (responseBody.result == 1) {
            // let searchCollectionResult = searchCollection(rec.id);
            // triggerItem(searchCollectionResult)

            // searchCollectionResult.forEach(result => {
            //   let itemrec = record.load({
            //     type: 'inventoryitem',
            //     id: result.itemid,
            //     isDynamic: true
            //   });
            //   itemrec.save()
            // })
          } else {
            log.debug('responseBody', responseBody)
          }

        } else if (context.type == context.UserEventType.EDIT) {
          // body.id = rec.id.toString()
          const response = https.put({
            url: url,
            body: JSON.stringify(body),
            headers: headers
          })

          let responseBody = JSON.parse(response.body)
          createLog('Item Collection', 'PUT', body, response.body)

          if (responseBody.result == 1) {
            log.debug('rec.id edit', rec.id)
            // let searchCollectionResult = searchCollection(rec.id);
            // triggerItem(searchCollectionResult)

            // searchCollectionResult.forEach(result => {
            //   let itemrec = record.load({
            //     type: 'inventoryitem',
            //     id: result.itemid,
            //     isDynamic: true,
            //   });
            //   let id = itemrec.save()
            // })
          }
        }
      }

      log.debug('usage Limit', runtime.getCurrentScript().getRemainingUsage())

    } catch (error) {
      log.error('error', error);
    }
  }

  function searchItemCollection(id) {
    try {
      var itemcollectionSearchObj = search.create({
        type: "itemcollection",
        filters:
          [
            ["internalid", "anyof", id]
          ],
        columns:
          [
            "internalid",
            "name",
            "isinactive",
            "description",
            search.createColumn({
              name: "internalid",
              join: "item"
            }),
            search.createColumn({
              name: "itemid",
              join: "item"
            }),
            search.createColumn({
              name: "type",
              join: "item"
            }),
            search.createColumn({
              name: "custitem_pm_item_collection",
              join: "item"
            })
          ]
      });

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
            isInactive: result.getValue('isinactive'),
            description: result.getValue('description'),
            item: result.getValue({
              name: "itemid",
              join: "item"
            }),
            type: result.getValue({
              name: 'type',
              join: 'item'
            }),
            type_text: result.getText({
              name: 'type',
              join: 'item'
            }),
            item_collection: result.getValue({
              name: 'custitem_pm_item_collection',
              join: 'item'
            })
          })
        });
      });

      return results;
    } catch (error) {
      log.debug('searchPricePerUnitStatus error', error)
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

  function getSuiteletUrl(suitelet, params) {
    let output = url.resolveScript({
      scriptId: suitelet.scriptId,
      deploymentId: suitelet.deploymentId,
      // returnExternalUrl: true,
      params: params
    })
    return output
  }

  function searchCollection(id) {
    try {
      log.debug('id', id)
      var itemcollectionSearchObj = search.create({
        type: "itemcollection",
        filters:
          [
            ["internalid", "anyof", id]
          ],
        columns:
          [
            "name",
            "description",
            "type",
            search.createColumn({
              name: "internalid",
              join: "item"
            }),
            search.createColumn({
              name: "itemid",
              join: "item"
            }),
            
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
            name: result.getValue('name'),
            description: result.getValue('description'),
            type: result.getValue("type"),
            itemid: result.getValue({
              name: "internalid",
              join: "item"
            }),
            itemcode: result.getValue({
              name: "itemid",
              join: "item"
            })
          })
        });
      });

      return results;
    } catch (error) {
      log.debug('searchCollection error', error)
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

  function triggerItem(collection) {
    try {
      let searchCollectionItemResult = searchCollectionItem(collection.map(item => item.itemid));
      let searchChildProductResults = searchChildProduct(collection.map(item => item.itemid), [], [])
      log.debug('searchCollectionItemResult', searchCollectionItemResult)
      log.debug('searchChildProductResults', searchChildProductResults)
      collection.forEach(result => {
        const rec = record.load({
          type: 'inventoryitem',
          id: result.itemid,
          isDynamic: true
        })
        let is_serial = rec.getValue('baserecordtype') == 'serializedinventoryitem' ? 1 : 0


        let taxchedule = rec.getText('taxschedule')
        let article_type = ''
        if (taxchedule == 'GOODS') {
          article_type = 'ZFIN'
        } else if (taxchedule == 'GOLD') {
          article_type = 'ZGOLD'
        }

        let url = `https://${runtime.accountId}.app.netsuite.com`
        let image = rec.getValue('custitem_pm_item_image')
        log.debug('image', image)

        let image_url = ''
        if (image) {
          image_url = url + file.load({
            id: image
          }).url
        }

        let collection = []
        collection = searchCollectionItemResult.filter(item => item.itemid == result.itemid).map(item => item.internalId)
        let childProduct = []
        let searchChildProductResult = []
        searchChildProductResult = searchChildProductResults.filter(item => item.itemid == result.itemid)
        if (searchChildProductResult.length) {
          searchChildProductResult.forEach(function (result) {
            childProduct.push({
              "external_id": result.eid,
              "barcode": result.barcode,
              "price": result.price,
              "attribute": [
                {
                  "attribute_code": "SIZE",
                  "attribute_name": "size/ไซส์",
                  "attribute_value": result.size
                },
                {
                  "attribute_code": "COLOR",
                  "attribute_name": "สี",
                  "attribute_value": result.color
                },
              ]
            })
          })
        }

        let body = {
          "name": rec.getValue('itemid'),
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
              "value": rec.getValue('custitem_pm_standard_size')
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
            }
          ],
          "collections": collection,
          // "relate_product": similar,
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

            if (data.result == 1) {
              let detail = data.detail
              let itemrec = record.load({
                type: rec.type,
                id: rec.id,
                isDynamic: true
              })

              itemrec.setValue('custitem_pm_pos_external_id', detail.custom_object.product_id)

              // if (detail.config.child_product.length) {
              //   searchChildProductResult.forEach(function (result) {
              //     let chresFilter = detail.config.child_product.filter(e => e.barcode == result.barcode)

              //     if (chresFilter.length) {
              //       let childrec = record.submitFields({
              //         type: 'customrecord_pm_child_product',
              //         id: result.internalId,
              //         values: {
              //           custrecord_pm_child_product_eid: chresFilter[0].external_id
              //         }
              //       })
              //     }
              //   })

              //   // itemrec.setValue('custitem_pm_pos_child_external_id', detail.child_product[0].external_id)
              // }

              // if (detail.custom_object.custom_object.length) {
              //   try {
              //     log.debug('detail.custom_object.custom_object', detail.custom_object.custom_object)
              //     let filterGem = detail.custom_object.custom_object.filter(e => e.custom_object_name == 'Gem')
              //     if (filterGem.length) {
              //       let count = 0
              //       searchGemInfomationResult.forEach(function (result, i) {
              //         if (!result.exid) {
              //           if (filterGem.length) {
              //             let gemrec = record.submitFields({
              //               type: 'customrecord_pm_gem_info',
              //               id: result.internalId,
              //               values: {
              //                 custrecord_pm_gem_pos_ex_id: filterGem[count].answer_id
              //               }
              //             })
              //             count++
              //           }
              //         }
              //       })
              //     }
              //   } catch (error) {
              //     log.error('error', error)
              //   }
              // }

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
            body.product_id = rec.getValue('custitem_pm_pos_external_id')

            // let poschexid = rec.getValue('custitem_pm_pos_child_external_id')
            // if (poschexid) {
            //   body.child_product[0].external_id = poschexid
            // }
            // log.debug('body', body)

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
              //           custrecord_pm_gem_last_inf: new Date()
              //         }
              //       })
              //     }
              //   })

              // itemrec.setValue('custitem_pm_pos_child_external_id', detail.child_product[0].external_id)
              // }


              // if (detail.custom_object.custom_object.length) {
              //   try {
              //     log.debug('detail.custom_object.custom_object', detail.custom_object.custom_object)
              //     let filterGem = detail.custom_object.custom_object.filter(e => e.custom_object_name == 'Gem')
              //     if (filterGem.length) {
              //       let count = 0
              //       searchGemInfomationResult.forEach(function (result, i) {
              //         if (!result.exid) {
              //           if (filterGem.length) {
              //             let gemrec = record.submitFields({
              //               type: 'customrecord_pm_gem_info',
              //               id: result.internalId,
              //               values: {
              //                 custrecord_pm_gem_pos_ex_id: filterGem[count].answer_id,
              //                 custrecord_pm_gem_last_inf: new Date()
              //               }
              //             })
              //             count++
              //           }
              //         }
              //       })
              //     }
              //   } catch (error) {
              //     log.error('error', error)
              //   }
              // }





              itemrec.setValue('custitem_pm_last_interface', new Date())
              itemrec.save()
              createLog('Item', 'PUT', body, response.body)
            } else {
              log.debug('error', data.message)
              createLog('Item', 'PUT', body, response.body)
            }
          }
        }
      })
    } catch (error) {
      log.error('triggerItem error', error)
    }
  }

  function searchCollectionItem(item) {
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
            "type",
            search.createColumn({
              name: "internalid",
              join: "item"
            }),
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
            itemid: result.getValue({
              name: "internalid",
              join: "item"
            }),
          })
        });
      });

      return results;
    } catch (error) {
      log.debug('searchCollection error', error)
      return []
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
            itemid: result.getValue('custrecord_pm_child_product_item'),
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

  return {
    // beforeLoad: beforeLoad,
    // beforeSubmit: beforeSubmit,
    afterSubmit: afterSubmit
  }
});
