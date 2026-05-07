/**
 *@NApiVersion 2.1
 *@NScriptType ClientScript
 */
define(['N/search'], function (search) {

  function pageInit(context) {
    const rec = context.currentRecord;
    if (context.mode == 'edit' || context.mode == 'copy') {
      let checkGoldVatCodeResult = checkGoldVatCode(rec)
      if (checkGoldVatCodeResult) {
        let allItem = getAllItem(rec)
        deleteAllVatLine(rec, allItem)
      }
    }
  }

  function saveRecord(context) {

  }

  function validateField(context) {

  }

  function fieldChanged(context) {
    const rec = context.currentRecord;
    if ((context.sublistId == 'item') && (context.fieldId == 'quantity' || context.fieldId == 'custcol_xpm_item_weight' || context.fieldId == 'custcol_pm_ar_gold_type')) {
      calVatStart(rec)
    }
  }

  function postSourcing(context) {
    const rec = context.currentRecord;
    try {

      if ((context.sublistId == 'item') && (context.fieldId == 'item' || context.fieldId == 'taxcode')) {
        calVatStart(rec)
      }
    } catch (error) {
      console.log('error', error)
    }
  }

  function lineInit(context) {

  }

  function validateDelete(context) {

  }

  function validateInsert(context) {

  }

  function validateLine(context) {

  }

  function sublistChanged(context) {

  }

  function calVatStart(rec) {
    let taxcode = rec.getCurrentSublistText({
      sublistId: 'item',
      fieldId: 'taxcode'
    })

    if (taxcode.includes('GOLD')) {
      let getTransDate = rec.getValue('custbody_pm_doc_date')
      let getTransTime = rec.getValue('custbody_pm_doc_time')

      let dd = getTransDate.getDate();
      let mm = getTransDate.getMonth() + 1;
      let yyyy = getTransDate.getFullYear();

      let hh = getTransTime.getHours();
      let mn = getTransTime.getMinutes();

      let date = `${dd}/${mm}/${yyyy}`
      let time = `${hh}:${mn}`

      let searchGoldRateDailyResult = searchGoldRateDaily(date, time)
      console.log('searchGoldRateDailyResult', searchGoldRateDailyResult)
      let item = rec.getCurrentSublistValue({
        sublistId: 'item',
        fieldId: 'item'
      })

      // id : value
      // 1 : 24k
      // 2 : 23k
      // 3 : 18k
      let goldType = rec.getCurrentSublistValue({
        sublistId: 'item',
        fieldId: 'custcol_pm_ar_gold_type'
      })

      console.log('goldType', goldType)

      if (goldType == 1) {
        rec.setCurrentSublistValue({
          sublistId: 'item',
          fieldId: 'custcol_pm_daily_gold_price',
          value: searchGoldRateDailyResult.rate24kGram
        })
      } else if (goldType == 2) {
        rec.setCurrentSublistValue({
          sublistId: 'item',
          fieldId: 'custcol_pm_daily_gold_price',
          value: searchGoldRateDailyResult.rate23kGram
        })
      } else if (goldType == 3) {
        rec.setCurrentSublistValue({
          sublistId: 'item',
          fieldId: 'custcol_pm_daily_gold_price',
          value: searchGoldRateDailyResult.rate18kGram
        })
      } else if (goldType == 4) {
        rec.setCurrentSublistValue({
          sublistId: 'item',
          fieldId: 'custcol_pm_daily_gold_price',
          value: searchGoldRateDailyResult.rate9kGram
        })
      }

      let searchItemResult = searchItem(item)
      console.log('searchItemResult', searchItemResult)

      let weight = rec.getCurrentSublistValue({
        sublistId: 'item',
        fieldId: 'custcol_xpm_item_weight'
      })

      if (weight) {
        let goldRatio = (parseFloat(searchItemResult[0].goldRatio.replace('%', '')) / 100) || 0

        let exceptVat = goldRatio * weight

        // console.log('exceptVat', exceptVat)

        rec.setCurrentSublistValue({
          sublistId: 'item',
          fieldId: 'custcol_pm_gold_weight_exempt',
          value: exceptVat
        })

        let dailyGoldRate = rec.getCurrentSublistValue({
          sublistId: 'item',
          fieldId: 'custcol_pm_daily_gold_price',
          value: searchGoldRateDailyResult.rate24kGram
        })

        let vat = dailyGoldRate * exceptVat
        // console.log('vat', vat)

        rec.setCurrentSublistValue({
          sublistId: 'item',
          fieldId: 'custcol_pm_gold_value_exempt',
          value: vat
        })


        let amount = rec.getCurrentSublistValue({
          sublistId: 'item',
          fieldId: 'amount'
        })
        // console.log('amount', amount)
        // console.log('amount', amount)

        rec.setCurrentSublistValue({
          sublistId: 'item',
          fieldId: 'custcol_pm_net_vaule_nonvat',
          value: (amount - vat) / 1.07
        })

        rec.setCurrentSublistValue({
          sublistId: 'item',
          fieldId: 'custcol_pm_real_vat_amt',
          value: ((amount - vat) / 1.07) * 0.07
        })

      }

    } else {
      rec.setCurrentSublistValue({
        sublistId: 'item',
        fieldId: 'custcol_pm_daily_gold_price',
        value: ''
      })

      rec.setCurrentSublistValue({
        sublistId: 'item',
        fieldId: 'custcol_pm_gold_value_exempt',
        value: ''
      })

      rec.setCurrentSublistValue({
        sublistId: 'item',
        fieldId: 'custcol_pm_net_vaule_nonvat',
        value: ''
      })

      rec.setCurrentSublistValue({
        sublistId: 'item',
        fieldId: 'custcol_pm_real_vat_amt',
        value: ''
      })
    }
  }

  function searchGoldRateDaily(date, time) {
    try {
      var customrecord_pm_gold_rate = search.create({
        type: "customrecord_pm_gold_rate",
        filters:
          [
            [
              ["custrecord_pm_gold_rate_date", "on", date],
              'AND',
              ['custrecord_pm_gold_rate_time', 'lessthan', time]
            ], "OR", [
              ["custrecord_pm_gold_rate_date", "before", date]
            ]
          ],
        columns:
          [
            "internalid",
            // Sort by date
            search.createColumn({ name: "custrecord_pm_gold_rate_date", sort: search.Sort.DESC }),
            'custrecord_pm_gold_rate_24_buy',
            'custrecord_pm_gold_rate_24_buy_gram',
            'custrecord_pm_gold_rate_23_buy',
            'custrecord_pm_gold_rate_23_buy_gram',
            'custrecord_pm_gold_rate_18_buy',
            'custrecord_pm_gold_rate_18_buy_gram',
            'custrecord_pm_gold_rate_9_buy',
            'custrecord_pm_gold_rate_9_buy_gram'
          ]
      })
      var results = []
      var i = 0
      var resultSet = customrecord_pm_gold_rate.run();
      slice = resultSet.getRange({ start: i, end: 1 });

      results = slice.map(e => {
        return {
          internalId: e.getValue('internalid'),
          rate24k: e.getValue('custrecord_pm_gold_rate_24_buy'),
          rate24kGram: e.getValue('custrecord_pm_gold_rate_24_buy_gram'),
          rate23k: e.getValue('custrecord_pm_gold_rate_23_buy'),
          rate23kGram: e.getValue('custrecord_pm_gold_rate_23_buy_gram'),
          rate18k: e.getValue('custrecord_pm_gold_rate_18_buy'),
          rate18kGram: e.getValue('custrecord_pm_gold_rate_18_buy_gram'),
          rate9k: e.getValue('custrecord_pm_gold_rate_9_buy'),
          rate9kGram: e.getValue('custrecord_pm_gold_rate_9_buy_gram')
        }
      })

      return results[0];

    } catch (error) {
      log.debug('searchGoldRateDaily Error', error)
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
            "custitem_pm_joint_type",
            "custitem_pm_joint_weight",
            "weight",
            "custitem_pm_revenue_item",
            'custitem_pm_gold_ratio'
          ]
      })
      var results = []
      var i = 0
      var resultSet = itemSearchObj.run();
      do {
        slice = resultSet.getRange({ start: i, end: i + 1000 });
      } while (slice.length >= 1000);

      results = slice.map(e => {
        return {
          internalId: e.getValue('internalid'),
          itemid: e.getValue('itemid'),
          jointType: e.getValue('custitem_pm_joint_type'),
          // jointWeight: e.getValue('custitem_pm_joint_weight'),
          weight: e.getValue('weight'),
          revenueItem: e.getValue('custitem_pm_revenue_item'),
          goldRatio: e.getValue('custitem_pm_gold_ratio')

        }
      })

      return results;

    } catch (error) {
      log.debug('searchItem Error', error)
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
            "custitem_pm_joint_type",
            "custitem_pm_joint_weight",
            "weight",
            "custitem_pm_revenue_item",
            'custitem_pm_gold_ratio'
          ]
      })
      var results = []
      var i = 0
      var resultSet = itemSearchObj.run();
      do {
        slice = resultSet.getRange({ start: i, end: i + 1000 });
      } while (slice.length >= 1000);

      results = slice.map(e => {
        return {
          internalId: e.getValue('internalid'),
          itemid: e.getValue('itemid'),
          jointType: e.getValue('custitem_pm_joint_type'),
          // jointWeight: e.getValue('custitem_pm_joint_weight'),
          weight: e.getValue('weight'),
          revenueItem: e.getValue('custitem_pm_revenue_item'),
          goldRatio: e.getValue('custitem_pm_gold_ratio')

        }
      })

      return results;

    } catch (error) {
      log.debug('searchItem Error', error)
      return []

    }
  }

  function checkGoldVatCode(rec) {
    let result = false

    let lineCount = rec.getLineCount({ sublistId: 'item' })
    for (let i = 0; i < lineCount; i++) {
      let vatCode = rec.getSublistText({ sublistId: 'item', fieldId: 'taxcode', line: i })
      if (vatCode.includes('GOLD')) {
        result = true
        break
      }
    }
    return result
  }

  function getAllItem(rec) {
    try {
      let lineCount = rec.getLineCount({ sublistId: 'item' })
      let allItem = []
      for (let i = 0; i < lineCount; i++) {
        let vatCode = rec.getSublistText({ sublistId: 'item', fieldId: 'taxcode', line: i })
        if (vatCode.includes('GOLD')) {
          let item = rec.getSublistValue({ sublistId: 'item', fieldId: 'item', line: i })
          let vatAmt = rec.getSublistValue({ sublistId: 'item', fieldId: 'custcol_pm_real_vat_amt', line: i })
          let productBrand = rec.getSublistValue({ sublistId: 'item', fieldId: 'cseg_xpm_product_bn', line: i })
          let location = rec.getSublistValue({ sublistId: 'item', fieldId: 'location', line: i })
          let channel = rec.getSublistValue({ sublistId: 'item', fieldId: 'cseg_pm_channel', line: i })
          allItem.push({ item, vatAmt, productBrand, location, channel })
        }
      }

      let searchItemResult = searchItem(allItem.map(e => e.item))
      allItem = allItem.map((e, i) => {
        let item = searchItemResult.find(f => f.internalId == e.item)
        return { ...e, revenueItem: item.revenueItem }
      })

      let uniqueVal = [...new Set(allItem.map(e => {
        return JSON.stringify(
          {
            revenueItem: e.revenueItem,
            productBrand: e.productBrand,
            location: e.location,
            channel: e.channel,
          }
        )
      }))].map(e => { return JSON.parse(e) })


      // calculate Vat Amount
      uniqueVal = uniqueVal.map(e => {
        let vatAmt = allItem.filter(f => f.revenueItem == e.revenueItem && f.productBrand == e.productBrand && f.location == e.location && f.channel == e.channel).reduce((a, b) => a + b.vatAmt, 0) * -1
        return { ...e, vatAmt }
      })
      return uniqueVal
    } catch (error) {
      log.error('getAllItem error', error)
      return []
    }
  }

  function calAndSetLine(rec, item) {
    log.debug('item', item)

    // Create New Line per unique value
    item.forEach((e, i) => {
      let lineCount = rec.getLineCount({ sublistId: 'item' })
      rec.setSublistValue({ sublistId: 'item', fieldId: 'item', value: e.revenueItem, line: lineCount + i })
      rec.setSublistValue({ sublistId: 'item', fieldId: 'quantity', value: 1, line: lineCount + i })
      rec.setSublistText({ sublistId: 'item', fieldId: 'taxcode', text: 'NONVAT:NON VAT', line: lineCount + i })
      rec.setSublistValue({ sublistId: 'item', fieldId: 'location', value: e.location, line: lineCount + i })
      rec.setSublistValue({ sublistId: 'item', fieldId: 'cseg_xpm_product_bn', value: e.productBrand, line: lineCount + i })
      rec.setSublistValue({ sublistId: 'item', fieldId: 'cseg_pm_channel', value: e.channel, line: lineCount + i })
      rec.setSublistValue({ sublistId: 'item', fieldId: 'amount', value: e.vatAmt, line: lineCount + i })

      // Create Gold Vat Line
      rec.setSublistText({ sublistId: 'item', fieldId: 'item', text: 'Gold VAT', line: lineCount + i + 1 })
      rec.setSublistValue({ sublistId: 'item', fieldId: 'quantity', value: 1, line: lineCount + i + 1 })
      rec.setSublistText({ sublistId: 'item', fieldId: 'taxcode', text: 'NONVAT:NON VAT', line: lineCount + i + 1 })
      rec.setSublistValue({ sublistId: 'item', fieldId: 'location', value: e.location, line: lineCount + i + 1 })
      rec.setSublistValue({ sublistId: 'item', fieldId: 'cseg_xpm_product_bn', value: e.productBrand, line: lineCount + i + 1 })
      rec.setSublistValue({ sublistId: 'item', fieldId: 'cseg_pm_channel', value: e.channel, line: lineCount + i + 1 })
      rec.setSublistValue({ sublistId: 'item', fieldId: 'amount', value: e.vatAmt * -1, line: lineCount + i + 1 })

    })
  }

  function deleteAllVatLine(rec, items) {
    try {
      let lineCount = rec.getLineCount({ sublistId: 'item' })
      let count = 0
      for (let i = 0; i < lineCount; i++) {
        let item = rec.getSublistValue({ sublistId: 'item', fieldId: 'item', line: i - count })
        let item_text = rec.getSublistText({ sublistId: 'item', fieldId: 'item', line: i - count })
        let hasItem = items.find(f => f.revenueItem == item)

        if (hasItem || item_text == 'Gold VAT') {
          try {
            let a = rec.removeLine({ sublistId: 'item', line: i - count, ignoreRecalc: true })
            log.debug('a', a)
            count++
          } catch (error) {
            log.error('removeLine Error', error)
          }
        }
      }
    } catch (error) {
      log.error('deleteAllVatLine error', error)
    }
  }


  return {
    pageInit: pageInit,
    // saveRecord: saveRecord,
    // validateField: validateField,
    fieldChanged: fieldChanged,
    postSourcing: postSourcing,
    // lineInit: lineInit,
    // validateDelete: validateDelete,
    // validateInsert: validateInsert,
    // validateLine: validateLine,
    // sublistChanged: sublistChanged
  }
});
