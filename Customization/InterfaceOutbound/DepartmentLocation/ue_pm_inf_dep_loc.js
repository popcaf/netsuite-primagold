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
      isDynamic: true
    })

    try {
      let parent = rec.getValue('parent')
      if (parent) return
      transferData(rec, "คลังพร้อมขาย", context, rec, 'parent')

      let allChild = []
      let branchGP = rec.getValue('custrecord_pm_loc_branch_gp')
      let branchRep = rec.getValue('custrecord_pm_loc_branch_repair')
      let branchBuyBack = rec.getValue('custrecord_pm_loc_branch_buyback')

      if (branchGP) {
        allChild.push({
          id: branchGP,
          stock: 'คลังสินค้าตั้งยอด'
        })
      }

      if (branchRep) {
        allChild.push({
          id: branchRep,
          // stock: 'คลังสินค้าส่งซ่อม'
          stock: 'คลังสินค้าลูกค้าส่งซ่อม'
        })
      }

      if (branchBuyBack) {
        // allChild.push({
        //   id: branchBuyBack,
        //   stock: 'คลังสินค้ารอส่งคืนลูกค้า'
        // })
        allChild.push({
          id: branchBuyBack,
          stock: 'สินค้ารับซื้อคืน'
        })
      }

      log.debug('allChild', allChild)
      if (allChild.length) {
        allChild.forEach(function (child) {
          let childRec = record.load({
            type: context.newRecord.type,
            id: child.id,
            isDynamic: true
          })
          transferData(childRec, child.stock, context, rec, 'child')
        })
      }

    } catch (error) {
      log.error('error', error)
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

  function searchCustomerAddress(id) {
    try {
      var customerSearchObj = search.create({
        type: "customer",
        filters:
          [
            ["isdefaultbilling", "is", "T"],
            "AND",
            ["internalid", "is", id]
          ],
        columns:
          [
            search.createColumn({ //
              name: "custrecord_inpth_address_alley",
              join: "Address"
            }),
            search.createColumn({ //
              name: "custrecord_inpth_address_building",
              join: "Address"
            }),
            search.createColumn({ //
              name: "custrecord_inpth_address_floor",
              join: "Address"
            }),

            search.createColumn({ // Address Number
              name: "custrecord_inpth_address_number",
              join: "Address"
            }),
            search.createColumn({ //
              name: "custrecord_inpth_address_road",
              join: "Address"
            }),
            search.createColumn({ //
              name: "custrecord_inpth_address_room",
              join: "Address"
            }),
            search.createColumn({ //
              name: "custrecord_inpth_address_unit",
              join: "Address"
            }),
            search.createColumn({ //
              name: "custrecord_inpth_address_village",
              join: "Address"
            }),
            search.createColumn({ //
              name: "custrecord_inpth_address_village_no",
              join: "Address"
            }),
            search.createColumn({ //
              name: "address2",
              join: "Address"
            }),
            search.createColumn({ //
              name: "city",
              join: "Address"
            }),

            search.createColumn({ //
              name: "custrecord_inpth_address_province",
              join: "Address"
            }),
            search.createColumn({ //
              name: "zipcode",
              join: "Address"
            })
          ]
      });

      var results = []
      const pagedData = customerSearchObj.runPaged({
        pageSize: 1000
      });


      pagedData.pageRanges.forEach(function (pageRange) {
        const page = pagedData.fetch({ index: pageRange.index });
        page.data.forEach(function (result) {
          results.push({
            number: result.getValue({ name: 'custrecord_inpth_address_number', join: 'Address' }),
            room: result.getValue({ name: 'custrecord_inpth_address_room', join: 'Address' }),
            unit: result.getValue({ name: 'custrecord_inpth_address_unit', join: 'Address' }),
            floor: result.getValue({ name: 'custrecord_inpth_address_floor', join: 'Address' }),
            building: result.getValue({ name: 'custrecord_inpth_address_building', join: 'Address' }),
            village: result.getValue({ name: 'custrecord_inpth_address_village', join: 'Address' }),
            alley: result.getValue({ name: 'custrecord_inpth_address_alley', join: 'Address' }),
            village_no: result.getValue({ name: 'custrecord_inpth_address_village_no', join: 'Address' }),
            road: result.getValue({ name: 'custrecord_inpth_address_road', join: 'Address' }),
            subdistrict: result.getValue({ name: 'address2', join: 'Address' }),
            district: result.getValue({ name: 'city', join: 'Address' }),
            province: result.getValue({ name: 'custrecord_inpth_address_province', join: 'Address' }),
            zipcode: result.getValue({ name: 'zipcode', join: 'Address' })
          })
        });
      });

      return results;
    } catch (error) {
      log.debug('apikey error', error)
      return []
    }
  }

  function transferData(rec, stock, context, currec, type) {
    let val = {
      id: rec.id,
      branch_name_th: rec.getValue('name'),
      branch_code: rec.getValue('custrecord_pm_branch_code'),
      branch_name_en: rec.getValue('custrecord_pm_loc_name_eng'),
      open_time: rec.getText('custrecord_pm_open_t'),
      close_time: rec.getText('custrecord_pm_close_t'),
      branch_group: rec.getValue('custrecord_pm_branch_group'),
      parent_department_location: rec.getValue('parent'),
      is_active: rec.getValue('isinactive'),
      location_type: rec.getValue('locationtype'),
      timezone: rec.getValue('timezone'),
      latitude: rec.getValue('latitude'),
      longtitude: rec.getValue('longtitude'),
      short_name: rec.getValue('tranprefix'),
      transaction_no_prefix: rec.getValue('traninternalprefix'),
      default_allocation_priority: rec.getValue('defaultallocationpriority'),
      make_inventory_available: rec.getValue('makeinventoryavailable'),
      brand: rec.getValue('custrecord_pm_brand_loc'),
      Channel: rec.getValue('custrecord_pm_channel_loc'),
      tax_branch_number: rec.getValue('custrecord_pm_taxbranch_loc'),
      store_class: rec.getValue('custrecord_pm_store_type_class'),
      antuque_dealer_registration_no: rec.getValue('custrecord_pm_dealer_number'),
    }

    // Address
    // Main address Sub record
    let subrec = rec.getSubrecord({
      fieldId: 'mainaddress'
    });

    let id = subrec.getValue('id')
    let addressee = subrec.getValue('addressee')
    let phone = subrec.getValue('addrphone')
    let no = subrec.getValue('custrecord_inpth_address_number')
    let room = subrec.getValue('custrecord_inpth_address_room')
    let unit = subrec.getValue('custrecord_inpth_address_unit')
    let floor = subrec.getValue('custrecord_inpth_address_floor')
    let building = subrec.getValue('custrecord_inpth_address_building')
    let vilage = subrec.getValue('custrecord_inpth_address_village')
    let alley = subrec.getValue('custrecord_inpth_address_alley')
    let vilage_no = subrec.getValue('custrecord_inpth_address_village_no')
    let road = subrec.getValue('custrecord_inpth_address_road')
    let subdistrict = subrec.getValue('addr2')
    let district = subrec.getValue('city')
    let province = subrec.getValue('custrecord_inpth_address_province')
    let zipcode = subrec.getValue('zip')
    let country = subrec.getText('country')

    let address = {
      // Address
      id: id,
      addressee: addressee,
      phone: phone,
      no: no,
      room: room,
      unit: unit,
      floor: floor,
      building: building,
      vilage: vilage,
      alley: alley,
      vilage_no: vilage_no,
      road: road,
      subdistrict: subdistrict,
      district: district,
      province: province,
      zipcode: zipcode,
      country: country
    }

    let fullAddress = ''
    fullAddress += address.no ? address.no + ' ' : ''
    fullAddress += address.room ? address.room + ' ' : ''
    fullAddress += address.unit ? address.unit + ' ' : ''
    fullAddress += address.floor ? address.floor + ' ' : ''
    fullAddress += address.building ? address.building + ' ' : ''
    fullAddress += address.vilage ? address.vilage + ' ' : ''
    fullAddress += address.vilage_no ? address.vilage_no + ' ' : ''
    fullAddress += address.alley ? address.alley + ' ' : ''
    fullAddress += address.road ? address.road + ' ' : ''

    //trim last space
    fullAddress = fullAddress.trim()
    // Zone of Area
    // let branchGroup = rec.getValue('custrecord_pm_branch_group')

    // let zonerec = record.load({
    //   type: 'customrecord_pm_zone_area',
    //   id: branchGroup
    // })

    // let group_name = zonerec.getValue('name')
    // let group_manager_name = zonerec.getValue('custrecord_pm_area_mg')
    // let group_description = zonerec.getValue('custrecord_pm_des')
    // let is_inactive = zonerec.getValue('isinactive')

    // let zone = {
    //   group_name: group_name,
    //   group_manager_name: group_manager_name,
    //   group_description: group_description,
    //   is_inactive: is_inactive
    // }

    log.debug('val', val)
    log.debug('address', address)
    let brand = rec.getText('custrecord_pm_brand_loc')
    let brandName = brand == 'MERII' ? 'MERII' : 'PRIMA'

    let style = rec.getText('custrecord_pm_loc_store_style')


    let body = {
      // "is_main":0,
      // "email": "admin01@primagold.com",
      // "branch_name_th": "เซ็นทรัล - ซิตี้บางนา(Shop)",
      // "branch_name_en": "Central Bangna(Shop",
      // "branch_type_name": rec.getText('custrecord_pm_channel_loc'), // 1 = Consignment, 2 = Shop, 3 = Other
      "branch_channel": rec.getText('custrecord_pm_channel_loc'), // 
      "branch_sell_type": rec.getText('custrecord_pm_branch_sell_type'), // 
      // "branch_type_name": rec.getText('custrecord_pm_loc_store_style'), // 1 = Consignment, 2 = Shop, 3 = Other
      "branch_name_th": rec.getValue('custrecord_pm_loc_name'),
      "branch_name_en": rec.getValue('custrecord_pm_loc_name_eng'),
      "branch_group_name": rec.getText('custrecord_pm_loc_store_group'),
      "short_name": rec.getValue('name'),
      "active": rec.getValue('isinactive') ? 0 : 1,
      "store_code": rec.getValue('custrecord_pm_branch_code'),
      "plant_id": rec.getValue('custrecord_pm_branch_code'),

      "branch_region_name": rec.getText('custrecord_pm_loc_region'),
      "branch_zone_name": rec.getText('custrecord_pm_branch_group'),
      // "plant_ref_number": rec.getValue('custrecord_pm_loc_vendor_id'),
      // "telephone": taxBranchRec.getValue('custrecord_inpth_tel'),
      "open_day": "",
      "open_time": rec.getText('custrecord_pm_open_t') || null,
      "close_time": rec.getText('custrecord_pm_close_t') || null,
      "address": fullAddress,
      "subdistrict": subdistrict,
      "district": district,
      "province": province,
      "zip_code": zipcode,
      "latitude": rec.getValue('latitude'),
      "longitude": rec.getValue('longitude'),
      // "tax_payer_number": taxBranchRec.getValue('custrecord_inpth_taxid'),
      "brand": brandName,// "PRIMA" = @primagold.com , "MERII" = @merii.com, "NONE" = @primagold.com
      "shop_code": rec.getValue('custrecord_pm_vendor_id'),
      "buyer_number": rec.getValue('custrecord_pm_dealer_number'),
      "branch_tier": rec.getText('custrecord_pm_store_type_class'),
      "branch_style": rec.getText('custrecord_pm_loc_store_style'), // 1 = Consignment, 2 = Shop, 3 = Other
      // "branch_invoice_tax": {
      //   "branch_register_number": taxBranchRec.getValue('custrecord_inpth_taxid'), // 
      //   "tax_payer_number": taxBranchRec.getValue('custrecord_inpth_taxid'),
      //   "name": taxBranchRec.getValue('name'),
      //   "address": taxBranchRec.getValue('custrecord_inpth_address1') + ' ' + taxBranchRec.getValue('custrecord_inpth_address2'),
      //   "subdistrict": taxBranchRec.getValue('custrecord_inpth_address3'),
      //   "district": taxBranchRec.getValue('custrecord_inpth_city'),
      //   "province": taxBranchRec.getValue('custrecord_inpth_state'),
      //   "zip_code": taxBranchRec.getValue('custrecord_inpth_zip'),
      //   "telephone": taxBranchRec.getValue('custrecord_inpth_tel')
      // }
      "sales_channel_key": rec.getText('custrecord_pm_channel_loc'), // (NS)Channel
    }
    log.debug('body', body)
    // log.debug('body', body)



    if (rec.getValue('custrecord_pm_taxbranch_loc')) {
      let taxBranchRec = record.load({
        type: 'customrecord_csegtaxbranch',
        id: rec.getValue('custrecord_pm_taxbranch_loc')
      })
      body.telephone = taxBranchRec.getValue('custrecord_inpth_tel')
      body.tax_payer_number = taxBranchRec.getValue('custrecord_inpth_taxid')
      // body.plant_ref_number = taxBranchRec.getValue('custrecord_inpth_branchcode')
      body.branch_tax_number = taxBranchRec.getValue('custrecord_inpth_branchcode')
      // body.branch_invoice_tax = {



      //   "branch_register_number": taxBranchRec.getValue('custrecord_inpth_taxid'), // 
      //   "tax_payer_number": taxBranchRec.getValue('custrecord_inpth_taxid'),
      //   // "name": taxBranchRec.getValue('name'),
      //   "name": rec.getText('custrecord_pm_loc_customer'),
      //   "address": taxBranchRec.getValue('custrecord_inpth_address1') + ' ' + taxBranchRec.getValue('custrecord_inpth_address2'),
      //   "subdistrict": taxBranchRec.getValue('custrecord_inpth_address3'),
      //   "district": taxBranchRec.getValue('custrecord_inpth_city'),
      //   "province": taxBranchRec.getValue('custrecord_inpth_state'),
      //   "zip_code": taxBranchRec.getValue('custrecord_inpth_zip'),
      //   "telephone": taxBranchRec.getValue('custrecord_inpth_tel')
      // }

    }

    if (rec.getValue('custrecord_pm_loc_customer')) {
      let cutomerRec = record.load({
        type: 'customer',
        id: rec.getValue('custrecord_pm_loc_customer')
      })

      let addressBookCount = cutomerRec.getLineCount('addressbook')
      let label = ''
      if (addressBookCount > 0) {

        for (let i = 0; i < addressBookCount; i++) {
          let defaultBillingAddress = cutomerRec.getSublistValue({
            sublistId: 'addressbook',
            fieldId: 'defaultbilling',
            line: i
          })

          if (defaultBillingAddress) {
            label = cutomerRec.getSublistValue({
              sublistId: 'addressbook',
              fieldId: 'label',
              line: i
            })
            break
          }
        }
      }

      let searchCustomerAddressResult = searchCustomerAddress(cutomerRec.id)
      log.debug('searchCustomerAddressResult', searchCustomerAddressResult)

      let address = ''
      let subdistrict = ''
      let district = ''
      let province = ''
      let zip_code = ''

      if (searchCustomerAddressResult.length) {

        address = searchCustomerAddressResult[0].number ? searchCustomerAddressResult[0].number + ' ' : ''
        address += searchCustomerAddressResult[0].room ? searchCustomerAddressResult[0].room + ' ' : ''
        address += searchCustomerAddressResult[0].unit ? searchCustomerAddressResult[0].unit + ' ' : ''
        address += searchCustomerAddressResult[0].floor ? searchCustomerAddressResult[0].floor + ' ' : ''
        address += searchCustomerAddressResult[0].building ? searchCustomerAddressResult[0].building + ' ' : ''
        address += searchCustomerAddressResult[0].vilage ? searchCustomerAddressResult[0].vilage + ' ' : ''
        address += searchCustomerAddressResult[0].vilage_no ? searchCustomerAddressResult[0].vilage_no + ' ' : ''
        address += searchCustomerAddressResult[0].alley ? searchCustomerAddressResult[0].alley + ' ' : ''
        address += searchCustomerAddressResult[0].road ? searchCustomerAddressResult[0].road + ' ' : ''
        address = address.trim()

        subdistrict = searchCustomerAddressResult[0].subdistrict
        district = searchCustomerAddressResult[0].district
        province = searchCustomerAddressResult[0].province
        zip_code = searchCustomerAddressResult[0].zipcode
      }

      body.branch_invoice_tax = {
        "tax_customer_code": cutomerRec.getValue('entityid'),
        "branch_register_number": label,
        "name": cutomerRec.getValue('altname'),
        "tax_payer_number": cutomerRec.getValue('vatregnumber'),
        "address": address,
        "subdistrict": subdistrict,
        "district": district,
        "province": province,
        "zip_code": zip_code,
      }
    }

    let hasinpos = rec.getValue('custrecord_pm_dep_has_in_pos')

    let searchApiKeyResult = searchApiKey()
    if (searchApiKeyResult.length) {
      const headers = {
        "API-KEY": searchApiKeyResult[0].api_key,
        "Content-Type": "application/json",
      }

      let url = searchApiKeyResult[0].url + '/branch'
      if (type == 'parent') {
        if (!hasinpos) {
          log.debug('url', url)
          // Create Item
          const response = https.post({
            url: url,
            body: JSON.stringify(body),
            headers: headers
          })
          log.debug('response', response.body)
          let responseBody = JSON.parse(response.body)
          createLog('Department/Location', 'POST', body, response.body)
          log.debug('responseBody', responseBody)
          log.debug('responseBody', responseBody.code)
          if (responseBody.result == 0 && (responseBody.message == 'Duplate Plant ID/ Plant Ref Number' || responseBody.message.includes('is already taken'))) {
            // Update Item
            let subrec = record.load({
              type: context.newRecord.type,
              id: rec.id,
              isDynamic: true
            })
            subrec.setValue('custrecord_pm_dep_has_in_pos', true)
            subrec.save()

            const response = https.put({
              url: url,
              body: JSON.stringify(body),
              headers: headers
            })
            createLog('Department/Location', 'PUT', body, response.body)
          } else {
            // Update Item
            try {
              let subrec = record.load({
                type: context.newRecord.type,
                id: rec.id,
                isDynamic: true
              })
              subrec.setValue('custrecord_pm_dep_has_in_pos', true)
              subrec.save()
            } catch (error) {
              log.error('Update subrecord error', error)
            }
          }

          let pairChildBody = {
            "plant_id": rec.getValue('traninternalprefix'),
            "external_id": rec.id,//Netsuite Internal ID
            "stock_name": "คลังพร้อมขาย"
          }

          let pairChildUrl = searchApiKeyResult[0].url + '/branch/pairchild'

          const responseChild = https.post({
            url: pairChildUrl,
            body: JSON.stringify(pairChildBody),
            headers: headers
          })

          createLog('Department/Location', 'POST', pairChildBody, responseChild)


        } else {
          // Update Item
          const response = https.put({
            url: url,
            body: JSON.stringify(body),
            headers: headers
          })
          log.debug('response', response.body)

          createLog('Department/Location', 'PUT', body, response.body)
          let responseBody = JSON.parse(response.body)
          try {
            if (responseBody.result == 0) {
              // Update Item
              let subrec = record.load({
                type: context.newRecord.type,
                id: rec.id,
                isDynamic: true
              })
              subrec.setValue('custrecord_pm_dep_has_in_pos', true)
              subrec.save()

              const response = https.post({
                url: url,
                body: JSON.stringify(body),
                headers: headers
              })
              log.debug('response', response.body)
              let responseBody = JSON.parse(response.body)
              createLog('Department/Location', 'POST', body, response.body)
            }
          } catch (error) {
            log.error('Create subrecord error', error)
          }

          let pairChildBody = {
            "plant_id": currec.getValue('traninternalprefix'),
            "external_id": rec.id.toString(),//Netsuite Internal ID
            "stock_name": stock
          }

          log.debug('pairChildBody', pairChildBody)

          let pairChildUrl = searchApiKeyResult[0].url + '/branch/pairchild'

          const responseChild = https.post({
            url: pairChildUrl,
            body: JSON.stringify(pairChildBody),
            headers: headers
          })

          createLog('Department/Location', 'POST', pairChildBody, responseChild)

        }
      }

      else {
        let pairChildBody = {
          "plant_id": currec.getValue('traninternalprefix'),
          "external_id": rec.id,//Netsuite Internal ID
          "stock_name": stock
        }

        let pairChildUrl = searchApiKeyResult[0].url + '/branch/pairchild'

        const responseChild = https.post({
          url: pairChildUrl,
          body: JSON.stringify(pairChildBody),
          headers: headers
        })

        createLog('Department/Location', 'POST', pairChildBody, responseChild)
      }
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
