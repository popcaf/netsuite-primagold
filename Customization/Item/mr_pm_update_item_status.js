/**
 *@NApiVersion 2.1
 *@NScriptType MapReduceScript
 */
define(['N/search', 'N/record', 'N/runtime', 'N/https', 'N/format',], function (search, record, runtime, https, format) {

  function getInputData() {
    let datenow = new Date();
    // log.debug('datenow', datenow);

    //Bangkok Time
    var bangkok = format.format({
      value: datenow,
      type: format.Type.DATETIME,
      timezone: format.Timezone.ASIA_BANGKOK
    }); //Returns "8/25/2015 9:27:16 am"

    // TO GMT TIME
    var bangkok_2 = format.parse({
      value: bangkok,
      type: format.Type.DATETIME,
      timezone: format.Timezone.ASIA_BANGKOK
    });
    bangkok_2.setHours(bangkok_2.getHours() + 7);

    datenow = bangkok_2;

    let manualDate = runtime.getCurrentScript().getParameter({
      name: 'custscript_mr_pm_update_item_status_date'
    })

    log.debug('manualDate', manualDate)

    if (manualDate) { datenow = new Date(manualDate) }

    let dd = datenow.getDate();
    let mm = datenow.getMonth() + 1;
    let yyyy = datenow.getFullYear();

    let date = `${dd}/${mm}/${yyyy}`
    log.debug('date', date)
    // let date = '1/12/2024'
    let searchRecordModelResult = [...new Set(searchRecordModel(date).map(JSON.stringify))].map(JSON.parse)
    log.debug('searchRecordModelResult', searchRecordModelResult)
    return searchRecordModelResult
  }

  function map(context) {
    try {
      log.debug('context', context)
      let value = JSON.parse(context.value)
      let itemrec = ''
      if (value.recordtype != 'NonInvtPart') {
        itemrec = record.load({
          type: record.Type.INVENTORY_ITEM,
          id: value.item,
          isDynamic: true,
        })
      } else {
        itemrec = record.load({
          type: record.Type.NON_INVENTORY_ITEM,
          id: value.item,
          isDynamic: true,
        })
      }

      itemrec.setValue('custitem_pm_model_status', value.code)

      let barcode = itemrec.getValue('itemid')
      let sales_status = itemrec.getText('custitem_pm_model_status')

      let body = [
        {
          "product_id": 0,
          "barcode": barcode,
          // "product_brand": "",
          // "product_model": "",
          // "product_sub_model": "",
          "sale_status": sales_status
        }
      ]

      itemrec.save()

      let searchApiKeyResult = searchApiKey();
      log.debug('searchApiKeyResult', searchApiKeyResult)
      if (searchApiKeyResult.length) {
        const headers = {
          "API-KEY": searchApiKeyResult[0].api_key,
          "Content-Type": "application/json",
        }
        // let endpoint = searchApiKeyResult[0].url + '/product/config'
        let endpoint = searchApiKeyResult[0].url + '/product/update_product_status'

        log.debug('body', body)

        const response = https.post({
          url: endpoint,
          body: JSON.stringify(body),
          headers: headers
        })
        let data = response.body
        log.debug('response', response)
      }


      let statusrec = record.load({
        type: 'customrecord_pm_model_record_status',
        id: value.internalId,
        isDynamic: true,
      })
      statusrec.setValue('custrecord_pm_model_record_status_update', true)
      statusrec.save()


    } catch (error) {
      log.debug('error', error)
    }

  }

  function reduce(context) {

  }

  function summarize(summary) {
    log.debug('summary', 'success')
  }

  function searchRecordModel(date) {
    try {
      var recordModelSearch = search.create({
        type: "customrecord_pm_model_record_status",
        filters: [
          ['custrecord_pm_record_start_date', 'on', date],
          'AND',
          ['custrecord_pm_model_record_status_update', 'is', 'F'],
        ],
        columns:
          [
            'internalid',
            'custrecord_pm_record_parent',
            search.createColumn({
              join: 'custrecord_pm_record_parent',
              name: 'type',
            }),
            'custrecord_pm_record_code',
            'custrecord_pm_record_start_date',
          ]
      });

      var results = []
      var val = []
      var i = 0
      // var resultSet = transactionSearchObj.run();
      const pagedData = recordModelSearch.runPaged({
        pageSize: 1000
      });


      pagedData.pageRanges.forEach(function (pageRange) {
        const page = pagedData.fetch({ index: pageRange.index });
        page.data.forEach(function (result) {
          results.push({
            internalId: result.getValue('internalid'),
            item: result.getValue('custrecord_pm_record_parent'),
            code: result.getValue('custrecord_pm_record_code'),
            start_date: result.getValue('custrecord_pm_record_start_date'),
            recordtype: result.getValue({
              name: 'type',
              join: 'custrecord_pm_record_parent'
            })
          })
        });
      });

      return results;
    } catch (error) {
      log.debug('searchOutputTransactionJVL error', error)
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

  return {
    getInputData: getInputData,
    map: map,
    // reduce: reduce,
    summarize: summarize
  }
});
