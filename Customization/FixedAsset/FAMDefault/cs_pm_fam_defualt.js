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
    const rec = context.currentRecord;
    try {

      var currIndex = rec.getCurrentSublistIndex({
        sublistId: context.sublistId
      });

      var objField = rec.getSublistField({
        sublistId: context.sublistId,
        fieldId: 'cseg_xpm_fam_prd_bn',
        line: currIndex
      });

      objField.isDisabled = true;

    } catch (error) {
      console.error('lineInit', error)
    }
  }

  function validateDelete(context) {

  }

  function validateInsert(context) {

  }

  function validateLine(context) {

  }

  function sublistChanged(context) {

  }

  return {
    // pageInit: pageInit,
    // saveRecord: saveRecord,
    // validateField: validateField,
    // fieldChanged: fieldChanged,
    // postSourcing: postSourcing,
    lineInit: lineInit,
    // validateDelete: validateDelete,
    // validateInsert: validateInsert,
    // validateLine: validateLine,
    // sublistChanged: sublistChanged
  }
});
