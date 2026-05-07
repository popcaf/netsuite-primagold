/**
 *@NApiVersion 2.1
 *@NScriptType UserEventScript
 */
define(['N/search', 'N/record'], function (search, record) {

  function beforeLoad(context) {
    const rec = context.newRecord;
    try {
      if (context.type == context.UserEventType.COPY || context.type == context.UserEventType.CREATE) {
        rec.setValue('custbody_pm_create_from_api', false)
        // let checkGoldVatCodeResult = checkGoldVatCode(rec)
        // if (checkGoldVatCodeResult) {
        //   let allItem = getAllItem(rec)
        //   deleteAllVatLine(rec, allItem)
        // }
      }
    } catch (error) {
      log.error('Calculte Gold Vat BL error', error)
    }
  }

  function beforeSubmit(context) {
    const rec = context.newRecord;
    try {
      if (rec.type == 'cashsale') {
        rec.selectLine({ sublistId: 'item', line: 0 })

        rec.setCurrentSublistValue({
          sublistId: 'item',
          fieldId: 'amount',
          value: 100,
          line: 0
        })

        rec.setCurrentSublistValue({
          sublistId: 'item',
          fieldId: 'tax1amt',
          value: 7,
          line: 0
        })
        rec.setCurrentSublistValue({
          sublistId: 'item',
          fieldId: 'grossamt',
          value: 120,
          line: 0
        })

        rec.commitLine({ sublistId: 'item' })
      }
    } catch (error) {

    }

  }

  function afterSubmit(context) {
    try {


      const rec = record.load({
        type: context.newRecord.type,
        id: context.newRecord.id,
        // isDynamic: true
      });
      try {
        if (context.type == context.UserEventType.CREATE || context.type == context.UserEventType.EDIT) {
          let isVoid = 'F'
          if (context.type == context.UserEventType.EDIT) {
            isVoid = rec.getValue('voided')
          }

          if (isVoid == 'F') {
            let fromApi = rec.getValue('custbody_pm_create_from_api')

            if (!fromApi) {
              let checkGoldVatCodeResult = checkGoldVatCode(rec)
              if (checkGoldVatCodeResult) {
                let allItem = getAllItem(rec)
                calAndSetLine(rec, allItem)
              }
            }
          }
        }




        rec.save()
      } catch (error) {
        log.error('Calculte Gold Vat BS error', error)
      }

      // get All Item
      try {
        let lineCount = rec.getLineCount({ sublistId: 'item' })
        for (let i = 0; i < lineCount; i++) {
          let itemname = rec.getSublistValue({ sublistId: 'item', fieldId: 'item', line: i })
        }
      } catch (error) {
        log.error('error', error)
      }
    } catch (error) {
      log.error('Calculte Gold Vat AS error', error)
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
      log.error('searchItem Error', error)
      return []

    }
  }

  function checkGoldVatCode(rec) {
    let result = false
    let searchGoldVatIdResult = searchGoldVatId()

    let lineCount = rec.getLineCount({ sublistId: 'item' })
    for (let i = 0; i < lineCount; i++) {
      let vatCode = rec.getSublistValue({ sublistId: 'item', fieldId: 'taxcode', line: i })
      if (searchGoldVatIdResult.internalId == vatCode) {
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
      let discountItem = []
      let discountPercent = 0
      let searchGoldVatIdResult = searchGoldVatId()
      let subtotalLine = 0

      // Find Discount Item
      for (let i = 0; i < lineCount; i++) {
        let vatCode = rec.getSublistValue({ sublistId: 'item', fieldId: 'taxcode', line: i })
        let itemtype = rec.getSublistValue({ sublistId: 'item', fieldId: 'itemtype', line: i })
        let item_text = rec.getSublistText({ sublistId: 'item', fieldId: 'item', line: i })

        if (item_text == 'Subtotal') {
          subtotalLine = i
          break
        }

        if (itemtype == 'Discount') {
          discountItem.push(getLineValue(rec, i, itemtype, 0, []))
        }
      }

      // for Subtotal Line find Discount Percent
      if (subtotalLine) {
        try {
          let item = rec.getSublistValue({ sublistId: 'item', fieldId: 'item', line: subtotalLine + 1 })
          let itemtype = rec.getSublistValue({ sublistId: 'item', fieldId: 'itemtype', line: subtotalLine + 1 })
          log.debug('item', item)

          if (item && itemtype == 'Discount') {
            let amount = rec.getSublistValue({ sublistId: 'item', fieldId: 'amount', line: subtotalLine })
            let discountAmount = rec.getSublistValue({ sublistId: 'item', fieldId: 'amount', line: subtotalLine + 1 })
            // discountPercent = parseFloat((discountAmount / amount).toFixed(2))
            discountPercent = parseFloat((discountAmount / amount))
          }
        } catch (error) {
          log.error('Subtotal And Discount Error', error)
        }
      }

      for (let i = 0; i < lineCount; i++) {
        let vatCode = rec.getSublistValue({ sublistId: 'item', fieldId: 'taxcode', line: i })
        let itemtype = rec.getSublistValue({ sublistId: 'item', fieldId: 'itemtype', line: i })

        if (searchGoldVatIdResult.internalId == vatCode) {
          log.debug('discountPercent', discountPercent)
          allItem.push(getLineValue(rec, i, itemtype, discountPercent, discountItem))
        }
      }

      log.debug('allItem', allItem)

      let searchItemResult = searchItem(allItem.map(e => e.item))
      allItem = allItem.map((e, i) => {
        let item = searchItemResult.find(f => f.internalId == e.item)

        let nonVatAmt = e.nonVatAmt
        let vatAmt = e.vatAmt
        let exVatAmt = e.exVatAmt
        log.debug('exVatAmt 1', exVatAmt)

        if (nonVatAmt < 0 || vatAmt < 0) {
          log.debug('in condition')
          let labamt = e.amount - e.exVatAmt
          let discount1 = labamt - 53.5 // from min amount 50 + 7% vat
          let discount2 = e.discountTotal - discount1
          exVatAmt = exVatAmt - discount2
          nonVatAmt = 50
          vatAmt = 3.5

          log.debug('exVatAmt', exVatAmt)

          rec.setSublistValue({ sublistId: 'item', fieldId: 'custcol_pm_net_vaule_nonvat', value: nonVatAmt, line: e.line })
          rec.setSublistValue({ sublistId: 'item', fieldId: 'custcol_pm_real_vat_amt', value: vatAmt, line: e.line })
          rec.setSublistValue({ sublistId: 'item', fieldId: 'custcol_pm_gold_value_exempt', value: exVatAmt, line: e.line })

        }

        return { ...e, nonVatAmt, vatAmt, exVatAmt, revenueItem: item.revenueItem }
      })

      log.debug('allItem After Check', allItem)


      let uniqueVal = [...new Set(allItem.map(e => {
        return JSON.stringify(
          {
            revenueItem: e.revenueItem,
            productBrand: e.productBrand,
            location: e.location,
            channel: e.channel,
            brand: e.brand
          }
        )
      }))].map(e => { return JSON.parse(e) })

      log.debug('uniqueVal', uniqueVal)

      // calculate Vat Amount
      uniqueVal = uniqueVal.map(e => {
        let vatAmt = 0
        if (rec.type == 'invoice' || rec.type == 'cashsale') {
          vatAmt = allItem.filter(f => f.revenueItem == e.revenueItem && f.productBrand == e.productBrand && f.location == e.location && f.channel == e.channel && f.brand == e.brand).reduce((a, b) => a + b.vatAmt, 0) * -1
        } else if (rec.type == 'creditmemo' || rec.type == 'cashrefund') {
          vatAmt = allItem.filter(f => f.revenueItem == e.revenueItem && f.productBrand == e.productBrand && f.location == e.location && f.channel == e.channel && f.brand == e.brand).reduce((a, b) => a + b.vatAmt, 0)
        }
        return { ...e, vatAmt }
      })
      return uniqueVal
    } catch (error) {
      log.error('getAllItem error', error)
      return []
    }
  }

  function getLineValue(rec, line, itemtype, discountPercent, discountItem) {
    let count = 0
    if (itemtype == 'Discount') {
      count = 1
    }

    let exceptVat = rec.getSublistValue({ sublistId: 'item', fieldId: 'custcol_pm_gold_weight_exempt', line: line }) || 0
    let dailyGoldRate = rec.getSublistValue({ sublistId: 'item', fieldId: 'custcol_pm_daily_gold_price', line: line }) || 0
    let item = rec.getSublistValue({ sublistId: 'item', fieldId: 'item', line: line })
    let amount = rec.getSublistValue({ sublistId: 'item', fieldId: 'amount', line: line })

    let exVatAmt = dailyGoldRate * exceptVat
    let beforeVatAmt = parseFloat((amount).toFixed(2))
    let nonVatAmt = beforeVatAmt

    log.debug('non non non', nonVatAmt)
    let vatAmt = 0
    let discount = 0
    let discountTotal = 0

    let custbody_pm_create_from_api = rec.getValue('custbody_pm_create_from_api')

    if (!custbody_pm_create_from_api) {
      if (itemtype !== 'Discount') {
        let discountFilter = discountItem.filter(f => f.line == line)
        if (discountFilter.length > 0) {
          discount = discountFilter.map(e => e.amount).reduce((a, b) => parseFloat((a + b).toFixed(2)), 0)
          log.debug('discount', discount)
          nonVatAmt = nonVatAmt + discount
          discountTotal += Math.abs(discount)
        }

        if (discountPercent) {
          discount = parseFloat((nonVatAmt * discountPercent).toFixed(2))
          nonVatAmt = nonVatAmt - discount
          log.debug('discount', discount)

          discountTotal += Math.abs(discount)

        }
        log.debug('nonVatAmt', nonVatAmt)
        log.debug('exVatAmt', exVatAmt)

        nonVatAmt = parseFloat((parseFloat((nonVatAmt - exVatAmt).toFixed(2)) / 1.07).toFixed(2))
        vatAmt = parseFloat((nonVatAmt * 0.07).toFixed(2))

        rec.setSublistValue({ sublistId: 'item', fieldId: 'custcol_pm_net_vaule_nonvat', value: nonVatAmt, line: line })
        rec.setSublistValue({ sublistId: 'item', fieldId: 'custcol_pm_real_vat_amt', value: vatAmt, line: line })
      }
    } else {
      vatAmt = rec.getSublistValue({ sublistId: 'item', fieldId: 'custcol_pm_real_vat_amt', line: line })
    }

    let productBrand = rec.getSublistValue({ sublistId: 'item', fieldId: 'cseg_xpm_product_bn', line: line })
    let location = rec.getSublistValue({ sublistId: 'item', fieldId: 'location', line: line })
    let channel = rec.getSublistValue({ sublistId: 'item', fieldId: 'cseg_pm_channel', line: line })
    let brand = rec.getSublistValue({ sublistId: 'item', fieldId: 'department', line: line })
    let result = { item, amount, exVatAmt, discountTotal, beforeVatAmt, nonVatAmt, vatAmt, productBrand, location, channel, brand, itemtype, line: line - count }
    return result

  }

  function calAndSetLine(rec, item) {
    // Create New Line per unique value
    let brand = rec.getValue('department')
    let location = rec.getValue('location')
    let channel = rec.getValue('cseg_pm_channel')
    let productBrand = rec.getValue('cseg_xpm_product_bn')

    let searchNonVatIdResult = searchNonVatId()
    let searchGoldVatItemResult = searchGoldVatItem()
    item.forEach((e, i) => {
      let lineCount = rec.getLineCount({ sublistId: 'item' })
      rec.setSublistValue({ sublistId: 'item', fieldId: 'item', value: e.revenueItem, line: lineCount + i })
      rec.setSublistValue({ sublistId: 'item', fieldId: 'quantity', value: 1, line: lineCount + i })
      rec.setSublistValue({ sublistId: 'item', fieldId: 'taxcode', value: searchNonVatIdResult.internalId, line: lineCount + i })
      rec.setSublistValue({ sublistId: 'item', fieldId: 'location', value: location, line: lineCount + i })
      rec.setSublistValue({ sublistId: 'item', fieldId: 'department', value: brand, line: lineCount + i })
      rec.setSublistValue({ sublistId: 'item', fieldId: 'cseg_xpm_product_bn', value: productBrand, line: lineCount + i })
      rec.setSublistValue({ sublistId: 'item', fieldId: 'cseg_pm_channel', value: channel, line: lineCount + i })
      rec.setSublistValue({ sublistId: 'item', fieldId: 'amount', value: e.vatAmt, line: lineCount + i })

      // Create Gold Vat Line
      rec.setSublistValue({ sublistId: 'item', fieldId: 'item', value: searchGoldVatItemResult.internalId, line: lineCount + i + 1 })
      rec.setSublistValue({ sublistId: 'item', fieldId: 'quantity', value: 1, line: lineCount + i + 1 })
      rec.setSublistValue({ sublistId: 'item', fieldId: 'taxcode', value: searchNonVatIdResult.internalId, line: lineCount + i })
      rec.setSublistValue({ sublistId: 'item', fieldId: 'location', value: location, line: lineCount + i + 1 })
      rec.setSublistValue({ sublistId: 'item', fieldId: 'department', value: brand, line: lineCount + i + 1 })
      rec.setSublistValue({ sublistId: 'item', fieldId: 'cseg_xpm_product_bn', value: productBrand, line: lineCount + i + 1 })
      rec.setSublistValue({ sublistId: 'item', fieldId: 'cseg_pm_channel', value: channel, line: lineCount + i + 1 })
      rec.setSublistValue({ sublistId: 'item', fieldId: 'amount', value: e.vatAmt * -1, line: lineCount + i + 1 })


    })
  }

  function searchNonVatId() {
    try {
      var salestaxitemSearchObj = search.create({
        type: "salestaxitem",
        filters:
          [
            ["name", "haskeywords", "NONVAT:NON VAT"]
          ],
        columns:
          [
            "internalid",
          ]
      })
      var results = []
      var i = 0
      var resultSet = salestaxitemSearchObj.run();
      do {
        slice = resultSet.getRange({ start: i, end: i + 1000 });
      } while (slice.length >= 1000);

      results = slice.map(e => {
        return {
          internalId: e.getValue('internalid'),
        }
      })

      return results[0];

    } catch (error) {
      log.error('searchNonVatId Error', error)
      return []

    }
  }

  function searchGoldVatId() {
    try {
      var salestaxitemSearchObj = search.create({
        type: "salestaxitem",
        filters:
          [
            ["name", "haskeywords", "GOODS:GOLD"]
          ],
        columns:
          [
            "internalid",
          ]
      })
      var results = []
      var i = 0
      var resultSet = salestaxitemSearchObj.run();
      do {
        slice = resultSet.getRange({ start: i, end: i + 1000 });
      } while (slice.length >= 1000);

      results = slice.map(e => {
        return {
          internalId: e.getValue('internalid'),
        }
      })

      return results[0];

    } catch (error) {
      log.error('searchNonVatId Error', error)
      return []

    }
  }

  function searchGoldVatItem() {
    try {
      var noninventoryitemSearchObj = search.create({
        type: "noninventoryitem",
        filters:
          [
            ["type", "anyof", "NonInvtPart"],
            "AND",
            ["name", "haskeywords", "Gold VAT"]
          ],
        columns:
          [
            'internalid',
          ]
      });
      var results = []
      var i = 0
      var resultSet = noninventoryitemSearchObj.run();
      do {
        slice = resultSet.getRange({ start: i, end: i + 1000 });
      } while (slice.length >= 1000);

      results = slice.map(e => {
        return {
          internalId: e.getValue('internalid'),
        }
      })

      return results[0];

    } catch (error) {
      log.error('noninventoryitemSearchObj Error', error)
      return []

    }
  }

  return {
    beforeLoad: beforeLoad,
    beforeSubmit: beforeSubmit,
    afterSubmit: afterSubmit
  }
});
