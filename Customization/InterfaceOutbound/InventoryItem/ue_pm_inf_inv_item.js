/**
 *@NApiVersion 2.1
 *@NScriptType UserEventScript
 */
define(['N/record', 'N/file', 'N/runtime', 'N/search', 'N/https'], function (record, file, runtime, search, https) {

  function beforeLoad(context) {
    if (context.type == context.UserEventType.CREATE || context.type == context.UserEventType.COPY) {
      const rec = context.newRecord
      rec.setValue('custitem_pm_pos_external_id', '')
      rec.setValue('custitem_pm_has_in_pos', false)
      rec.setValue('custitem_pm_item_category_item', 'test from script')

      let lineCount = rec.getLineCount({
        sublistId: 'price1'
      })

      log.debug('lineCount', lineCount)

      let a = rec.setSublistValue({
        sublistId: 'price1',
        fieldId: 'price_1_',
        value: 222,
        line: 0
      })
      log.debug('a', a)

      for (let i = 0; i < lineCount; i++) {


        // if (price == 0) {
        rec.setSublistValue({
          sublistId: 'price1',
          fieldId: 'price_1_',
          value: 222,
          line: i
        })

        let price = rec.getSublistValue({
          sublistId: 'price1',
          fieldId: 'price_1_',
          line: i
        })
        log.debug('price', price)
        // }

      }

      // let price1 = rec.getSublistValue({
      //   sublistId: 'price1',
      //   fieldId: 'price_1_',
      //   line: 0
      // })
      // log.debug('price1', price1)

      rec.setSublistValue({
        sublistId: 'price1',
        fieldId: 'price_1_',
        value: 222,
        line: 0
      })

      rec.setSublistValue({
        sublistId: 'price1',
        fieldId: 'price_1_',
        value: 0,
        line: 1
      })

      rec.setSublistValue({
        sublistId: 'price1',
        fieldId: 'price_1_',
        value: 0,
        line: 2
      })




      // let weightunit = rec.getText('weightunit')
      // log.debug('weightunit', weightunit)

    }

    if (context.type == context.UserEventType.CREATE || context.type == context.UserEventType.COPY || context.type == context.UserEventType.EDIT) {
      const rec = context.newRecord

      // rec.setValue('custitem_pm_display_eng', 'test by script')
      try {
        // rec.setValue('weight','123')
        rec.setValue('weightunit', 4)
        let weightunit = rec.getText('weightunit')
        log.debug('weightunit', weightunit)
      } catch (error) {
        log.error('error', error)
      }
    }

  }

  function beforeSubmit(context) {
    log.debug('beforeSubmit', context.type)
    const rec = context.newRecord
    if (context.type == context.UserEventType.CREATE || context.type == context.UserEventType.COPY || context.type == context.UserEventType.EDIT) {
      // rec.setValue('custitem_pm_display_eng', 'test by script')
      try {
        // rec.setValue('weight','123')
        rec.setValue('weightunit', 4)
        let weightunit = rec.getText('weightunit')
        log.debug('weightunit', weightunit)
      } catch (error) {
        log.error('error', error)
      }

      try {
        // Update Price List
        let linepriceperunit = rec.getLineCount({
          sublistId: 'recmachcustrecord_pm_price_per_unit_parent'
        })

        //         custrecord_pm_price_per_unit_class:"8"
        // custrecord_pm_price_per_unit_cogs:"24888.00"
        // custrecord_pm_price_per_unit_enddate:"31/12/3000"
        // custrecord_pm_price_per_unit_kpi:"72500.00"
        // custrecord_pm_price_per_unit_normal:"72500.00"
        // custrecord_pm_price_per_unit_parent:"24232"
        // custrecord_pm_price_per_unit_profit:"65.67%"
        // custrecord_pm_price_per_unit_stardate:"16/02/2015"
        // id:"2862"
        // owner:"5"
        // rec1140seqnum:"1"
        // version:"0"
        let searchItemResult = searchItem(rec.id)

        let submodel = searchItemResult[0].submodel
        let category = searchItemResult[0].category

        let searchClassItemResult = searchClassItem(submodel, category)

        for (let i = 0; i < linepriceperunit; i++) {
          // rec.selectLine({
          //   sublistId: 'recmachcustrecord_pm_price_per_unit_parent',
          //   line: i
          // })
          let itemclass = rec.getSublistValue({
            sublistId: 'recmachcustrecord_pm_price_per_unit_parent',
            fieldId: 'custrecord_pm_price_per_unit_class',
            line: i
          })

          log.debug('itemclass', itemclass)

          if (!itemclass && searchClassItemResult.length > 0) {
            let normal = parseFloat(rec.getSublistValue({
              sublistId: 'recmachcustrecord_pm_price_per_unit_parent',
              fieldId: 'custrecord_pm_price_per_unit_normal',
              line: i
            }))

            let avegCogs = parseFloat(rec.getSublistValue({
              sublistId: 'recmachcustrecord_pm_price_per_unit_parent',
              fieldId: 'custrecord_pm_price_per_unit_cogs',
              line: i
            }))

            let gp = 0

            // Cal GP Markup
            if (normal) {
              gp = 100 - ((avegCogs || 0) / normal * 100)
            }
            rec.setSublistValue({
              sublistId: 'recmachcustrecord_pm_price_per_unit_parent',
              fieldId: 'custrecord_pm_price_per_unit_profit',
              value: gp.toFixed(2),
              line: i
            })

            // compare price in between low and high price
            for (let e of searchClassItemResult) {
              if (normal >= e.lowPrice && normal <= e.highPrice) {
                rec.setSublistValue({
                  sublistId: 'recmachcustrecord_pm_price_per_unit_parent',
                  fieldId: 'custrecord_pm_price_per_unit_class',
                  value: e.class,
                  line: i
                })
                break
              }
            }
          }
        }

      } catch (error) {
        log.error('error price per unit', error)
      }

      try {
        //Update Current Price per gram
        let pricetype = rec.getValue('custitem_pm_pricetype')

        if (pricetype == 2) {// Per Gram 
          let submodel = rec.getValue('custitem_pm_item_susbmodel')
          let category = rec.getValue('custitem_pm_item_category')

          let searchPricePergramResult = searchPricePergram(submodel, category)
          log.debug('searchPricePergramResult', searchPricePergramResult)
          if (searchPricePergramResult.length > 0) {
            // get latest price per gram
            rec.setValue('custitem_pm_gram_now', searchPricePergramResult[0].normal)
            rec.setValue('custitem_pm_gram_now_kpi', searchPricePergramResult[0].kpi)

            let weight = parseFloat(rec.getValue('weight'))

            if (weight) {
              let sellpriceavg = weight * parseFloat(searchPricePergramResult[0].normal)
              rec.setValue('custitem_pm_sell_price_avg', sellpriceavg.toFixed(2))
            }
          }
          // else {
          //   rec.setValue('custitem_pm_gram_now', null)
          //   rec.setValue('custitem_pm_gram_now_kpi', null)
          //   rec.setValue('custitem_pm_sell_price_avg', null)
          // }
        }


      } catch (error) {
        log.error('update price error', error)
      }

      try {
        // Update Class Item
        let searchItemResult = searchItem(rec.id)

        let submodel = searchItemResult[0].submodel
        let category = searchItemResult[0].category

        let searchClassItemResult = searchClassItem(submodel, category)
        let classitem = rec.getValue('custitem_pm_class_item')

        let pricetype = rec.getText('custitem_pm_pricetype')
        let normal = parseFloat(rec.getValue('custitem_pm_sell_price_avg'))
        if (pricetype == 'Per Gram') {
          let weight = parseFloat(rec.getValue('weight'))
          // normal = normal / weight
        }

        // if (searchClassItemResult.length > 0 && !classitem) {
        if (searchClassItemResult.length) {
          // compare price in between low and high price
          for (let e of searchClassItemResult) {
            log.debug('compare price', `normal: ${normal}, lowPrice: ${e.lowPrice}, highPrice: ${e.highPrice}`)
            if (normal >= e.lowPrice && normal <= e.highPrice) {
              log.debug('set class item', e.class)
              rec.setValue('custitem_pm_class_item', e.class)
              break
            }
          }
        }

      } catch (error) {
        log.error('error set class item', error)
      }

      try {
        // Update GP Markup Avg
        let pricetype = rec.getText('custitem_pm_pricetype')
        let normal = parseFloat(rec.getValue('custitem_pm_sell_price_avg')) || 0
        let avegCogs = parseFloat(rec.getValue('custitem_pm_item_cogs_avg')) || 0

        let gp = 0
        // Cal GP Markup
        if (pricetype == 'Per Gram' && normal) {
          gp = 100 - ((avegCogs || 0) / normal * 100)
          rec.setValue('custitem_pm_gp_markup_avg', gp)
        }
      } catch (error) {
        log.error('error set gp markup avg', error)
      }
    }
  }

  function afterSubmit(context) {
    const rec = record.load({
      type: context.newRecord.type,
      id: context.newRecord.id,
      isDynamic: true
    })
    try {

      let is_serial = rec.getValue('baserecordtype') == 'serializedinventoryitem' ? 1 : 0

      log.debug('usage first', runtime.getCurrentScript().getRemainingUsage())

      let val = {
        // Main Fields
        id: rec.id,
        product_code: rec.getValue('itemid'),
        name: rec.getValue('displayname'),
        product_line: rec.getText('custitem_pm_product'),
        product_line_code: rec.getValue('custitem_pm_product_code'),
        product_type_code: rec.getText('custitem_pm_item_susbmodel'),
        product_type: rec.getValue('custitem_pm_item_sub_name'),
        product_category: rec.getText('custitem_pm_item_category'),
        product_category_code: rec.getValue('custitem_pm_item_model_category'),
        style: rec.getText('custitem_pm_item_style'),
        style_code: rec.getValue('custitem_pm_item_style_des'),
        product_body: rec.getText('custitem_pm_product_body'),
        gold_type: rec.getText('custitem_pm_product_body_gold'),
        item_category: rec.getText('custitem_pm_item_cat_all'),
        is_master_code: rec.getValue('custitem_pm_master_code') ? 'Yes' : 'No',
        description: rec.getValue('custitem_pm_item_model_des'),

        // UOM Fields
        unit_type: rec.getText('unitstype'),
        stock_unit_type: rec.getText('stockunit'),
        purchase_unit_type: rec.getText('purchaseunit'),
        sale_unit_type: rec.getText('saleunit'),

        // Product Detail
        gender: rec.getText('custitem_pm_gender_format'),
        gender_code: rec.getValue('custitem_pm_gender_code'),
        inspiration: rec.getText('custitem_pm_inspire_code'),
        inspiration_code: rec.getValue('custitem_pm_inspire_code'),
        collection_code: rec.getText('custitem_pm_collection_code'),
        collection_detail: rec.getValue('custitem_pm_collection_detail'),
        collection_name: rec.getText('custitem_pm_collection_name'),
        collection_name_description: rec.getValue('custitem_pm_collection_name_des'),
        size: rec.getValue('custitem_pm_standard_size'),
        dimension: rec.getValue('custitem_pm_size3D'),
        is_active: rec.getText('custitem_pm_model_status'),
        is_active_intitial: rec.getText('custitem_pm_model_status_inital'),
        has_carat_diamond: rec.getValue('custitem_pm_diamond_carat') ? 'Yes' : 'No',
        has_certificate: rec.getValue('custitem_pm_item_cer') ? 'Yes' : 'No',
        allow_branch_to_palce_order_form: rec.getValue('custitem_pm_allow') ? 'Yes' : 'No',
        birthday: rec.getText('custitem_pm_birthday'),
        age: rec.getValue('custitem_pm_item_age'),
        "item-collection_name": rec.getValue('custitem_pm_item_collection'),
        custitem_pm_model_note: rec.getValue('custitem_pm_model_note'),

        // Gold Ratio
        total_average_weight: rec.getValue('weight'),
        connector_type: rec.getText('custitem_pm_joint_type'),
        connector_weight: rec.getValue('custitem_pm_joint_weight'),
        gold_ratio_excluding_vat: rec.getValue('custitem_pm_gold_ratio'),

        // Interface Fields
        update_at: rec.getValue('custitem_pm_last_interface'),

        // Image Fields
        tag_image_url: rec.getValue('custitem_pm_image'),
        model_image_url: rec.getValue('storedisplayimage'),

        // System Information
        is_active: rec.getValue('isinactive'),

        // Account Field
        cogsaccount: rec.getValue('cogsaccount'),
        custitem_pm_revenue_item: rec.getValue('custitem_pm_revenue_item'),
        taxschedule: rec.getText('taxschedule'),

        // Price Detail
        price_calculation_type: rec.getText('custitem_pm_pricetype'),
        custitem_pm_rate_buy: rec.getText('custitem_pm_rate_buy'),
        custitem_pm_rate_deduction: rec.getText('custitem_pm_rate_deduction'),
        custitem_pm_gp_markup_avg: rec.getValue('custitem_pm_gp_markup_avg'),
        custitem_pm_class_item: rec.getText('custitem_pm_class_item'),
        custitem_pm_sell_price_avg: rec.getValue('custitem_pm_sell_price_avg'),
        custitem_pm_item_cogs_avg: rec.getValue('custitem_pm_item_cogs_avg'),
      }

      let taxchedule = rec.getText('taxschedule')
      // let article_type = ''
      let article_type = rec.getText('custitem_pm_pos_z')

      // if (taxchedule == 'GOODS') {
      //   article_type = 'ZFIN'
      // } else if (taxchedule == 'GOLD') {
      //   article_type = 'ZGOLD'
      // }

      // let item_category = rec.getText('custitem_pm_item_category_item')

      // if (item_category == 'DISPLAY' || item_category == 'STATIONERY' || item_category == 'SAMPLE' || item_category == 'PREMIUM' || item_category == 'GIFT') {
      //   article_type = 'ZSAM'
      // }

      // let product_code = rec.getText('custitem_pm_product')

      // if (product_code == 'PACKAGING') {
      //   article_type = 'ZSAM'
      // }

      let url = `https://${runtime.accountId.replace('_', '-')}.app.netsuite.com`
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
      let getSimilarItemsFromCustomRecordResult = getSimilarItemsFromCustomRecord(rec.id);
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
        // let endpoint = searchApiKeyResult[0].url + '/product/config'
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
            body.product_id = rec.getValue('custitem_pm_pos_external_id')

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
      log.error('error', error)
    }


    try {
      if (context.type == context.UserEventType.COPY) {

        let lineCount = rec.getLineCount({
          sublistId: 'price1'
        })

        for (let i = 0; i < lineCount; i++) {
          rec.selectLine({
            sublistId: 'price1',
            line: i
          })

          rec.setCurrentSublistValue({
            sublistId: 'price1',
            fieldId: 'price_1_',
            value: ''
          })

          let price = rec.getCurrentSublistValue({
            sublistId: 'price1',
            fieldId: 'price_1_'
          })
          log.debug('price', price)

          rec.commitLine({
            sublistId: 'price1'
          })
        }
        rec.save()
      }
    } catch (error) {
      log.error('CREATE/COPY error', error)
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
            "itemid",
            "custitem_pm_item_susbmodel",
            "custitem_pm_item_category"
          ]
      });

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
            itemid: result.getValue('itemid'),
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

  function searchClassItem(submodel, category) {
    try {
      var customrecord_pm_item_classSearchObj = search.create({
        type: "customrecord_pm_item_class",
        filters:
          [
            ["custrecord_pm_class_item_sub_model", "anyof", submodel],
            "AND",
            ["custrecord_pm_class_item_category", "anyof", category]
          ],
        columns:
          [
            "custrecord_pm_class_item_sub_model",
            "custrecord_pm_class_item_category",
            search.createColumn({
              name: "custrecord_pm_class_info_class",
              join: "CUSTRECORD_PM_CLASS_INFO_PARENT"
            }),
            search.createColumn({
              name: "custrecord_pm_class_info_low_price",
              join: "CUSTRECORD_PM_CLASS_INFO_PARENT"
            }),
            search.createColumn({
              name: "custrecord_pm_class_info_high_price",
              join: "CUSTRECORD_PM_CLASS_INFO_PARENT"
            })
          ]
      })

      var results = []
      var val = []
      var i = 0
      // var resultSet = transactionSearchObj.run();
      const pagedData = customrecord_pm_item_classSearchObj.runPaged({
        pageSize: 1000
      });


      pagedData.pageRanges.forEach(function (pageRange) {
        const page = pagedData.fetch({ index: pageRange.index });
        page.data.forEach(function (result) {
          results.push({
            submodel: result.getValue('custrecord_pm_class_item_sub_model'),
            category: result.getValue('custrecord_pm_class_item_category'),
            class: result.getValue({
              name: 'custrecord_pm_class_info_class',
              join: 'CUSTRECORD_PM_CLASS_INFO_PARENT'
            }),
            lowPrice: parseFloat(result.getValue({
              name: 'custrecord_pm_class_info_low_price',
              join: 'CUSTRECORD_PM_CLASS_INFO_PARENT'
            })),
            highPrice: parseFloat(result.getValue({
              name: 'custrecord_pm_class_info_high_price',
              join: 'CUSTRECORD_PM_CLASS_INFO_PARENT'
            }))
          })
        });
      });

      return results;
    } catch (error) {
      log.debug('searchItembuSubAndCat error', error)
      return []
    }
  }

  function searchPricePergram(submodel, category) {
    try {
      var customrecord_pm_price_per_gram_lineSearchObj = search.create({
        type: "customrecord_pm_price_per_gram_line",
        filters:
          [
            ["custrecord_pm_price_g_cat", "anyof", category],
            "AND",
            ["custrecord_pm_price_g_sub_model", "anyof", submodel],
            "AND",
            ["custrecord_pm_price_g_strartdate", "before", "today"]
          ],
        columns:
          [
            "internalid",
            "custrecord_pm_price_g_sub_model",
            "custrecord_pm_price_g_cat",
            search.createColumn({
              name: "custrecord_pm_price_g_strartdate",
              label: "Start Date",
              sort: search.Sort.DESC
            }),
            "custrecord_pm_price_g_enddate",
            "custrecord_pm_price_g_normal",
            "custrecord_pm_price_g_normal_bef_7",
            "custrecord_pm_price_g_kpi",
            "custrecord_pm_price_g_last_inf"
          ]
      })

      var results = []
      var val = []
      var i = 0
      // var resultSet = transactionSearchObj.run();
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
            startdate: result.getValue('custrecord_pm_price_g_strartdate'),
            enddate: result.getValue('custrecord_pm_price_g_enddate'),
            normal: result.getValue('custrecord_pm_price_g_normal'),
            normalbef7: result.getValue('custrecord_pm_price_g_normal_bef_7'),
            kpi: result.getValue('custrecord_pm_price_g_kpi'),
            lastinf: result.getValue('custrecord_pm_price_g_last_inf')
          })
        });
      });

      return results;
    } catch (error) {
      log.debug('searchItembuSubAndCat error', error)
      return []
    }
  }

  return {
    beforeLoad: beforeLoad,
    beforeSubmit: beforeSubmit,
    afterSubmit: afterSubmit
  }
});
