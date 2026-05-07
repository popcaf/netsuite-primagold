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
      let searchMountingResult = searchMounting(rec.id)

      log.debug('context', rec)
      let body = {
        "name": searchMountingResult[0]?.name,
        "active": rec.getValue('isinactive') ? 0 : 1,
        "mount_products": getLineValue(rec),
      }
      log.debug('body', body)

      let searchApiKeyResult = searchApiKey()
      if (searchApiKeyResult.length) {
        const headers = {
          "API-KEY": searchApiKeyResult[0].api_key,
          "Content-Type": "application/json",
        }
        let endpoint = searchApiKeyResult[0].url + '/product/mounting'

        if (context.type == context.UserEventType.CREATE) {
          // Create Item
          const response = https.post({
            url: endpoint,
            body: JSON.stringify(body),
            headers: headers
          })
          createLog('Mounting', 'POST', body, response.body)


        } else if (context.type == context.UserEventType.EDIT) {
          // Update Item
          const response = https.put({
            url: endpoint,
            body: JSON.stringify(body),
            headers: headers
          })

          log.debug('response edit', response)

          createLog('Mounting', 'PUT', body, response.body)

          let res_body = JSON.parse(response.body)
          log.debug('res_body', res_body)
          if (res_body.result == 0) {
            // Create
            const response = https.post({
              url: endpoint,
              body: JSON.stringify(body),
              headers: headers
            })

            log.debug('response', response)

            createLog('Mounting', 'POST', body, response.body)
          }

        }

        let currec = record.load({
          type: rec.type,
          id: rec.id,
          isDynamic: true
        })

        currec.setValue('custrecord_pm_mounting_info_last_inf', new Date())
        currec.save()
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

  function searchMounting(id) {
    try {
      var customrecord_pm_mounting_parentSearchObj = search.create({
        type: "customrecord_pm_mounting_parent",
        filters:
          [
            ["internalid", "anyof", id]
          ],
        columns:
          [
            "name",
            "custrecord_pm_mounting_sum_price"
          ]
      })

      var results = []
      const pagedData = customrecord_pm_mounting_parentSearchObj.runPaged({
        pageSize: 1000
      });


      pagedData.pageRanges.forEach(function (pageRange) {
        const page = pagedData.fetch({ index: pageRange.index });
        page.data.forEach(function (result) {
          results.push({
            name: result.getValue('name'),
            price: result.getValue('custrecord_pm_mounting_sum_price')
          })
        });
      });

      return results;
    } catch (error) {
      log.debug('apikey error', error)
      return []
    }
  }

  function getLineValue(rec) {
    try {
      let lineCount = rec.getLineCount({ sublistId: 'recmachcustrecord_pm_mounting_info_fg' });
      let lineValues = []
      for (let i = 0; i < lineCount; i++) {
        log.debug('line', i)
        let barcode = rec.getSublistText({ sublistId: 'recmachcustrecord_pm_mounting_info_fg', fieldId: 'custrecord_pm_mounting_info_item', line: i }).split(' ')
        log.debug('barcode', barcode)

        let lineValue = {
          "barcode": rec.getSublistText({ sublistId: 'recmachcustrecord_pm_mounting_info_fg', fieldId: 'custrecord_pm_mounting_info_item', line: i }).split(' ')[0],
          "serial": rec.getSublistText({ sublistId: 'recmachcustrecord_pm_mounting_info_fg', fieldId: 'custrecord_pm_mounting_info_serial', line: i }) ? rec.getSublistText({ sublistId: 'recmachcustrecord_pm_mounting_info_fg', fieldId: 'custrecord_pm_mounting_info_serial', line: i }) : rec.getSublistValue({ sublistId: 'recmachcustrecord_pm_mounting_info_fg', fieldId: 'custrecord_pm_mounting_info_def_serial', line: i }),

        }
        lineValues.push(lineValue)
      }
      return lineValues

    } catch (error) {
      log.debug('getLineValue error', error)
      return null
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
