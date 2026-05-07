/**
 *@NApiVersion 2.1
 *@NScriptType ClientScript
 */
define(['N/search', 'N/record'], function (search, record) {

  function pageInit(context) {

  }

  function saveRecord(context) {

  }

  function validateField(context) {

  }

  function fieldChanged(context) {

  }

  function postSourcing(context) {
    const rec = context.currentRecord
    if (context.fieldId == 'item') {
      try {
        let item = rec.getCurrentSublistValue({
          sublistId: lineType(rec),
          fieldId: 'item'
        })
        let itemrec = record.load({ type: 'inventoryitem', id: item })
        let lastSerial = itemrec.getValue('custitem_pm_last_serial_number')
        rec.setCurrentSublistValue({
          sublistId: lineType(rec),
          fieldId: 'custcol_pm_last_serial_number',
          value: lastSerial
        })
      } catch (error) {
        log.error('Last Serial Number Post Sourcing error', error)
      }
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

  function lineType(rec) {
    if (rec.type == 'inventorytransfer' || rec.type == 'inventoryadjustment') {
      return 'inventory'
    } else {
      return 'item'
    }
  }

  return {
    // pageInit: pageInit,
    // saveRecord: saveRecord,
    // validateField: validateField,
    // fieldChanged: fieldChanged,
    postSourcing: postSourcing,
    // lineInit: lineInit,
    // validateDelete: validateDelete,
    // validateInsert: validateInsert,
    // validateLine: validateLine,
    // sublistChanged: sublistChanged
  }
});
