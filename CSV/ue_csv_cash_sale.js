/**
 *@NApiVersion 2.1
 *@NScriptType UserEventScript
 */
define(['N/record'], function (record) {

  function beforeLoad(context) {


  }

  function beforeSubmit(context) {

  }

  function afterSubmit(context) {
    const rec = record.load({
      type: context.newRecord.type,
      id: context.newRecord.id
    })
    try {


      let getItem = getAllLine(rec, 'item')

      getItem.forEach((item, index) => {
        let locrec = record.create({
          type: 'customrecord_inpth_tax_wht_transaction',
          isDynamic: true
        })

        locrec.setValue('custrecord_inpth_tax_wht_trans_parent', rec.id)
        locrec.setValue('custrecord_inpth_tax_wht_trans_item', item.item)
        locrec.setValue('custrecord_inpth_tax_wht_trans_origamt', item.amount)
        locrec.setValue('custrecord_inpth_tax_wht_trans_whtbamt', item.amount)
        locrec.setValue('custrecord_inpth_tax_wht_trans_taxamt', item.taxamount)
        locrec.setValue('custrecord_inpth_tax_wht_line_id', item.uuid)

        locrec.save({ ignoreMandatoryFields: true })

      })
      rec.save()
    } catch (error) {
      log.error('beforeSubmit error', error)
    }
  }

  function getAllLine(rec, type) {
    let allItem = []
    let lineCount = rec.getLineCount({ sublistId: type })
    if (lineCount > 0) {
      for (let i = 0; i < lineCount; i++) {
        let item = rec.getSublistValue({ fieldId: 'item', sublistId: type, line: i })
        let uuidField = rec.getSublistValue({ fieldId: 'custcol_pm_last_serial_number', sublistId: type, line: i })
        let amount = rec.getSublistValue({ fieldId: 'amount', sublistId: type, line: i })
        let taxamount = rec.getSublistValue({ fieldId: 'tax1amt', sublistId: type, line: i })

        if (!uuidField) {
          let uuid = create_UUID()
          rec.setSublistValue({ sublistId: type, fieldId: 'custcol_inpth_uuid_line', value: uuid, line: i })
        }
        uuidField = rec.getSublistValue({ fieldId: 'custcol_inpth_uuid_line', sublistId: type, line: i })
        allItem.push({
          item: item,
          uuid: uuidField,
          amount: amount,
          taxamount: taxamount,
        })
      }
    }
    return allItem
  }

  function create_UUID() {
    var dt = new Date().getTime();
    // var uuid = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
    var uuid = 'xxxxxxxx'.replace(/[xy]/g, function (c) {
      var r = (dt + Math.random() * 16) % 16 | 0;
      dt = Math.floor(dt / 16);
      return (c == 'x' ? r : (r & 0x3 | 0x8)).toString(16);
    });
    return uuid;
  }

  return {
    // beforeLoad: beforeLoad,
    // beforeSubmit: beforeSubmit,
    afterSubmit: afterSubmit
  }
});
