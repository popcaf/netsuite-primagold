/**
 *@NApiVersion 2.1
 *@NScriptType UserEventScript
 */
define(['N/record', 'N/https', 'N/search', 'N/runtime'], function (record, https, search, runtime) {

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
      //   product_code: rec.getValue('custrecord_pm_similar'),
      //   similar_product_code: rec.getValue('custrecord_pm_similar_2'),
      //   is_master: rec.getText('custrecord_pm_master'),
      //   update_at: rec.getValue('custrecord_pm_similar_last_interface'),
      // }


      let main_item_rec = record.load({
        type: record.Type.INVENTORY_ITEM,
        id: rec.getValue('custrecord_pm_similar'),
        isDynamic: true
      });

      let relate_item_rec = record.load({
        type: record.Type.INVENTORY_ITEM,
        id: rec.getValue('custrecord_pm_similar_2'),
        isDynamic: true
      });


      let body = [
        {
          "product_code_main": main_item_rec.getValue('itemid'),
          "product_code_related": relate_item_rec.getValue('itemid')
        }
      ]

      log.debug('body', body)

      let searchApiKeyResult = searchApiKey();
      log.debug('searchApiKeyResult', searchApiKeyResult)
      if (searchApiKeyResult.length) {
        const headers = {
          "API-KEY": searchApiKeyResult[0].api_key,
          "Content-Type": "application/json",
        }
        // let endpoint = searchApiKeyResult[0].url + '/product/config'
        let endpoint = searchApiKeyResult[0].url + '/product/relate'

        const response = https.post({
          url: endpoint,
          body: JSON.stringify(body),
          headers: headers
        })
        log.debug('response', response)
        createLog('Similar', 'POST', body, response.body)
      }

      let similar_rec = record.load({
        type: 'customrecord_pm_similar',
        id: rec.id,
        isDynamic: true
      })

      similar_rec.setValue('custrecord_pm_similar_last_interface', new Date())
      similar_rec.save();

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
    // beforeLoad: beforeLoad,
    // beforeSubmit: beforeSubmit,
    afterSubmit: afterSubmit
  }
});
