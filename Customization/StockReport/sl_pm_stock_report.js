/**
 *@NApiVersion 2.1
 *@NScriptType Suitelet
 */
define(['N/ui/serverWidget'], function (serverWidget) {

  function onRequest(context) {
    if (context.request.method === 'GET') {
      const form = serverWidget.createForm({
        title: 'Stock Report'
      });

      form.clientScriptModulePath = './cs_pm_stock_report.js';

      // Add Button to Generate Report
      form.addButton({
        id: 'custpage_generate_report',
        label: 'Generate Report',
        functionName: 'printReport()'
      });

      // Add Button to Export Report
      form.addButton({
        id: 'custpage_export_report',
        label: 'Export Report',
        functionName: 'exportReport()'
      });

      // Report type field
      let type = form.addField({
        id: 'custpage_report_type',
        type: serverWidget.FieldType.SELECT,
        label: 'Report Type',
        source: 'customlist_report_type'
      });

      type.isMandatory = true;

      let typeOptions = [
        { value: '1', text: 'รายงานแจกแจงผลิตภัณฑ์' },
        { value: '2', text: 'รายงานแจกแจงชนิดสินค้า' },
        { value: '3', text: 'รายงานสต็อกคงเหลือตามสาขา' },
        { value: '4', text: 'รายงานสต็อกคงเหลือตามสาขา (แจกแจงรายชิ้น)' }
      ]

      type.addSelectOption({
        value: '',
        text: ''
      })

      typeOptions.forEach(option => {
        type.addSelectOption({
          value: option.value,
          text: option.text
        })
      })

      let date = form.addField({
        id: 'custpage_date',
        type: serverWidget.FieldType.DATE,
        label: 'As of Date'
      })

      date.isMandatory = true;

      let locationField = form.addField({
        id: 'custpage_location',
        type: serverWidget.FieldType.MULTISELECT,
        label: 'Location',
        source: 'location'
      });


      // const sublist = form.addSublist({
      //   id: 'custpage_sublist',
      //   type: serverWidget.SublistType.LIST,
      //   label: 'Stock Report'
      // });

      // sublist.addField({
      //   id: 'custpage_product_code',
      //   type: serverWidget.FieldType.TEXT,
      //   label: 'Product Code'
      // });

      // sublist.addField({
      //   id: 'custpage_sub_model',
      //   type: serverWidget.FieldType.TEXT,
      //   label: 'Sub Model'
      // });

      // sublist.addField({
      //   id: 'custpage_location',
      //   type: serverWidget.FieldType.SELECT,
      //   label: 'Location',
      //   source: 'location'
      // });

      // sublist.addField({
      //   id: 'custpage_quantity',
      //   type: serverWidget.FieldType.INTEGER,
      //   label: 'Quantity'
      // });

      // sublist.addField({
      //   id: 'custpage_weight',
      //   type: serverWidget.FieldType.FLOAT,
      //   label: 'Weight'
      // });

      // sublist.addField({
      //   id: 'custpage_price',
      //   type: serverWidget.FieldType.CURRENCY,
      //   label: 'Price'
      // });

      context.response.writePage(form);
    }
  }

  return {
    onRequest: onRequest
  }
});
