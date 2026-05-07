/**
 *@NApiVersion 2.1
 *@NScriptType ClientScript
 */
define(['N/currentRecord', 'N/runtime'], function (currentRecord, runtime) {

  function pageInit(context) {

  }

  function saveRecord(context) {

  }

  function validateField(context) {

  }

  function fieldChanged(context) {

  }

  function postSourcing(context) {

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

  function buyBack() {
    const record = currentRecord.get();
    try {
      const id = record.id;
      const type = record.type;
      const url = '/app/accounting/transactions/check.nl?tranid=' + id;
      window.location.href = url;
    } catch (error) {
      console.log('Error in buyBack: ', error);
    }
  }
  return {
    pageInit: pageInit,
    buyBack: buyBack,
    // saveRecord: saveRecord,
    // validateField: validateField,
    // fieldChanged: fieldChanged,
    // postSourcing: postSourcing,
    // lineInit: lineInit,
    // validateDelete: validateDelete,
    // validateInsert: validateInsert,
    // validateLine: validateLine,
    // sublistChanged: sublistChanged
  }
});
