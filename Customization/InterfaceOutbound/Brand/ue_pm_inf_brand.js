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
        // id: rec.id,
        name: rec.getValue('name'),
        is_active: rec.getValue('isinactive'),
        parent_branch_brand: rec.getValue('parent'),
        description: rec.getValue('custrecord_pm_short_des'),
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
