/**
 *@NApiVersion 2.1
 *@NScriptType UserEventScript
 */
define(['N/ui/serverWidget'], function (serverWidget) {

  function beforeLoad(context) {
    var form = context.form;
    try {

      // // Create HTML Field
      // var htmlField = form.addField({
      //   id: 'custpage_xpm_show_tab_report',
      //   type: serverWidget.FieldType.INLINEHTML,
      //   label: 'XPM Show Tab Report'
      // });

      // // Set HTML Field
      // var html = `<div width="1000px">
      // <iframe src="https://2927704.app.netsuite.com/app/reporting/reportrunner.nl?cr=308&customized=T&whence=" title="description"></iframe>
      // </div>`;
      // htmlField.defaultValue = html;

      // Create Subtab 
      var subtab = form.addTab({
        id: 'custpage_xpm_show_tab_report',
        label: 'XPM Show Tab Report'
      });

      // Subtab in Subtab 1
      var subtab2 = form.addTab({
        id: 'custpage_xpm_show_tab_report2',
        label: 'Report',
        parent: 'custpage_xpm_show_tab_report'
      });

      // Create Subtab Field
      var subtabField = form.addField({
        id: 'custpage_xpm_show_tab_report_a',
        type: serverWidget.FieldType.INLINEHTML,
        label: 'XPM Show Tab Report',
        container: 'custpage_xpm_show_tab_report2'
      });

      // Set Subtab Field
      var html = `<div width="1000px" background-color="red">
      <iframe src="https://2927704.app.netsuite.com/app/reporting/reportrunner.nl?cr=308&customized=T&whence=" width="100%" height="750px" title="description"></iframe>
      </div>`;
      subtabField.defaultValue = html;

      // Subtab in Subtab 2
      var subtab3 = form.addTab({
        id: 'custpage_xpm_show_tab_report3',
        label: 'Saved Searches',
        parent: 'custpage_xpm_show_tab_report'
      });

      // Create Subtab Field
      var subtabField2 = form.addField({
        id: 'custpage_xpm_show_tab_report_b',
        type: serverWidget.FieldType.INLINEHTML,
        label: 'Saved Search',
        container: 'custpage_xpm_show_tab_report3'
      });

      // Set Subtab Field
      var html = `<div width="1000px">
      <iframe src="https://2927704.app.netsuite.com/app/common/search/searchresults.nl?searchtype=Transaction&Transaction_TYPE=%40ALL%40&Transaction_EMPLOYEE=%40ALL%40&Transaction_UNITSTYPE=%40ALL%40&Transaction_TRANDATErange=ALL&Transaction_TRANDATEfrom=&Transaction_TRANDATEfromrel_formattedValue=&Transaction_TRANDATEfromrel=&Transaction_TRANDATEfromreltype=DAGO&Transaction_TRANDATEto=&Transaction_TRANDATEtorel_formattedValue=&Transaction_TRANDATEtorel=&Transaction_TRANDATEtoreltype=DAGO&Transaction_ITEM=12&style=NORMAL&Transaction_TRANDATEmodi=WITHIN&Transaction_TRANDATE=ALL&report=&grid=&searchid=140" width="100%" height="750px" title="description"></iframe>
      </div>`;
      subtabField2.defaultValue = html;

      // Subtab in Subtab 3
      var subtab4 = form.addTab({
        id: 'custpage_xpm_show_tab_report4',
        label: 'Analytic',
        parent: 'custpage_xpm_show_tab_report'
      });

      // Create Subtab Field
      var subtabField3 = form.addField({
        id: 'custpage_xpm_show_tab_report_c',
        type: serverWidget.FieldType.INLINEHTML,
        label: 'Analytic',
        container: 'custpage_xpm_show_tab_report4'
      });

      // Set Subtab Field
      var html = `<div width="1000px">
      <iframe src="https://2927704.app.netsuite.com/app/common/report/report.nl?workbook=1" width="100%" height="750px" title="description"></iframe>
      </div>`;
      subtabField3.defaultValue = html

    } catch (error) {
      log.debug({
        title: 'Error',
        details: error
      });
    }

  }

  function beforeSubmit(context) {

  }

  function afterSubmit(context) {

  }

  return {
    beforeLoad: beforeLoad,
    // beforeSubmit: beforeSubmit,
    // afterSubmit: afterSubmit
  }
});
