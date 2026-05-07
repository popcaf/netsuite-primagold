/**
 *@NApiVersion 2.1
 *@NScriptType ClientScript
 */
define([], function () {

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
    const rec = context.currentRecord;
    try {
      if (rec.type == 'customerpayment' || rec.type == 'vendorpayment') return true
      if (context.sublistId !== 'item' && context.sublistId !== 'expense' && context.sublistId !== 'line') return true
      let channel = rec.getCurrentSublistValue({
        sublistId: context.sublistId,
        fieldId: 'cseg_pm_channel'
      })

      if (!channel) {
        alert('Please select Channel');
        return false;
      }

      let productBrand = rec.getCurrentSublistValue({
        sublistId: context.sublistId,
        fieldId: 'cseg_xpm_product_bn'
      })

      if (!productBrand) {
        alert('Please select Product Brand');
        return false;
      }

      return true;


    } catch (error) {
      log.error('validateLine error', error);
    }
  }

  function sublistChanged(context) {

  }

  return {
    // pageInit: pageInit,
    // saveRecord: saveRecord,
    // validateField: validateField,
    // fieldChanged: fieldChanged,
    // postSourcing: postSourcing,
    // lineInit: lineInit,
    // validateDelete: validateDelete,
    // validateInsert: validateInsert,
    validateLine: validateLine,
    // sublistChanged: sublistChanged
  }
});
