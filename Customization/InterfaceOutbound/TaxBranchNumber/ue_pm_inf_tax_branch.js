/**
 *@NApiVersion 2.1
 *@NScriptType UserEventScript
 */
define([], function () {

  function beforeLoad(context) {

  }

  function beforeSubmit(context) {

  }

  function afterSubmit(context) {
    const rec = context.newRecord;
    try {

      let address1 = rec.getValue('custrecord_inpth_address1');
      let address2 = rec.getValue('custrecord_inpth_address2');
      let city = rec.getValue('custrecord_inpth_city');
      let state = rec.getValue('custrecord_inpth_state');
      let zip = rec.getValue('custrecord_inpth_zip');

      let address = address1 + ' ' + address2 + ' ' + city + ' ' + state + ' ' + zip;

      // address eng
      let nameeng = rec.getValue('custrecord_inpth_taxlegalnameeng');
      let address_eng1 = rec.getValue('custrecord_inpth_address1eng');
      let address_eng2 = rec.getValue('custrecord_inpth_address2eng');
      let city_eng = rec.getValue('custrecord_inpth_cityeng');
      let state_eng = rec.getValue('custrecord_inpth_state_eng');
      let zip_eng = rec.getValue('custrecord_inpth_zipcode_eng');

      let address_eng = nameeng + ' ' + address_eng1 + ' ' + address_eng2 + ' ' + city_eng + ' ' + state_eng;

      let val = {
        name: rec.getValue('name'),
        is_active: rec.getValue('isinactive'),
        filter_by: rec.getValue('cseg_pm_channel_filterby_location'),
        tax_legal_name: rec.getValue('custrecord_inpth_taxlegalname'),
        branch_code: rec.getValue('custrecord_inpth_branchcode'),
        address: address,
        wht_no: rec.getValue('custrecord_inpth_whtcerno'),
        tax_id: rec.getValue('custrecord_inpth_taxid'),
        phone: rec.getValue('custrecord_inpth_tel'),
        fax: rec.getValue('custrecord_inpth_fax'),
        address_eng: address_eng,
        zip_eng: zip_eng,
      }
      log.debug('val', val)
    } catch (error) {
      log.error('error', error);
    }
  }

  return {
    // beforeLoad: beforeLoad,
    // beforeSubmit: beforeSubmit,
    afterSubmit: afterSubmit
  }
});
