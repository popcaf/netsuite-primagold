/**
 *@NApiVersion 2.1
 *@NScriptType ClientScript
 */
define(['N/currentRecord', 'N/url'], function (currentRecord, url) {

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

  function printTagAssetNumber() {
    const rec = currentRecord.get()

    try {
      // console.log('Print Asset Tag')
      let scriptId = {
        scriptId: 'customscript_sl_pm_print_tag_asst_no_ws',
        deploymentId: 'customdeploy_sl_pm_print_tag_asst_no_ws'
      }

      // let assetTpye = rec.getValue('asset_type')
      // let assetNumber = rec.getValue('asset_number')
      // let subsidiary = rec.getValue('subsidiary_field')
      // let department = rec.getValue('department_field')
      // let location = rec.getValue('location_field')



      let params = {
        // asset_type: assetTpye,
        // asset_number: JSON.stringify(assetNumber),
        // subsidiary: subsidiary,
        // department: department,
        // location: location
      }

      let url = getSuiteletUrl(scriptId, params)
      window.onbeforeunload = false
      window.open(url, '_blank')


    } catch (error) {
      console.log('Print Asset Tag Error: ', error)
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

  return {
    printTagAssetNumber: printTagAssetNumber,
    pageInit: pageInit,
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
