/**
 *@NApiVersion 2.1
 *@NScriptType ClientScript
 */
define(['N/url', 'N/file'], function (url, file) {

  function pageInit(context) {

  }

  function saveRecord(context) {

  }

  function validateField(context) {

  }

  function fieldChanged(context) {
    const rec = context.currentRecord;

    if (context.fieldId == 'custpage_subsidiary') {
      var subsidiary = rec.getValue({
        fieldId: 'custpage_subsidiary'
      })

      params = {
        comp: subsidiary
      }

      var scriptId = {
        scriptId: 'customscript_sl_stock_card_ui_vx',
        deploymentId: 'customdeploy_sl_stock_card_ui_vx',
      }

      var suiteurl = getSuitevarUrl(scriptId, params)

      window.onbeforeunload = false
      window.open(suiteurl, '_self')
    }

    if (context.fieldId == 'custpage_item') {

      var location = rec.getValue('custpage_location')
      var startdate = rec.getValue('custpage_start_date')
      var enddate = rec.getValue('custpage_end_date')
      var item = rec.getValue('custpage_item')
      var product = rec.getValue('custpage_product')
      var transactionType = rec.getValue('custpage_transaction_type')

      console.log('location', location)

      params = {
        location: JSON.stringify(location),
        startdate: startdate,
        enddate: enddate,
        item: item,
        product: product,
        transactionType: transactionType
      }

      var scriptId = {
        scriptId: 'customscript_sl_stock_card_ui_vx',
        deploymentId: 'customdeploy_sl_stock_card_ui_vx',
      }
      var suiteurl = getSuitevarUrl(scriptId, params)

      window.onbeforeunload = false
      window.open(suiteurl, '_self')
    }

  }

  function postSourcing(context) {

  }

  function lineInit(context) {

  }

  function validateDevare(context) {

  }

  function validateInsert(context) {

  }

  function validateLine(context) {

  }

  function sublistChanged(context) {

  }

  function getSuitevarUrl(suitevar, params) {
    var output = url.resolveScript({
      scriptId: suitevar.scriptId,
      deploymentId: suitevar.deploymentId,
      // returnExternalUrl: true,
      params: params
    })
    return output
  }

  function downloadFile(fileUrl) {
    // console.log('fileUrl', fileUrl)
    // fileUrl = JSON.parse(fileUrl);

    var scheme = 'https://';
    var host = url.resolveDomain({
      hostType: url.HostType.APPLICATION
    });


    window.open(scheme + host + fileUrl.url, '_blank');
  }

  function goBack() {
    var scriptId = {
      scriptId: 'customscript_sl_stock_card_ui_vx',
      deploymentId: 'customdeploy_sl_stock_card_ui_vx',
    }

    var suiteurl = getSuitevarUrl(scriptId, {})

    window.onbeforeunload = false
    window.open(suiteurl, '_self')
  }

  return {
    pageInit: pageInit,
    // saveRecord: saveRecord,
    // validateField: validateField,
    fieldChanged: fieldChanged,
    downloadFile: downloadFile,
    goBack: goBack,
    // postSourcing: postSourcing,
    // lineInit: lineInit,
    // validateDevare: validateDevare,
    // validateInsert: validateInsert,
    // validateLine: validateLine,
    // sublistChanged: sublistChanged
  }
});
