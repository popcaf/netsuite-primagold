/**
 *@NApiVersion 2.1
 *@NScriptType MapReduceScript
 */
define(['N/runtime', 'N/encode', 'N/file'], function (runtime, encode, file) {

  function getInputData() {
    try {
      // log.debug('run', 'getInputData')
      const data = runtime.getCurrentScript().getParameter({ name: "custscript_mr_pm_test_api_data" })

      // var UTF8EncodedString = encode.convert({
      //   string: data,
      //   inputEncoding: encode.Encoding.BASE_64_URL_SAFE,
      //   outputEncoding: encode.Encoding.UTF_8
      // });

      // log.debug('UTF8EncodedString', UTF8EncodedString)

      let fileObj = file.load({
        id: data
      })

      let fileContent = fileObj.getContents()
      let newData = JSON.parse(fileContent)

      newData.forEach((item, i) => {
        log.debug('i', i)
      })

    } catch (error) {
      log.error('error', error)
    }

    return []
  }

  function map(context) {

  }

  function reduce(context) {

  }

  function summarize(summary) {

  }

  return {
    getInputData: getInputData,
    map: map,
    // reduce: reduce,
    summarize: summarize
  }
});
