/**
 *@NApiVersion 2.1
 *@NScriptType ClientScript
 */
define(['N/url', 'N/record', 'N/currentRecord', 'N/search'], function (url, record, currentRecord, search) {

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

  function printReport() {
    const record = currentRecord.get();
    try {
      let scriptId = {
        scriptId: 'customscript_sl_pm_stock_report_ws',
        deploymentId: 'customdeploy_sl_pm_stock_report_ws'
      }

      if (!record.getValue('custpage_report_type')) {
        alert('Please select report type')
        return false
      }

      if (!record.getValue('custpage_date')) {
        alert('Please select date')
        return false
      }

      let param = {
        custpage_report_type: record.getValue('custpage_report_type'),
        custpage_date: record.getText('custpage_date'),
        custpage_location: JSON.stringify(record.getValue('custpage_location')[0] != '' ? record.getValue('custpage_location') : []),
        print_type:'pdf'
      }

      console.log('param', param)

      let url = getSuiteletUrl(scriptId, param)
      window.onbeforeunload = false
      window.open(url)
    } catch (error) {
      console.log('Error in printReport: ', error);
    }
  }

  function exportReport() {
    const record = currentRecord.get();
    try {
      let scriptId = {
        scriptId: 'customscript_sl_pm_stock_report_ws',
        deploymentId: 'customdeploy_sl_pm_stock_report_ws'
      }

      if (!record.getValue('custpage_report_type')) {
        alert('Please select report type')
        return false
      }

      if (!record.getValue('custpage_date')) {
        alert('Please select date')
        return false
      }

      let param = {
        custpage_report_type: record.getValue('custpage_report_type'),
        custpage_date: record.getText('custpage_date'),
        custpage_location: JSON.stringify(record.getValue('custpage_location')[0] != '' ? record.getValue('custpage_location') : []),
        print_type: 'excel'
      }

      console.log('param', param)

      let url = getSuiteletUrl(scriptId, param)
      window.onbeforeunload = false
      window.open(url)
    } catch (error) {
      console.log('Error in printReport: ', error);
    }
  }

  function getSuiteletUrl(suitelet, params) {
    let output = url.resolveScript({
      scriptId: suitelet.scriptId,
      deploymentId: suitelet.deploymentId,
      // returnExternalUrl: true,
      params: params //ส่งไปให้หา sl[suitelet]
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


  return {
    pageInit: pageInit,
    printReport: printReport,
    exportReport: exportReport,
    downloadFile: downloadFile,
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
