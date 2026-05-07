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
    const rec = record.load({
      type: context.newRecord.type,
      id: context.newRecord.id,
      // isDynamic: true
    })
    try {

      let taxchedule = rec.getText('taxschedule')
      log.debug('taxchedule', taxchedule)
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

      let body = {
        "name": rec.getValue('itemid'),
        // "name": 'Connfigproduct01',
        // "price": rec.getSublistValue({ sublistId: 'price1', fieldId: 'price_1_', line: 0 }) || rec.getValue('custitem_pm_sell_price_avg'), //Price
        "price": 0, //Price
        // "cost": 0,
        "status": rec.getValue('isinactive') ? 0 : 1, // 0 = Inactive, 1 = Active
        // "ah_1_no": rec.getValue('custitem_pm_product_code'),
        // "ah_1_name": rec.getText('custitem_pm_product'),
        // "ah_2_no": rec.getText('custitem_pm_item_susbmodel'),
        // "ah_2_name": rec.getValue('custitem_pm_item_sub_name'),
        // "ah_3_no": rec.getValue('custitem_pm_item_model_category'),
        // "ah_3_name": rec.getText('custitem_pm_item_category'),
        // "ah_4_no": rec.getValue('custitem_pm_item_style_des'),
        // "ah_4_name": rec.getText('custitem_pm_item_style'),

        // Fixed Data
        // "ah_1_no": "589",
        // "ah_1_name": "PRIMA GOLD",
        // "ah_2_no": "590",
        // "ah_2_name": "ทอง24K",
        // "ah_3_no": "670",
        // "ah_3_name": "A",
        // "ah_4_no": "671",
        // "ah_4_name": "0010",

        "article_type": article_type ? article_type : '', //ZFIN = "GOOD", ZGOLD = "GOLD"
        "article_no": rec.getValue('itemid'),
        // "article_no": "Connfigproduct01",
        "barcode": rec.getValue('itemid'), //Generate by DCRM
        // "barcode": 'Connfigproduct01',
        "description": rec.getValue('displayname'), //(NS)Model Name 
        "image_url": image_url, //	IMAGE
        // "additional_images": [
        //   "image_url1", // URL
        //   "image_url2" // URL
        // ], //IMAGE TAG
        // "gold_ratio_excluding_vat": rec.getValue('custitem_pm_gold_ratio'), //" (NS)Gold Exception Ratio Percentage" "80.00%"
        // "gold_type": rec.getText('custitem_pm_product_body_rate'), //(NS)Gold Type
        // "product_brand": rec.getText('custitem_pm_product'), // (NS)Brand
        // "product_model": rec.getText('custitem_pm_item_susbmodel'), // (NS)Model
        // "product_sub_model": rec.getText('custitem_pm_item_category'),
        // "sale_status": rec.getText('custitem_pm_model_status'), // (Ns)Sale Status
        "is_serial": 0,
        // "child_product": childProduct, //Child Product
        // "weight": rec.getValue('weight').toString(), //(NS)Weight
        "custom_attributes": [],
        "collections": [],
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

      let searchApiKeyResult = searchApiKey();
      if (searchApiKeyResult.length) {
        const headers = {
          "API-KEY": searchApiKeyResult[0].api_key,
          "Content-Type": "application/json",
        }
        let endpoint = searchApiKeyResult[0].url + '/product/simple'
        let searchItemResult = searchItem(rec.id)

        let hasinpos = searchItemResult[0]?.pos_external_id

        // let apilogrec = record.create({
        //   type: 'customrecord_pm_api_log',
        //   isDynamic: true
        // })


        if (!hasinpos) {
          // Create Item
          const response = https.post({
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

            // itemrec.setValue('custitem_pm_pos_external_id', detail.product_id)

            // if (detail.child_product.length) {
            //   searchChildProductResult.forEach(function (result) {
            //     let chresFilter = detail.child_product.filter(e => e.barcode == result.barcode)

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
            itemrec.setValue('custitem_pm_pos_external_id', detail.product_id)
            // itemrec.setValue('custitem_pm_has_in_pos', true)
            itemrec.save()
            createLog('Item', 'POST', body, response.body)
          } else {
            log.debug('error', data.message)
            createLog('Item', 'POST', body, response.body)
          }
        } else {
          // Update Item
          body.product_id = searchItemResult[0]?.pos_external_id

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
          log.debug('data', data)
          if (data.result == 1) {
            let detail = data.detail
            let itemrec = record.load({
              type: rec.type,
              id: rec.id,
              isDynamic: true
            })

            // itemrec.setValue('custitem_pm_pos_external_id', detail.product_id)

            // if (detail.child_product.length) {
            //   searchChildProductResult.forEach(function (result) {
            //     let chresFilter = detail.child_product.filter(e => e.barcode == result.barcode)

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

            // itemrec.setValue('custitem_pm_pos_child_external_id', detail.child_product[0].external_id)
            // }
            // itemrec.setValue('custitem_pm_has_in_pos', true)

            itemrec.save()
            createLog('Item', 'PUT', body, response.body)
          } else {
            log.debug('error', data.message)
            createLog('Item', 'PUT', body, response.body)
          }
        }
      }
    } catch (error) {
      log.error('error', error)
    }
  }

  function searchApiKey() {
    try {
      var apikey = search.create({
        type: "customrecord_pm_api_key",
        filters: [],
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

  function searchItem(item) {
    try {
      var discountitemSearchObj = search.create({
        type: "discountitem",
        filters:
          [
            ["type", "anyof", "Discount"],
            "AND",
            ["internalid", "is", item],
          ],
        columns:
          [
            "internalid",
            "custitem_pm_pos_external_id"
          ]
      });

      var results = []
      const pagedData = discountitemSearchObj.runPaged({
        pageSize: 1000
      });


      pagedData.pageRanges.forEach(function (pageRange) {
        const page = pagedData.fetch({ index: pageRange.index });
        page.data.forEach(function (result) {
          results.push({
            internalId: result.getValue('internalid'),
            pos_external_id: result.getValue('custitem_pm_pos_external_id')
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
      rec.setValue('custrecord_pm_api_log_response', response)

      rec.save()
    } catch (error) {
      log.error('createLog error', error)
    }
  }

  return {
    beforeLoad: beforeLoad,
    beforeSubmit: beforeSubmit,
    afterSubmit: afterSubmit
  }
});
