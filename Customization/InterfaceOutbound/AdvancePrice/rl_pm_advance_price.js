/**
 *@NApiVersion 2.1
 *@NScriptType Restlet
 */
define(['N/search', 'N/format'], function (search, format) {

  function _get(context) {

  }

  function _post(context) {
    try {

      if (!context.date || !context.product || !context.product.length) {
        return {
          status: 'error',
          message: 'Missing parameter date or product',
          product: []
        }
      }


      let current_date = getCurrentDateTime();

      let dd = current_date.getUTCDate();
      let mm = current_date.getUTCMonth() + 1; //January is 0!
      let yyyy = current_date.getUTCFullYear();

      let format_date = `${dd}/${mm}/${yyyy}`

      let searchPriceResult = searchPrice(context);
      log.debug('searchPriceResult', searchPriceResult);

      if (!searchPriceResult.length) {
        return {
          status: 'error',
          message: 'Not found data',
          product: []
        }
      }

      let searchAdvanceStatusResult = searchAdvanceStatus(context, format_date);
      log.debug('searchAdvanceStatusResult', searchAdvanceStatusResult);

      if (searchAdvanceStatusResult.length) {
        searchPriceResult = searchPriceResult.map(e => {

          let advanceStatus = searchAdvanceStatusResult.find(a => a.barcode == e.barcode)
          let status = e.sale_status


          if (advanceStatus) {
            status = advanceStatus.status_des
          }

          return {
            ...e,
            sale_status: status
          }

        })


      }

      let result = {
        result: 1,
        message: 'Success',
        product: searchPriceResult
      }

      return result;
      return {
        status: 'success',
        message: 'POST method called successfully',
        data: context
      }

    } catch (error) {
      throw error
    }
  }

  function _put(context) {

  }

  function _delete(context) {

  }

  function searchPrice(context) {
    try {
      let filters = [
        // [["formulatext: {item}","is","111B0001-01"],"AND",["inventorynumber","is","IDJ05"]]
      ]

      log.debug('context.product', context.product)
      let product = context.product || []

      product.forEach(e => {
        let fil = [
          ["formulatext: {item}", "is", e.barcode],
          "AND",
          ["inventorynumber", "is", e.serial]
        ]

        if (filters.length) {
          filters.push('OR')
        }
        filters.push(fil)
      })

      log.debug('filters', filters)


      var inventorynumberSearchObj = search.create({
        type: "inventorynumber",
        filters: filters,
        columns:
          [
            "inventorynumber",
            "item",
            "memo",
            "location",
            "custitemnumber_pm_inv_number_price",
            "custitemnumber_pm_inv_number_startdate",
            "custitemnumber_pm_inv_number_adv_price",
            "custitemnumber_pm_inv_number_price_kpi",
            "custitemnumber_pm_inv_number_adv_price_kpi",
            search.createColumn({
              name: "custitem_pm_model_status_initial",
              join: "item"
            }),
            search.createColumn({
              name: "otherprices",
              join: "item"
            })
          ]
      })

      var results = []
      const pagedData = inventorynumberSearchObj.runPaged({
        pageSize: 1000
      });

      pagedData.pageRanges.forEach(function (pageRange) {
        const page = pagedData.fetch({ index: pageRange.index });
        page.data.forEach(function (result) {

          let comparedate = context.date.split('/') // Compare date to check advance price
          let cdate = new Date(`${comparedate[2]}-${comparedate[1]}-${comparedate[0]}`)

          // Compare date to check advance price
          let startdate = result.getValue('custitemnumber_pm_inv_number_startdate').split('/')
          let sdate = new Date(`${startdate[2]}-${startdate[1]}-${startdate[0]}`)


          let price = parseFloat(result.getValue('custitemnumber_pm_inv_number_price') || 0)
          // let kpi = result.getValue({ name: "price7", join: "item" })
          let kpi = parseFloat(result.getValue('custitemnumber_pm_inv_number_price_kpi') || 0)

          if (sdate <= cdate) {
            price = parseFloat(result.getValue('custitemnumber_pm_inv_number_adv_price') || 0)
            kpi = parseFloat(result.getValue('custitemnumber_pm_inv_number_adv_price_kpi') || 0)
          }

          // log.debug('kpi', kpi)


          results.push({
            barcode: result.getText('item'),
            serial: result.getValue('inventorynumber'),
            price: price,
            kpi: kpi ? parseFloat(kpi) : 0,
            sale_status: result.getValue({ name: "custitem_pm_model_status_initial", join: "item" })
          })
        });
      });

      return results;
    } catch (error) {
      log.error('searchInventorySerial error', error)
      return []
    }
  }

  function searchAdvanceStatus(context, current_date) {
    try {
      let filters = [
        ["custrecord_pm_record_start_date", "onorafter", current_date],
        'AND',
        ["custrecord_pm_record_start_date", "onorbefore", context.date]
        // [["formulatext: {item}","is","111B0001-01"],"AND",["inventorynumber","is","IDJ05"]]
      ]

      let product = context.product || []

      let product_filter = []

      product.forEach(e => {
        let fil = [
          ["formulatext: {custrecord_pm_record_parent}", "is", e.barcode],
        ]

        if (product_filter.length) {
          product_filter.push('OR')
        }
        product_filter.push(fil)
      })

      if (product_filter.length) {
        filters.push('AND')
        filters.push(product_filter)
      }
      log.debug('filters', filters)


      var inventorynumberSearchObj = search.create({
        type: "customrecord_pm_model_record_status",
        filters: filters,
        columns:
          [
            "scriptid",
            "custrecord_pm_record_parent",
            "custrecord_pm_record_start_date",
            "custrecord_pm_record_end_date",
            "custrecord_pm_record_code",
            "custrecord_pm_record_des",
            "custrecord_pm_record_updater",
            "custrecord_pm_record_date"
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
            barcode: result.getText('custrecord_pm_record_parent'),
            start_date: result.getValue('custrecord_pm_record_start_date'),
            end_date: result.getValue('custrecord_pm_record_end_date'),
            code: result.getValue('custrecord_pm_record_code'),
            status_des: result.getValue('custrecord_pm_record_des'),
          })
        });
      });

      return results;
    } catch (error) {
      log.error('searchAdvanceStatus error', error)
      return []
    }
  }

  function getCurrentDateTime() {
    let current_date = new Date();

    let bangkok = format.format({
      value: current_date,
      type: format.Type.DATETIME,
      timezone: format.Timezone.ASIA_BANGKOK
    })

    let bangkok_2 = format.parse({
      value: bangkok,
      type: format.Type.DATETIME,
      timezone: format.Timezone.ASIA_BANGKOK
    });
    bangkok_2.setHours(bangkok_2.getHours() + 7)
    return bangkok_2
  }

  return {
    // get: _get,
    post: _post,
    // put: _put,
    // delete: _delete
  }
});
