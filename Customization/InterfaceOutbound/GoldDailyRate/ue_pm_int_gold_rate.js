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

      // if (context.type == context.UserEventType.CREATE) {
      // let val = {
      //   custrecord_pm_gold_rate_date: rec.getValue('custrecord_pm_gold_rate_date'),
      //   custrecord_pm_gold_rate_time: rec.getValue('custrecord_pm_gold_rate_time'),
      //   custrecord_pm_gold_rate_24_buy: rec.getValue('custrecord_pm_gold_rate_24_buy'),
      //   custrecord_pm_gold_rate_24_buy_gram: rec.getValue('custrecord_pm_gold_rate_24_buy_gram'),
      //   custrecord_pm_gold_rate_23_buy: rec.getValue('custrecord_pm_gold_rate_23_buy'),
      //   custrecord_pm_gold_rate_23_buy_gram: rec.getValue('custrecord_pm_gold_rate_23_buy_gram'),
      //   custrecord_pm_gold_rate_18_buy: rec.getValue('custrecord_pm_gold_rate_18_buy'),
      //   custrecord_pm_gold_rate_18_buy_gram: rec.getValue('custrecord_pm_gold_rate_18_buy_gram'),
      //   custrecord_pm_gold_rate_9_buy: rec.getValue('custrecord_pm_gold_rate_9_buy'),
      //   custrecord_pm_gold_rate_9_buy_gram: rec.getValue('custrecord_pm_gold_rate_9_buy_gram'),
      //   custrecord_pm_gold_rate_inf_date: rec.getValue('custrecord_pm_gold_rate_inf_date'),
      //   is_active: rec.getValue('isinactive'),
      //   internalid: rec.id
      // }
      // log.debug('val', val)

      // const headers = {
      //   "API-KEY": "kq9O94iOwEksDJsJ01wNUpU0Imkexh3m",
      //   "Content-Type": "application/json",
      // }


      let body = [
        {
          // "id": 1,
          "name": "24K_BUY",
          "price_baht": rec.getValue('custrecord_pm_gold_rate_24_buy'),
          "price_gram": rec.getValue('custrecord_pm_gold_rate_24_buy_gram')
        },
        {
          // "id": 2,
          "name": "23K_BUY",
          "price_baht": rec.getValue('custrecord_pm_gold_rate_23_buy'),
          "price_gram": rec.getValue('custrecord_pm_gold_rate_23_buy_gram')
        },
        {
          // "id": 3,
          "name": "18K_BUY",
          "price_baht": rec.getValue('custrecord_pm_gold_rate_18_buy'),
          "price_gram": rec.getValue('custrecord_pm_gold_rate_18_buy_gram')
        }
        , {
          "id": 14,
          "name": "9K_BUY",
          "price_baht": rec.getValue('custrecord_pm_gold_rate_9_buy'),
          "price_gram": rec.getValue('custrecord_pm_gold_rate_9_buy_gram')
        },
        {
          "id": 17,
          "name": "Silver",
          "price_baht": rec.getValue('custrecord_pm_sliver_rate_per_oz'),
          "price_gram": 0
        },
        // {
        //   "id": 0, // หาด้วยชื่อ
        //   "name": "24K_RET",
        //   "price_baht": rec.getValue('custrecord_pm_gold_rate_24_ret'),
        //   "price_gram": 0
        // }
      ]


      let searchApiKeyResult = searchApiKey()
      if (searchApiKeyResult.length) {
        const headers = {
          "API-KEY": searchApiKeyResult[0].api_key,
          "Content-Type": "application/json",
        }
        let endpoint = searchApiKeyResult[0].url + '/goldprice'

        const response = https.put({
          url: endpoint,
          body: JSON.stringify(body),
          headers: headers
        });
        createLog('Gold Rate Daily', 'PUT', body, response.body)
        let goldrec = record.load({
          type: rec.type,
          id: rec.id,
          isDynamic: true
        })

        goldrec.setValue('custrecord_pm_gold_rate_inf_date', new Date())
        goldrec.save()

        // let sbody = [
        //   {
        //     "name": "24K_RET",
        //     "price_baht": 0,
        //     "price_gram": 0
        //   },
        //   {
        //     "name": "23K_RET",
        //     "price_baht": 0,
        //     "price_gram": 0
        //   },
        //   {
        //     "name": "18K_RET",
        //     "price_baht": 0,
        //     "price_gram": 0
        //   },
        //   {
        //     "name": "9K_RET",
        //     "price_baht": 0,
        //     "price_gram": 0
        //   },
        // ]

        // const response = https.post({
        //   url: endpoint,
        //   body: JSON.stringify(sbody),
        //   headers: headers
        // });
        // createLog('Gold Rate Daily', 'POST', sbody, response.body)

      }
      // }


    } catch (error) {
      log.error('error', error);
      // throw error.message;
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

  return {
    // beforeLoad: beforeLoad,
    // beforeSubmit: beforeSubmit,
    afterSubmit: afterSubmit
  }
});
