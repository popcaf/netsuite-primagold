/**
 *@NApiVersion 2.x
 *@NScriptType UserEventScript
 */
define([], function () {

  function beforeLoad(context) {

  }

  function beforeSubmit(context) {
    log.debug('test', 'test')
  }

  function afterSubmit(context) {
    log.debug('af test', 'test')

  }


  return {
    // beforeLoad: beforeLoad,
    beforeSubmit: beforeSubmit,
    afterSubmit: afterSubmit
  }
});
