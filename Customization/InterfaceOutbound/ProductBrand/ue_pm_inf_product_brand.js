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
        parent: rec.getValue('parent'),
        filter_by: rec.getText('cseg_xpm_product_bn_filterby_department'),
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
