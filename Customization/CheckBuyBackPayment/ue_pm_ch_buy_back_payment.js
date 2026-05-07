/**
 *@NApiVersion 2.1
 *@NScriptType UserEventScript
 */
define(['N/record', 'N/transaction'], function (record, transaction) {

  function beforeLoad(context) {
    const rec = context.newRecord;
    const form = context.form;
    try {
      // Add Button for Bill
      if (rec.type === 'vendorbill') {
        if (context.type === context.UserEventType.VIEW) {
          let billtype = rec.getValue('custbody_xpm_bill_use_for_type');
          let approvalstatus = rec.getValue('approvalstatus');
          let retdoc = rec.getValue('custbody_xpm_ret_cheque_payment_doc');

          if (billtype == '3' && approvalstatus == '2' && !retdoc) {
            form.addButton({
              id: 'custpage_add_bill',
              label: 'Buy Back Payment',
              functionName: 'buyBack'
            });
            form.clientScriptModulePath = './cs_pm_ch_buy_back_payment.js';
          }
        }
      }

      if (rec.type == 'check' || rec.type == 'cheque') {
        if (context.type === context.UserEventType.CREATE) {
          let params = context.request.parameters;
          let tranid = params.tranid;
          log.debug(params, 'params');

          let tranrec = record.load({
            type: 'vendorbill',
            id: tranid,
            isDynamic: true
          });

          setHeader(rec, tranrec);
          setExpenseLine(rec, tranrec);
        }
      }

    } catch (error) {
      log.error({
        title: 'Error in beforeLoad',
        details: error
      });
    }
  }

  function beforeSubmit(context) {

  }

  function afterSubmit(context) {
    const rec = context.newRecord;
    const form = context.form;
    try {
      // Add Button for Bill
      if (rec.type === 'vendorbill') {
        // Function Void
        let tranrec = record.load({
          type: 'vendorbill',
          id: rec.id,
          isDynamic: true
        });
        let isVoid = tranrec.getValue('voided');
        let tranid = rec.getValue('custbody_xpm_ret_cheque_payment_doc')


        if (isVoid == 'T') {
          // var voidCheck = transaction.void({
          //   type: transaction.Type.CHECK,
          //   id: tranid
          // });

          log.debug('voidCheck', 'voidCheck');

          let tranrec = record.load({
            type: record.Type.CHECK,
            id: tranid,
          })

          // Set exepnse amoount to 0

          let lineCount = tranrec.getLineCount({
            sublistId: 'expense'
          });

          for (let i = 0; i < lineCount; i++) {
            tranrec.setSublistValue({
              sublistId: 'expense',
              fieldId: 'amount',
              line: i,
              value: 0
            });
          }

          tranrec.setValue('memo', 'VOID')
          tranrec.save()
        }
      }

      if (rec.type == 'check' || rec.type == 'cheque') {
        if (context.type === context.UserEventType.CREATE) {
          let tranid = rec.getValue('custbody_xpm_ret_cheque_payment_doc')

          let tranrec = record.load({
            type: 'vendorbill',
            id: tranid,
            isDynamic: true
          });

          tranrec.setValue('custbody_xpm_ret_cheque_payment_doc', rec.id);

          tranrec.save()

        }
      }


    } catch (error) {
      log.error({
        title: 'Error in afterSubmit',
        details: error
      });
    }
  }

  function setHeader(rec, tranrec) {
    let fieldIds = [
      'entity',
      // 'trandate',
      'tranid',
      'memo',
      'account',
      'department',
      'cseg_xpm_product_bn',
      'location',
      'csegtaxbranch',
      'cseg_pm_channel',
      'currency',
      'billaddresslist',
      'duedate'

    ]

    let venorBankPayment = [
      'custbody_inpth_payment_method',
      'custbody_xpm_prompt_pay_no',
      'custbody_inpth_chqeue_name',
      'custbody_inpth_ac_payee_only',
      'custbody_inpth_bank_acc_no',
      'custbody_inpth_bank_acc_name',
      'custbody_inpth_bank_name',
      'custbody_inpth_bank_branch',
    ]

    fieldIds = fieldIds.concat(venorBankPayment);

    fieldIds.forEach(function (fieldId) {
      let value = tranrec.getValue(fieldId);

      if (value) {
        if (fieldId == 'billaddresslist') {
          rec.setValue({
            fieldId: 'payeeaddresslist',
            value: value
          });
        } else if (fieldId == 'tranid') {
          rec.setValue({
            fieldId: 'custbody_xpm_reference_doc_no',
            value: value
          });
        } 
        else if (fieldId == 'duedate') {
          rec.setValue({
            fieldId: 'trandate',
            value: value
          });
        }
        
        else {


          rec.setValue({
            fieldId: fieldId,
            value: value
          });
        }
      }
    });

    rec.setValue('custbody_xpm_approval_status', '2');
    rec.setValue('custbody_xpm_ret_cheque_payment_doc', tranrec.id);

  }

  function setExpenseLine(rec, tranrec) {
    let lineCount = tranrec.getLineCount({
      sublistId: 'expense'
    });

    let sublistFieldIds = [
      'account',
      'amount',
      'taxcode',
      // 'taxrate1',
      // 'tax1amt',
      'cseg_xpm_product_bn',
      'cseg_pm_channel',
      'department',
      'location',
      'csegtaxbranch',
      'memo'
    ]

    for (let i = 0; i < lineCount; i++) {
      sublistFieldIds.forEach(function (fieldId, index) {
        let value = tranrec.getSublistValue({
          sublistId: 'expense',
          fieldId: fieldId,
          line: i
        });
        if (value) {
          if (fieldId == 'amount') {
            value = Math.abs(value); // Set amount to negative
          }
          rec.setSublistValue({
            sublistId: 'expense',
            fieldId: fieldId,
            line: i,
            value: value
          });
        }
      })
    }
  }

  return {
    beforeLoad: beforeLoad,
    beforeSubmit: beforeSubmit,
    afterSubmit: afterSubmit
  }
});
