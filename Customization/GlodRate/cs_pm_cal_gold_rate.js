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
    const rec = context.currentRecord;
    try {
      if (context.fieldId == 'custrecord_pm_gold_rate_23_buy_t') {
        let rate = rec.getValue('custrecord_pm_gold_rate_23_buy_t')

        let rate24kObj = rate24k(rate)
        console.log('rate24kObj', rate24kObj)
        rec.setValue('custrecord_pm_gold_rate_24_buy', rate24kObj.rate)
        rec.setValue('custrecord_pm_gold_rate_24_buy_gram', rate24kObj.gramrate)

        let rate23kObj = rate23k(rate)
        rec.setValue('custrecord_pm_gold_rate_23_buy', rate23kObj.rate)
        rec.setValue('custrecord_pm_gold_rate_23_buy_gram', rate23kObj.gramrate)

        let rate18kObj = rate18k(rate)
        console.log('rate18kObj', rate18kObj)
        rec.setValue('custrecord_pm_gold_rate_18_buy', rate18kObj.rate)
        rec.setValue('custrecord_pm_gold_rate_18_buy_gram', rate18kObj.gramrate)
        rec.setValue('custrecord_pm_gold_rate_9_buy', Math.round((rate18kObj.rate / 2) * 1000) / 1000)
        rec.setValue('custrecord_pm_gold_rate_9_buy_gram', Math.round(rate18kObj.gramrate / 2 * 1000) / 1000)

      }

    } catch (error) {
      console.log('error', error)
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

  function rate24k(rate) {
    try {
      let gramrate = Math.round(Math.round((rate * (100 - 1.8) / 100) / 15.16, 0) * 100 / 96.5, 0);
      let rate24k = Math.round((gramrate * 15.16) * 1000) / 1000;

      return {
        rate: rate24k,
        gramrate: gramrate
      }
    } catch (error) {
      return {
        rate: 0,
        gramrate: 0
      }
    }
  }

  function rate23k(rate) {
    try {
      let gramrate = Math.round((rate * (100 - 1.8) / 100) / 15.16);
      let rate23k = Math.round((gramrate * 15.16) * 1000) / 1000;
      return {
        rate: rate23k,
        gramrate: gramrate
      }
    } catch (error) {
      return {
        rate: 0,
        gramrate: 0
      }
    }
  }

  function rate18k(rate) {
    try {
      let gramrate = Math.round(Math.round((rate * (100 - 1.8) / 100) / 15.16, 0) * 100 / 96.5, 0) / 100 * 70;
      let rate18k = Math.round((gramrate * 15.16) * 1000) / 1000;
      // v_Rate := ROUND( round( V_GRAM * 15.16, 2) / 100 * 70 , 2);
      return {
        rate: rate18k,
        gramrate: gramrate
      }
    } catch (error) {
      return {
        rate: 0,
        gramrate: 0
      }
    }
  }

  return {
    // pageInit: pageInit,
    // saveRecord: saveRecord,
    // validateField: validateField,
    fieldChanged: fieldChanged,
    // postSourcing: postSourcing,
    // lineInit: lineInit,
    // validateDelete: validateDelete,
    // validateInsert: validateInsert,
    // validateLine: validateLine,
    // sublistChanged: sublistChanged
  }
});
