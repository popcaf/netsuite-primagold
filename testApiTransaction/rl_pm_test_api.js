/**
 *@NApiVersion 2.1
 *@NScriptType Restlet
 */
define(['N/task', 'N/encode', 'N/file'], function (task, encode, file) {

  function _get(context) {
    log.debug('context', context)

    return JSON.stringify({
      status: 'success',
      message: 'Successfully Updated'
    })
    
  }

  function _post(context) {
    try {
      if (context.length == 0) {
        return {
          status: 'error',
          message: 'No Data'
        }
      }

      // context.forEach((item) => {
      //   log.debug('item no', item.no)
      // })
      // log.debug('context', JSON.stringify(context).length)

      // let type = [...new Set(context.map(e => e.type))]

      // let newData = type.map((t) => {
      //   let data = context.filter((c) => c.type == t)
      //   return [
      //     {
      //       t,
      //       // data: JSON.stringify(data),
      //       l: JSON.stringify(data).length
      //     }
      //   ]
      // })

      // newData.forEach((item) => {
      //   log.debug('item', item)
      // })

      // var base64EncodedString = encode.convert({
      //   string: JSON.stringify(context),
      //   inputEncoding: encode.Encoding.UTF_8,
      //   outputEncoding: encode.Encoding.BASE_64_URL_SAFE
      // });

      // log.debug('base64EncodedString', base64EncodedString)
      // log.debug('base64EncodedString', base64EncodedString.length)

      // var UTF8EncodedString = encode.convert({
      //   string: base64EncodedString,
      //   inputEncoding: encode.Encoding.BASE_64,
      //   outputEncoding: encode.Encoding.UTF_8
      // });

      // log.debug('UTF8EncodedString', UTF8EncodedString)




      // Save all context in text file
      // var fileObj = file.create({
      //   name: 'test.txt',
      //   fileType: file.Type.PLAINTEXT,
      //   contents: JSON.stringify(context)
      // });

      // fileObj.folder = -15;

      // var fileId = fileObj.save();

      var mapReduceTask = task.create({
        taskType: task.TaskType.MAP_REDUCE,
        scriptId: 'customscript_mr_pm_test_api',
        deploymentId: 'customdeploy_mr_pm_test_api',
        params: {
          'custscript_mr_pm_test_api_data': JSON.stringify(context),
        }
      });
      // var taskId = mapReduceTask.submit();

      return {
        status: 'success',
        message: 'Successfully Updated'
      }
    } catch (error) {
      log.debug('Transaction Integation Error', error)
      return {
        status: 'error',
        message: error.message
      }
    }
  }

  function _put(context) {

  }

  function _delete(context) {

  }

  return {
    get: _get,
    // post: _post,
    // put: _put,
    // delete: _delete
  }
});
