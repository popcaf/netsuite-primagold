/**
 *@NApiVersion 2.x
 *@NScriptType UserEventScript
 */
define([], function() {

  function beforeLoad(context) {
    
  }

  function beforeSubmit(context) {
    
  }

  function afterSubmit(context) {
    const rec = context.newRecord;
    try {
      let val = {
        custrecord_pm_record_parent: rec.getValue('custrecord_pm_record_parent'),
        custrecord_pm_record_start_date: rec.getValue('custrecord_pm_record_start_date'),
        custrecord_pm_record_end_date: rec.getValue('custrecord_pm_record_end_date'),
        custrecord_pm_record_code: rec.getValue('custrecord_pm_record_code'),
        custrecord_pm_record_des: rec.getValue('custrecord_pm_record_des'),
        custrecord_pm_record_updater: rec.getValue('custrecord_pm_record_updater'),
        custrecord_pm_record_date: rec.getValue('custrecord_pm_record_date'),
        internalid: rec.id,
        custrecord_pm_cer_remark: rec.getValue('custrecord_pm_cer_remark'),
        custrecord_pm_record_last_inf: rec.getValue('custrecord_pm_record_last_inf'),
      }
      log.debug('val', val)
    } catch (error) {
      log.error('error', error);
    }
  }

  return {
    // beforeLoad: beforeLoad,
    // beforeSubmit: beforeSubmit,
    afterSubmit: afterSubmit
  }
});
