/**
 *@NApiVersion 2.1
 *@NScriptType Suitelet
 */
define(['N/record'], function (record) {

  function onRequest(context) {
    if (context.request.method === 'POST') {

      let itemrec = record.load({
        type: 'inventoryitem',
        id: 101,
      });
      itemrec.save()


      context.response.write(JSON.stringify({
        status: 'success',
        message: 'Record updated successfully'
      }));
    }
  }

  return {
    onRequest: onRequest
  }
});
