/**
 *@NApiVersion 2.1
 *@NScriptType UserEventScript
 */
define([], function () {

  function beforeLoad(context) {

  }

  function beforeSubmit(context) {

  }

  function afterSubmit(context) {
    const rec = context.newRecord;
    try {
      let val = {
        date_created: rec.getText('created'),
        recordtype: rec.getValue('custrecord_pm_error_rec_type'),
        message: rec.getValue('custrecord_pm_error_message'),
        body: rec.getValue('custrecord_pm_error_body'),
      }
      log.debug('val', val)
    } catch (error) {
      log.error('error', error)
    }
  }

  return {
    // beforeLoad: beforeLoad,
    // beforeSubmit: beforeSubmit,
    afterSubmit: afterSubmit
  }
});
