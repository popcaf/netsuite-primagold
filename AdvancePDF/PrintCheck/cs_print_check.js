/**
 *@NApiVersion 2.1
 *@NScriptType ClientScript
 */
define(['N/url', 'N/https', 'N/currentRecord'], function (url, https, currentRecord) {

  function pageInit(context) {

  }

  function saveRecord(context) {
    const rec = context.currentRecord

    let lineCount = rec.getLineCount({
      sublistId: 'custpage_sublist'
    })

    let arr = []

    if (lineCount > 0) {

      for (let i = 0; i < lineCount; i++) {
        let print = rec.getSublistValue({
          sublistId: 'custpage_sublist',
          fieldId: 'custpage_print',
          line: i
        })

        if (print) {
          let id = rec.getSublistValue({
            sublistId: 'custpage_sublist',
            fieldId: 'custpage_internalid',
            line: i
          })
          arr.push(id)
        }

      }

    }

    console.log('arr', arr)


    if (arr.length == 0) {
      alert('Please select at least one record.')
      return false
    }

    let redirectscript = {
      scriptId: 'customscript_sl_xv1_print_check_page',
      deploymentId: 'customdeploy_sl_xv1_print_check_page'
    }

    let account = rec.getValue('custpage_account')
    let firstnumber = rec.getValue('custpage_check_number')
    let lastnumber = rec.getValue('custpage_last_check_number')
    let btof = rec.getValue('custpage_print_back_to_front')

    let params = {
      'print': true,
      data: JSON.stringify(arr),
      account: account,
      firstnumber: firstnumber,
      lastnumber: lastnumber,
      btof: btof
    }

    let redirecurl = getSuiteletUrl(redirectscript, params)
    window.open(redirecurl)
    window.onbeforeunload = false

    let redirectscript2 = {
      scriptId: 'customscript_sl_xv1_print_check_page',
      deploymentId: 'customdeploy_sl_xv1_print_check_page'
    }

    let params2 = {}

    let redirecurl2 = getSuiteletUrl(redirectscript2, params2)
    window.onbeforeunload = false
    window.open(redirecurl2, '_self')

    return false
  }

  function validateField(context) {

  }

  function fieldChanged(context) {
    const rec = context.currentRecord

    if (context.fieldId == 'custpage_account') {

      let account = rec.getValue('custpage_account')

      let redirectscript = {
        scriptId: 'customscript_sl_xv1_print_check_page',
        deploymentId: 'customdeploy_sl_xv1_print_check_page'
      }

      let params = {
        'account': account,
      }

      let redirecurl = getSuiteletUrl(redirectscript, params)
      window.onbeforeunload = false
      window.open(redirecurl, '_self')
    }

    if (context.sublistId = 'custpage_sublist' && context.fieldId == 'custpage_print') {
      let lineCount = rec.getLineCount({
        sublistId: 'custpage_sublist'
      })
      let count = 0
      if (lineCount > 0) {

        for (let i = 0; i < lineCount; i++) {
          let print = rec.getSublistValue({
            sublistId: 'custpage_sublist',
            fieldId: 'custpage_print',
            line: i
          })

          if (print) {
            count++
          }
        }
      }

      if (count > 0) {
        let numb = rec.getValue('custpage_check_number')

        if (count == 1) {
          rec.setValue({
            fieldId: 'custpage_last_check_number',
            value: numb
          })
        } else {
          rec.setValue({
            fieldId: 'custpage_last_check_number',
            value: numb + count - 1
          })
        }

      } else {
        rec.setValue({
          fieldId: 'custpage_last_check_number',
          value: ''
        })
      }


    }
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

  function printCheque(id,account) {
    const rec = currentRecord.get()
    console.log('rec', rec)

    let redirectscript = {
      scriptId: 'customscript_sl_xv1_print_check_page',
      deploymentId: 'customdeploy_sl_xv1_print_check_page'
    }

    let tranaccount = account
    console.log('tranaccount', tranaccount)

    let params = {
      'print': true,
      data: JSON.stringify([id]),
      tranaccount: tranaccount ? tranaccount : ''
    }

    let redirecurl = getSuiteletUrl(redirectscript, params)
    window.open(redirecurl)

  }

  function getSuiteletUrl(suitelet, params) {
    let output = url.resolveScript({
      scriptId: suitelet.scriptId,
      deploymentId: suitelet.deploymentId,
      // returnExternalUrl: true,
      params: params
    })
    return output
  }

  return {
    // pageInit: pageInit,
    saveRecord: saveRecord,
    // validateField: validateField,
    fieldChanged: fieldChanged,
    printCheque: printCheque
    // postSourcing: postSourcing,
    // lineInit: lineInit,
    // validateDelete: validateDelete,
    // validateInsert: validateInsert,
    // validateLine: validateLine,
    // sublistChanged: sublistChanged
  }
});
