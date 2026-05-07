/**
 *@NApiVersion 2.1
 *@NScriptType Suitelet
 */
define(['N/ui/serverWidget'], function (serverWidget) {

  function onRequest(context) {
    if (context.request.method === 'GET') {
      try {
        var form = serverWidget.createForm({
          title: 'Print Tag Asset Number'
        });

        form.clientScriptModulePath = './cs_pm_print_tag_asst_no.js'

        var printButton = form.addButton({
          id: "custpage_print",
          label: 'Print',
          functionName: 'printTagAssetNumber'
        });

        let assetType = form.addField({
          id: 'custpage_asset_type',
          type: serverWidget.FieldType.MULTISELECT,
          label: 'Asset Type',
          source: 'customrecord_ncfar_assettype',
        });


        let branchBrand = form.addField({
          id: 'custpage_branch_brand',
          type: serverWidget.FieldType.SELECT,
          label: 'Branch Brand',
          source: 'department',
        });

        let productBrand = form.addField({
          id: 'custpage_product_brand',
          type: serverWidget.FieldType.SELECT,
          label: 'Product Brand',
          source: 'customrecord_cseg_xpm_product_bn',
        });

        let department = form.addField({
          id: 'custpage_department',
          type: serverWidget.FieldType.SELECT,
          label: 'Department/Location',
          source: 'custrecord_assetlocation',
        });

        let assetNumberFrom = form.addField({
          id: 'custpage_asset_number_from',
          type: serverWidget.FieldType.SELECT,
          label: 'Asset Number From',
          source: 'customrecord_ncfar_asset'
        });

        let assetNumberTo = form.addField({
          id: 'custpage_asset_number_to',
          type: serverWidget.FieldType.SELECT,
          label: 'Asset Number To',
          source: 'customrecord_ncfar_asset'
        });

        let assetNumber = form.addField({
          id: 'custpage_asset_number',
          type: serverWidget.FieldType.MULTISELECT,
          label: 'Asset Number',
          source: 'customrecord_ncfar_asset',
        });

        context.response.writePage(form);
      } catch (error) {
        log.error('Print Tag Asset Number error', error)
      }
    }
  }

  return {
    onRequest: onRequest
  }
});
