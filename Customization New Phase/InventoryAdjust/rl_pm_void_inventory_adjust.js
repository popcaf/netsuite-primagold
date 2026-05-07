/**
 *@NApiVersion 2.1
 *@NScriptType Restlet
 */
define(['N/record', 'N/search'], function (record, search) {

  function _get(context) {

  }

  function _post(context) {
    if (context.documentnumber) {
      let searchInternalIdResult = searchInternalId(context.documentnumber);
      // Void Inventory Adjustment
      var inventoryAdjustmentRecord = record.load({
        type: record.Type.INVENTORY_ADJUSTMENT,
        id: searchInternalIdResult[0].internalId,
        isDynamic: true
      });

      inventoryAdjustmentRecord.setValue({
        fieldId: 'memo',
        value: 'Voided'
      });

      let lineCount = inventoryAdjustmentRecord.getLineCount({
        sublistId: 'inventory'
      });

      for (let i = 0; i < lineCount; i++) {
        inventoryAdjustmentRecord.selectLine({
          sublistId: 'inventory',
          line: i
        });

        inventoryAdjustmentRecord.setCurrentSublistValue({
          sublistId: 'inventory',
          fieldId: 'adjustqtyby',
          value: 0
        });

        inventoryAdjustmentRecord.commitLine({
          sublistId: 'inventory'
        });
      }

      inventoryAdjustmentRecord.save({
        ignoreMandatoryFields: true,
        enableSourcing: false,
      });

      try {
        createLog('Transaction', 'POST', context, { internalId: searchInternalIdResult[0].internalId }, 'Inventory Adjustment')
      } catch (error) {
        log.error('Create Log Error', error)
      }
    } else {
      throw 'Missing internalId';
    }
  }

  function _put(context) {

  }

  function _delete(context) {

  }

  function searchInternalId(doc) {
    try {
      const transactionSearchObj = search.create({
        type: "transaction",
        filters:
          [
            ["numbertext", "is", doc],
            "AND",
            ["mainline", "is", "T"]
          ],
        columns:
          [
            "internalid",
            "tranid"
          ]
      });

      var results = [];
      const pagedData = transactionSearchObj.runPaged({ pageSize: 1000 });
      pagedData.pageRanges.forEach(function (pageRange) {
        const page = pagedData.fetch({ index: pageRange.index });
        page.data.forEach(function (result) {
          results.push({
            internalId: result.getValue({
              name: "internalid",
            }),
            tranId: result.getValue({
              name: "tranid",
            })
          });
        });
      });
      return results;
    } catch (error) {
      log.error('searchInternalId error', error)
      return []
    }
  }

  function createLog(type, method, body, response, transtype) {
    try {
      let rec = record.create({
        type: 'customrecord_pm_api_log',
        isDynamic: true
      })

      rec.setText('custrecord_pm_api_log_rec_type', type)
      rec.setText('custrecord_pm_api_log_method', method)
      rec.setValue('custrecord_pm_api_transfer_type', 1)
      rec.setValue('custrecord_pm_api_log_body', JSON.stringify(body))
      rec.setValue('custrecord_pm_api_log_response', JSON.stringify(response))
      rec.setText('custrecord_pm_api_log_trans_type', transtype)

      rec.save()
    } catch (error) {
      log.error('createLog error', error)
    }
  }


  return {
    // get: _get,
    post: _post,
    // put: _put,
    // delete: _delete
  }
});
