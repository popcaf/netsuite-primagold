/**
 * @NApiVersion 2.1
 * @NScriptType MapReduceScript
 */
define(['N/record', 'N/search', 'N/runtime', 'N/email', 'N/file', 'N/encode', 'N/xml', 'N/url'],
    function (record, search, runtime, email, file, encode, xml, url) {
        var UNIT_MASTER_DATA = {};
        var BEGINNING_BALANCE_MASTER_DATA = {}
        var dataForReport = [];
        var moveMentData = [];

        function getInputData() {
            try {
                var locationFilters = runtime.getCurrentScript().getParameter({
                    name: 'custscript_stock_card_location_vx'
                }).split('\u0005');

                log.debug('locationFilters', locationFilters)

                var startDate = runtime.getCurrentScript().getParameter({
                    name: 'custscript_stock_card_start_vx'
                });


                var paramStartDate = startDate;
                if (typeof (startDate) != 'string') {
                    var dd = String(startDate.getDate());
                    var mm = String(startDate.getMonth()); //January is 0!
                    var yyyy = startDate.getFullYear();
                    paramStartDate = dd + '/' + mm + '/' + yyyy;
                }

                var endDate = runtime.getCurrentScript().getParameter({
                    name: 'custscript_stock_card_end_vx'
                });
                var paramEndDate = endDate;
                if (typeof (endDate) != 'string') {
                    var dd = String(endDate.getDate());
                    var mm = String(endDate.getMonth()); //January is 0!
                    var yyyy = endDate.getFullYear();
                    paramEndDate = dd + '/' + mm + '/' + yyyy;
                }
                //TODO: if locationFilters empty, override it.


                UNIT_MASTER_DATA = getUnitMasterData();
                log.debug('UNIT_MASTER_DATA', JSON.stringify(UNIT_MASTER_DATA))

                var allAccount = searchAccountRelateStockCard()
                // log.debug('allAccount', JSON.stringify(allAccount))

                getBeginningBalance(locationFilters.map(e => e), paramStartDate, allAccount);
                getMovementBalance(locationFilters.map(e => e), paramStartDate, paramEndDate, allAccount);

                return [BEGINNING_BALANCE_MASTER_DATA];
            } catch (ex) {
                log.error('getInputData error: ', JSON.stringify(ex));
            }
        }

        function map(context) {
            context.write({
                key: 'movementdata',
                value: context.value,
            });

        }

        function summarize(context) {

            context.output.iterator().each(function (key, value) {
                if (key == 'movementdata') {
                    BEGINNING_BALANCE_MASTER_DATA = JSON.parse(value);
                }
                return true;
            });
            //Add code for summary details
            var fileUrl = generateExcelFile();


            // get file url and send email
        }

        /**
         * hardcoded string for init excel file in XML format
         * @returns string
         */
        function getExcelFileHeader() {
            var excelFileHeader = '<?xml version="1.0"?><?mso-application progid="Excel.Sheet"?>';
            excelFileHeader += '<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" ';
            excelFileHeader += 'xmlns:o="urn:schemas-microsoft-com:office:office" ';
            excelFileHeader += 'xmlns:x="urn:schemas-microsoft-com:office:excel" ';
            excelFileHeader += 'xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet" ';
            excelFileHeader += 'xmlns:html="http://www.w3.org/TR/REC-html40">';
            return excelFileHeader;
        }

        /**
         * hardcoded 'CSS' style in the XML format for excel file
         * @returns string
         */
        function getStyleFile() {
            var styleFile = '<Styles>' +
                '<Style ss:ID="s27"> ' +
                ' <Alignment ss:Horizontal="Center" ss:Vertical="Bottom" ss:WrapText="1"/>' +
                '  <Borders>' +
                '  <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1"/>' +
                '  <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#000000"/>' +
                '  <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#000000"/>' +
                '  <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#000000"/>' +
                '  </Borders>' +
                ' </Style>' +
                '<Style ss:ID="s19">' + //for file header, center no border
                '<Alignment ss:Horizontal="Center" ss:Vertical="Center" ss:WrapText="1"/>' +
                '</Style>' +
                '<Style ss:ID="s20">' + // for table header center and border
                '<Alignment ss:Horizontal="Center" ss:Vertical="Center" ss:WrapText="1"/>' +
                '<Borders>' +
                '    <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1"' +
                '    ss:Color="#000000"/>' +
                '    <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1"' +
                '    ss:Color="#000000"/>' +
                '    <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1"' +
                '    ss:Color="#000000"/>' +
                '    <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1"' +
                '    ss:Color="#000000"/>' +
                '</Borders>' +
                '</Style>' +
                '<Style ss:ID="s21">' +
                '<Alignment ss:Horizontal="Center" ss:Vertical="Center" ss:WrapText="1"/>' +
                '<Borders>' +
                '    <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1"' +
                '    ss:Color="#000000"/>' +
                '    <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1"' +
                '    ss:Color="#000000"/>' +
                '    <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1"' +
                '    ss:Color="#000000"/>' +
                '    <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1"' +
                '    ss:Color="#000000"/>' +
                '</Borders>' +
                '  <NumberFormat ss:Format="#,##0.00"/>' +
                '</Style>' +
                '<Style ss:ID="s22">' +
                '<Alignment ss:Horizontal="Center" ss:Vertical="Center" ss:WrapText="1"/>' +
                '<Borders>' +
                '</Borders>' +
                '  <NumberFormat ss:Format="#,##0.00"/>' +
                '</Style>' +
                '<Style ss:ID="s21header">' +
                '<Alignment ss:Horizontal="Center" ss:Vertical="Top" ss:WrapText="1"/>' +
                '<Borders>' +
                '    <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1"' +
                '    ss:Color="#000000"/>' +
                '    <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1"' +
                '    ss:Color="#000000"/>' +
                '    <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1"' +
                '    ss:Color="#000000"/>' +
                '    <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1"' +
                '    ss:Color="#000000"/>' +
                '</Borders>' +
                '  <NumberFormat ss:Format="#,##0.00"/>' +
                '</Style>' +
                '</Styles> ';
            return styleFile;
        }

        function getReportHeaderInformation() {
            var reportHeaderInformation = {};
            reportHeaderInformation.companyNameText = 'Prima Gold';

            var locationId = runtime.getCurrentScript().getParameter({
                name: 'custscript_stock_card_location_vx'
            });
            if (locationId) {
                var locationQuery = search.lookupFields({
                    type: record.Type.LOCATION,
                    id: locationId,
                    columns: ['name']
                })
                reportHeaderInformation.location = locationQuery.name;
            }

            var startDate = runtime.getCurrentScript().getParameter({
                name: 'custscript_stock_card_start_vx'
            });
            var endDate = runtime.getCurrentScript().getParameter({
                name: 'custscript_stock_card_end_vx'
            });
            reportHeaderInformation.startDate = startDate;
            reportHeaderInformation.endDate = endDate;
            if (typeof (startDate) != 'string') {
                var dd = String(startDate.getDate());
                var mm = convertMonthtoTHMonth(parseInt(endDate.getMonth())); //January is 0!
                var yyyy = startDate.getFullYear() + 543;
                reportHeaderInformation.startDate = dd + ' ' + mm + ' ' + yyyy;

                var dd = String(endDate.getDate());
                var mm = convertMonthtoTHMonth(parseInt(endDate.getMonth())); //January is 0!
                var yyyy = endDate.getFullYear() + 543;
                reportHeaderInformation.endDate = dd + ' ' + mm + ' ' + yyyy;
            } else {
                var thStartDate = startDate.split('/');
                var thEndDate = endDate.split('/');
                reportHeaderInformation.startDate = thStartDate[0] + ' ' + convertMonthtoTHMonth(parseInt(thStartDate[1] - 1)) + ' ' + parseInt(parseInt(thStartDate[2]) + 543);
                reportHeaderInformation.endDate = thEndDate[0] + ' ' + convertMonthtoTHMonth(parseInt(thEndDate[1]) - 1) + ' ' + parseInt(parseInt(thEndDate[2]) + 543);
            }

            return reportHeaderInformation
        }

        function convertMonthtoTHMonth(month) {
            switch (month) {
                case 0:
                    return 'ม.ค.'
                case 1:
                    return 'ก.พ.'
                case 2:
                    return 'มี.ค.'
                case 3:
                    return 'เม.ย'
                case 4:
                    return 'พ.ค.'
                case 5:
                    return 'มิ.ย.'
                case 6:
                    return 'ก.ค.'
                case 7:
                    return 'ส.ค.'
                case 8:
                    return 'ก.ย.'
                case 9:
                    return 'ต.ค.'
                case 10:
                    return 'พ.ย.'
                case 11:
                    return 'ธ.ค.'
                default:
                    return 'มีเหรอ'
            }

        }
        /**
         * report header section
         * @param {object} headercontent
         * @returns
         */
        function getReportHeaderSection(headercontent) {
            var reportHeaderSection =
                '<Worksheet ss:Name="Sheet1"><Table>' +
                '<Row><Cell ss:StyleID="s20" ss:MergeAcross="19" ><Data ss:Type="String">รายงานเคลื่อนไหวสินค้า</Data></Cell> </Row>' +
                '<Row><Cell ss:StyleID="s20" ss:MergeAcross="19" ><Data ss:Type="String">' + xml.escape({ xmlText: headercontent.companyNameText }) + '</Data></Cell> </Row>' +
                '<Row><Cell ss:StyleID="s20" ss:MergeAcross="19" ><Data ss:Type="String">ตั้งแต่วันที่ : ' + xml.escape({ xmlText: headercontent.startDate }) + ' ถึงวันที่ ' + xml.escape({ xmlText: headercontent.endDate }) + '</Data></Cell> </Row>' +
                '<Row><Cell ss:StyleID="s20" ss:MergeAcross="19" ><Data ss:Type="String">Location : ' + xml.escape({ xmlText: headercontent.location }) + '</Data></Cell> </Row><Row> </Row>';

            return reportHeaderSection
        }


        /**
         * create table header
         *
         * @returns
         */
        function getContentTableHeaderSection() {
            var contentTableHeaderSection =
                '<Row>' +
                '<Cell ss:MergeDown="1" ss:StyleID="s20"><Data ss:Type="String">Location</Data></Cell> ' +
                '<Cell ss:MergeDown="1" ss:StyleID="s20"><Data ss:Type="String">รหัสสินค้า</Data></Cell> ' +
                '<Cell ss:MergeDown="1" ss:StyleID="s20"><Data ss:Type="String">ชื่อสินค้า</Data></Cell> ' +
                '<Cell ss:MergeDown="1" ss:StyleID="s20"><Data ss:Type="String">ประเภทเอกสาร</Data></Cell> ' +
                '<Cell ss:MergeDown="1" ss:StyleID="s20"><Data ss:Type="String">วันที่เอกสาร</Data></Cell> ' +
                '<Cell ss:MergeDown="1" ss:StyleID="s20"><Data ss:Type="String">เลขที่เอกสาร</Data></Cell> ' +
                '<Cell ss:MergeDown="1" ss:StyleID="s20"><Data ss:Type="String">เจ้าหนี้/ลูกหนี้</Data></Cell> ' +
                '<Cell ss:MergeDown="1" ss:StyleID="s20"><Data ss:Type="String">Serial No.</Data></Cell> ' +
                '<Cell ss:MergeDown="1" ss:StyleID="s20"><Data ss:Type="String">น้ำหนัก</Data></Cell> ' +
                '<Cell ss:MergeDown="1" ss:StyleID="s20"><Data ss:Type="String">หน่วยนับ</Data></Cell> ' +
                '<Cell ss:MergeAcross="2" ss:StyleID="s20"><Data ss:Type="String">รับ</Data></Cell> ' +
                '<Cell ss:MergeAcross="2" ss:StyleID="s20"><Data ss:Type="String">จ่าย</Data></Cell> ' +
                '<Cell ss:MergeAcross="2" ss:StyleID="s20"><Data ss:Type="String">คงเหลือ</Data></Cell> ' +
                '<Cell ss:MergeDown="1" ss:StyleID="s20"><Data ss:Type="String">หมายเหตุ</Data></Cell> ' +
                '</Row>' +
                '<Row>' +
                '<Cell ss:Index="11" ss:StyleID="s20"><Data ss:Type="String">ปริมาณ</Data></Cell> ' +
                '<Cell ss:StyleID="s20"><Data ss:Type="String">ต้นทุน</Data></Cell> ' +
                '<Cell ss:StyleID="s20"><Data ss:Type="String">มูลค่า</Data></Cell> ' +
                '<Cell ss:StyleID="s20"><Data ss:Type="String">ปริมาณ</Data></Cell> ' +
                '<Cell ss:StyleID="s20"><Data ss:Type="String">ต้นทุน</Data></Cell> ' +
                '<Cell ss:StyleID="s20"><Data ss:Type="String">มูลค่า</Data></Cell> ' +
                '<Cell ss:StyleID="s20"><Data ss:Type="String">ปริมาณ</Data></Cell> ' +
                '<Cell ss:StyleID="s20"><Data ss:Type="String">ต้นทุน</Data></Cell> ' +
                '<Cell ss:StyleID="s20"><Data ss:Type="String">มูลค่า</Data></Cell> ' +
                '</Row>';
            return contentTableHeaderSection;
        }

        function addEmptyCell(cell) {
            if (cell == undefined) cell = 1;
            var emptycellContent = '';
            for (var i = 0; i < cell; i++) {
                emptycellContent += '<Cell ss:StyleID="s21"><Data ss:Type="String"></Data></Cell> '
            }
            return emptycellContent;
        }
        /**
         * convert data object to excel row content
         *
         * @param {object} data
         * @returns
         */
        function generateContentRow(data) {
            var beginningQty = data.beginningBalance.qty;
            var beginningCost = data.beginningBalance.qty == 0 ? 0 : data.beginningBalance.cost / data.beginningBalance.qty;
            var beginingValue = beginningCost == 0 ? 0 : data.beginningBalance.cost;
            log.debug('data', data)
            if (isNaN(beginningQty)) {
                beginningQty = 0;
            }
            if (isNaN(beginningCost)) {
                beginningCost = 0;
            }
            if (isNaN(beginingValue)) {
                beginingValue = 0;
            }

            var rowContent = '<Row>' +
                '<Cell ss:StyleID="s21"><Data ss:Type="String">' + xml.escape({ xmlText: data.location }) + '</Data></Cell> ' +
                '<Cell ss:StyleID="s21"><Data ss:Type="String">' + xml.escape({ xmlText: data.itemCode }) + '</Data></Cell> ' +
                '<Cell ss:StyleID="s21"><Data ss:Type="String">' + xml.escape({ xmlText: data.itemName }) + '</Data></Cell> ' +
                addEmptyCell(17) +
                '</Row>';
            rowContent += '<Row>' +
                '<Cell ss:StyleID="s21" ss:Index="4"><Data ss:Type="String"></Data></Cell> ' +
                '<Cell ss:StyleID="s21" ><Data ss:Type="String"></Data></Cell> ' +
                '<Cell ss:StyleID="s21" ss:Index="6"><Data ss:Type="String">Beginning Balance</Data></Cell> ' +
                addEmptyCell(3) +
                '<Cell ss:StyleID="s21" ><Data ss:Type="String">' + xml.escape({ xmlText: data.unit }) + '</Data></Cell> ' +
                addEmptyCell(6) +
                '<Cell ss:StyleID="s21" ss:Index="17" ><Data ss:Type="Number">' + round(beginningQty).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '</Data></Cell> ' +
                '<Cell ss:StyleID="s21"  ><Data ss:Type="Number">' + round(beginningCost) + '</Data></Cell> ' +
                '<Cell ss:StyleID="s21"  ><Data ss:Type="Number">' + round(beginingValue) + '</Data></Cell> ' +
                addEmptyCell() +
                '</Row>';

            var transactionList = data.transactions;
            transactionList.forEach(function (trx) {
                // trandate: '1/1/1964',
                // documentNumber: 'GD411-21-0363',
                // entity: 'ห้างหุ้นส่วนจำกัด ธงชัยการไฟฟ้า',
                // type: 'inbound',
                // qty: 10,
                // cost: 1000.50

                if (isNaN(beginningQty)) {
                    beginningQty = 0;
                }
                if (isNaN(beginningCost)) {
                    beginningCost = 0;
                }
                if (isNaN(beginingValue)) {
                    beginingValue = 0;
                }
                if (trx.type == 'inbound') {// positive number, inbound
                    var tmpInbound = addInboundLine(trx, data.unit, beginningQty, beginingValue);
                    rowContent += tmpInbound.rowContent;
                    beginningQty = tmpInbound.beginningQty;
                    beginningCost = tmpInbound.beginningCost;
                    beginingValue = tmpInbound.beginingValue
                } else {// negative number, outbound
                    var tmpOutbound = addOutboundLine(trx, data.unit, beginningQty, beginingValue);
                    rowContent += tmpOutbound.rowContent;
                    beginningQty = tmpOutbound.beginningQty;
                    beginningCost = tmpOutbound.beginningCost;
                    beginingValue = tmpOutbound.beginingValue
                }
            });
            if (isNaN(beginningQty)) {
                beginningQty = 0;
            }
            if (isNaN(beginningCost)) {
                beginningCost = 0;
            }
            if (isNaN(beginingValue)) {
                beginingValue = 0;
            }
            rowContent += '<Row>' +
                '<Cell ss:StyleID="s21" ss:Index="4"><Data ss:Type="String"></Data></Cell> ' +
                '<Cell ss:StyleID="s21" ><Data ss:Type="String"></Data></Cell> ' +
                '<Cell ss:StyleID="s21" ss:Index="6"><Data ss:Type="String">Ending Balance</Data></Cell> ' +
                addEmptyCell(3) +
                '<Cell ss:StyleID="s21" ><Data ss:Type="String">' + xml.escape({ xmlText: data.unit }) + '</Data></Cell> ' +
                addEmptyCell(6) +
                '<Cell ss:StyleID="s21" ss:Index="17" ><Data ss:Type="Number">' + round(beginningQty) + '</Data></Cell> ' +
                '<Cell ss:StyleID="s21"  ><Data ss:Type="Number">' + round(beginningCost) + '</Data></Cell> ' +
                '<Cell ss:StyleID="s21"  ><Data ss:Type="Number">' + round(beginingValue) + '</Data></Cell> ' +
                addEmptyCell() +
                '</Row>';
            return rowContent;
        }

        function addInboundLine(trx, unit, beginningQty, beginingValue) {

            var thisValue = Math.abs(trx.rate * trx.qty);
            var newBeginningQty = beginningQty + Math.abs(trx.qty);
            var newValue = round(parseFloat(beginingValue) + parseFloat(thisValue));
            var newCost = newValue / newBeginningQty;
            if (newBeginningQty == 0) {
                newCost = 0;
                newValue = 0;
            }
            if (isNaN(newCost)) {
                newCost = 0;
            }
            if (isNaN(newValue)) {
                newValue = 0;
            }

            var content = '<Row>' +
                '<Cell ss:StyleID="s21" ss:Index="4"><Data ss:Type="String">' + xml.escape({ xmlText: trx.recordtype }) + '</Data></Cell> ' +
                '<Cell ss:StyleID="s21"><Data ss:Type="String">' + xml.escape({ xmlText: trx.trandate }) + '</Data></Cell> ' +
                '<Cell ss:StyleID="s21"><Data ss:Type="String">' + xml.escape({ xmlText: trx.documentNumber }) + '</Data></Cell> ' +
                '<Cell ss:StyleID="s21"><Data ss:Type="String">' + xml.escape({ xmlText: trx.entity }) + '</Data></Cell> ' +
                '<Cell ss:StyleID="s21"><Data ss:Type="String">' + xml.escape({ xmlText: trx.serialno }) + '</Data></Cell> ' +
                '<Cell ss:StyleID="s21"><Data ss:Type="String">' + xml.escape({ xmlText: trx.weight }) + '</Data></Cell> ' +
                '<Cell ss:StyleID="s21"><Data ss:Type="String">' + xml.escape({ xmlText: unit }) + '</Data></Cell> ' +
                '<Cell ss:StyleID="s21" ss:Index="11" ><Data ss:Type="Number">' + round(trx.qty) + '</Data></Cell> ' +
                '<Cell ss:StyleID="s21" ><Data ss:Type="Number">' + round(trx.rate) + '</Data></Cell> ' +
                '<Cell ss:StyleID="s21" ><Data ss:Type="Number">' + round(trx.rate * trx.qty) + '</Data></Cell> ' +
                addEmptyCell(3) +
                '<Cell ss:StyleID="s21"  ss:Index="17" ><Data ss:Type="Number">' + round(newBeginningQty) + '</Data></Cell> ' +
                '<Cell ss:StyleID="s21" ><Data ss:Type="Number">' + round(newCost) + '</Data></Cell> ' +
                '<Cell ss:StyleID="s21" ><Data ss:Type="Number">' + round(newValue) + '</Data></Cell> ' +
                addEmptyCell() +
                '</Row>';


            var resultObj = {
                rowContent: content,
                beginningQty: newBeginningQty,
                beginningCost: newCost,
                beginingValue: newValue
            }
            return resultObj;

        }

        function addOutboundLine(trx, unit, beginningQty, beginningValue) {
            var thisValue = round(trx.rate * trx.qty);

            var newBeginningQty = beginningQty - Math.abs(trx.qty);
            var newValue = round(beginningValue) - thisValue;

            var newCost = round(newValue / newBeginningQty);
            if (newBeginningQty == 0) {
                newCost = 0;
                newValue = 0;
            }
            if (isNaN(newCost)) {
                newCost = 0;
            }
            if (isNaN(newValue)) {
                newValue = 0;
            }
            var content = '<Row>' +
                '<Cell ss:StyleID="s21" ss:Index="4"><Data ss:Type="String">' + xml.escape({ xmlText: trx.recordtype }) + '</Data></Cell> ' +
                '<Cell ss:StyleID="s21"><Data ss:Type="String">' + xml.escape({ xmlText: trx.trandate }) + '</Data></Cell> ' +
                '<Cell ss:StyleID="s21"><Data ss:Type="String">' + xml.escape({ xmlText: trx.documentNumber }) + '</Data></Cell> ' +
                '<Cell ss:StyleID="s21"><Data ss:Type="String">' + xml.escape({ xmlText: trx.entity }) + '</Data></Cell> ' +
                '<Cell ss:StyleID="s21"><Data ss:Type="String">' + xml.escape({ xmlText: trx.serialno }) + '</Data></Cell> ' +
                '<Cell ss:StyleID="s21"><Data ss:Type="Number">' + xml.escape({ xmlText: trx.weight }) + '</Data></Cell> ' +
                '<Cell ss:StyleID="s21"><Data ss:Type="String">' + xml.escape({ xmlText: unit }) + '</Data></Cell> ' +
                addEmptyCell(3) +
                '<Cell ss:StyleID="s21" ss:Index="14" ><Data ss:Type="Number">' + round(trx.qty) + '</Data></Cell> ' +
                '<Cell ss:StyleID="s21" ><Data ss:Type="Number">' + round(trx.rate) + '</Data></Cell> ' +
                '<Cell ss:StyleID="s21" ><Data ss:Type="Number">' + round(trx.rate * trx.qty) + '</Data></Cell> ' +
                '<Cell ss:StyleID="s21" ><Data ss:Type="Number">' + round(newBeginningQty) + '</Data></Cell> ' +
                '<Cell ss:StyleID="s21" ><Data ss:Type="Number">' + round(newCost) + '</Data></Cell> ' +
                '<Cell ss:StyleID="s21" ><Data ss:Type="Number">' + round(newValue) + '</Data></Cell> ' +
                addEmptyCell() +
                '</Row>';


            var resultObj = {
                rowContent: content,
                beginningQty: newBeginningQty,
                beginningCost: newCost,
                beginingValue: newValue
            }
            return resultObj;

        }

        function generateExcelFile() {
            var excelFileHeader = getExcelFileHeader();
            var styleFile = getStyleFile();
            var headerData = getReportHeaderInformation();
            var reportHeaderSection = getReportHeaderSection(headerData);
            var contentTableHeaderSection = getContentTableHeaderSection();


            var rowContent = '';

            let keys = Object.keys(BEGINNING_BALANCE_MASTER_DATA);


            Object.keys(BEGINNING_BALANCE_MASTER_DATA).forEach(function (item) {
                rowContent += generateContentRow(BEGINNING_BALANCE_MASTER_DATA[item]);
            })



            var xmlString = excelFileHeader;
            xmlString += styleFile;
            xmlString += reportHeaderSection;
            xmlString += contentTableHeaderSection;
            xmlString += rowContent;

            var sheetEnd = '</Table></Worksheet></Workbook>';
            xmlString += sheetEnd;
            var base64EncodedString = encode.convert({
                string: xmlString,
                inputEncoding: encode.Encoding.UTF_8,
                outputEncoding: encode.Encoding.BASE_64
            });

            var today = new Date();
            var dd = today.getDate();
            var mm = today.getMonth() + 1; //January is 0!
            var yyyy = today.getFullYear();
            if (dd < 10) dd = '0' + dd;
            if (mm < 10) mm = '0' + mm;
            today = dd + mm + yyyy;
            var xlsFile = file.create({
                name: 'stock_card_report_' + today + '_' + runtime.getCurrentUser().id + '.xls',
                fileType: file.Type.EXCEL,
                contents: base64EncodedString,
                folder: -15,
            })

            var fileId = xlsFile.save();
            var fileObj = file.load({
                id: fileId
            });

            // Save File

            let stId = runtime.getCurrentScript().getParameter({
                name: 'custscript_stock_card_id_vx'
            });

            var stRec = record.load({
                type: 'customrecord_inpth_stock_card_status',
                id: stId
            });

            stRec.setValue({
                fieldId: 'custrecord_inpth_stc_status',
                value: 'Success'
            });

            stRec.setValue({
                fieldId: 'custrecord_inpth_stc_file',
                value: fileId
            });

            stRec.save();

            // var scheme = 'https://';
            // var host = url.resolveDomain({
            //     hostType: url.HostType.APPLICATION
            // });

            // var myBaseURL = scheme + host;
            // log.audit({
            //     title: 'fileId',
            //     details: 'fileId=' + fileId + ', fileObj.url=' + myBaseURL + fileObj.url
            // })
            // if (fileObj) {
            //     email.send({
            //         author: runtime.getCurrentUser().id,// default system
            //         recipients: runtime.getCurrentUser().email,
            //         subject: 'Stock Card Report.',
            //         body: 'Please see the attachment or you may download it here ' + myBaseURL + fileObj.url,
            //         attachments: [fileObj],

            //     });
            // }
            return fileObj.url
        }

        /**
         * replace null value with empty space
         * @param {object} row
         * @returns
         */
        function replaceNull(row) {
            var objKeys = Object.keys(row);
            objKeys.forEach(function (key) {
                if (null == row[key]) {
                    row[key] = '';

                }
            })
            return row;
        }

        /**
         * get unit type and their conversion rate for that paticular type
         * e.g. in quantity, will have following unit PC, TAB, BOX30, BOX60. each unit will have multipler to their base unit.
         * @returns object
         */
        function getUnitMasterData() {
            var finalResult = {};
            var unitstypeSearchObj = search.create({
                type: "unitstype",
                filters: [
                    ["isinactive", "is", "F"]
                ],
                columns: [
                    search.createColumn({
                        name: "internalid",
                        sort: search.Sort.ASC
                    }),
                    "name",
                    "unitname",
                    "conversionrate",
                    "abbreviation",
                    search.createColumn({
                        name: "baseunit",
                        sort: search.Sort.DESC
                    })
                ]
            });
            var allresults = getAllResults(unitstypeSearchObj);
            allresults.forEach(function (result) {
                var isBase = result.getValue({
                    name: "baseunit"
                })
                var unitConversionRate = result.getValue({
                    name: "conversionrate"
                })
                var unitParent = result.getValue({
                    name: "name"
                })
                var unitName = result.getValue({
                    name: "unitname"
                })

                if (!finalResult.hasOwnProperty(unitParent) && isBase) {
                    finalResult[unitParent] = {};
                    finalResult[unitParent][unitName] = unitConversionRate;
                } else {
                    finalResult[unitParent][unitName] = unitConversionRate;
                }
            })

            return finalResult;
        }

        /**
         * utility function to process savesearch when there are more than 4000 rows returned
         * @param {object} searchObj
         * @returns
         */
        function getAllResults(searchObj) {
            var results = searchObj.run();
            var searchResults = [];
            var searchid = 0;
            do {
                var resultslice = results.getRange({
                    start: searchid,
                    end: searchid + 1000
                });
                resultslice.forEach(function (slice) {
                    searchResults.push(slice);
                    searchid++;
                });
            } while (resultslice.length >= 1000);
            return searchResults;
        }

        function round(value) {
            var decimals = 2;

            if (value != value || !value || value == 'NaN') {
                value = 0;
            }

            return Number(Math.round(value + 'e' + decimals) + 'e-' + decimals).toFixed(decimals);

        }

        function getBeginningBalance(locationFilters, startDate, account) {
            var transactionSearchObj = search.create({
                type: "transaction",
                filters:
                    [
                        ["item.type", "anyof", "InvtPart"],
                        "AND",
                        ["type", "anyof", "VendCred", "Check", "CustCred", "InvAdjst", "InvTrnfr", "InvWksht", "CustInvc", "ItemShip", "ItemRcpt", "TrnfrOrd"],
                        "AND",
                        // ["account", "anyof", ["429", "1339"]],
                        // ["account", "anyof", account],
                        // "AND",
                        ["posting", "is", "T"],
                        "AND",
                        [[["createdfrom.type", "anyof", "VendAuth"], "AND", ["memo", "isnot", "Cost of Sales Adjustment"]], "OR", [["createdfrom.type", "noneof", "VendAuth"], "AND", [["memo", "isnot", "Cost of Sales Adjustment"]]], "OR", [["createdfrom.type", "anyof", "@NONE@"], "AND", ["memo", "isnot", "Cost of Sales Adjustment"]]],
                        "AND",
                        ["mainline", "is", "F"],
                        "AND",
                        ["location", "anyof", locationFilters],
                        "AND",
                        ["trandate", "before", startDate],
                    ],
                columns:
                    [
                        search.createColumn({
                            name: "item",
                            sort: search.Sort.ASC
                        }),
                        search.createColumn({
                            name: "displayname",
                            join: "item",
                        }),
                        search.createColumn({
                            name: "trandate",
                            sort: search.Sort.ASC
                        }),
                        "type",
                        "tranid",
                        "quantity",
                        "amount",
                        "entity",
                        "account",
                        "rate",
                        search.createColumn({
                            name: "unitstype",
                            join: "item"
                        }),
                        search.createColumn({
                            name: "stockunit",
                            join: "item"
                        }),
                        "unit",
                        "line",
                        "quantityuom",
                        "location"
                    ]
            });
            var allResults = getAllResults(transactionSearchObj);

            allResults.forEach(function (result) {
                try {
                    var primaryUnitType = result.getText({ name: 'unitstype', join: 'item' });
                    var primaryStockUnit = result.getText({ name: 'stockunit', join: 'item' });
                    var baseQtyMultiplier = 1
                    var unitTransactionValue = 1;

                    try {
                        baseQtyMultiplier = parseInt(UNIT_MASTER_DATA[primaryUnitType][primaryStockUnit]) ? parseInt(UNIT_MASTER_DATA[primaryUnitType][primaryStockUnit]) : 1;
                        var unitTransaction = result.getValue({ name: 'unit' });
                        if (unitTransaction) {
                            unitTransactionValue = (UNIT_MASTER_DATA[primaryUnitType][unitTransaction]) ? parseInt(UNIT_MASTER_DATA[primaryUnitType][unitTransaction]) : 1;
                        }
                    } catch (error) {
                        // log.error('in getBeginningBalance baseQtyMultiplier error', error)
                    }
                    var realQtyMultiplier = unitTransactionValue * baseQtyMultiplier;
                    var itemCode = result.getText({ name: 'item' });
                    var location = result.getText({ name: 'location' });
                    var objVal = BEGINNING_BALANCE_MASTER_DATA[itemCode];

                    let hasLocation = false;
                    hasLocation = objVal && objVal.location == location;

                    if (BEGINNING_BALANCE_MASTER_DATA.hasOwnProperty(itemCode) && hasLocation) {
                        var newqty = result.getValue({ name: 'quantityuom' });
                        newqty = parseInt(newqty) || 0;
                        var newcost = result.getValue({ name: 'amount' });
                        newcost = parseFloat(newcost) || 0;
                        BEGINNING_BALANCE_MASTER_DATA[itemCode].beginningBalance.qty = parseInt(BEGINNING_BALANCE_MASTER_DATA[itemCode].beginningBalance.qty) + parseInt(newqty * realQtyMultiplier)
                        BEGINNING_BALANCE_MASTER_DATA[itemCode].beginningBalance.cost = parseFloat(BEGINNING_BALANCE_MASTER_DATA[itemCode].beginningBalance.cost) + newcost;

                    } else {
                        var tmpItem = {
                            itemCode: itemCode,
                            itemName: result.getValue({ name: 'displayname', join: 'item' }),
                            unit: primaryStockUnit,
                            beginningBalance: {
                                qty: result.getValue({ name: 'quantityuom' }) * realQtyMultiplier,
                                cost: result.getValue({ name: 'amount' })
                            },
                            transactions: [],
                            location: result.getText({ name: 'location' })
                        };

                        BEGINNING_BALANCE_MASTER_DATA[itemCode] = tmpItem;
                    }
                } catch (error) {
                    log.error('in getBeginningBalance result loop error', error)
                }


            })
            log.debug({
                title: 'BEGINNING_BALANCE_MASTER_DATA',
                details: JSON.stringify(BEGINNING_BALANCE_MASTER_DATA)
            })

            log.debug('end of getBeginningBalance')
            return;
        }

        function getMovementBalance(locationFilters, startDate, endDate, account) {
            log.audit({
                title: 'getMovementBalance param',
                details: 'locationFilters=' + locationFilters + ', startDate=' + startDate + ', endDate=' + endDate
            })
            var transactionSearchObj = search.create({
                type: "transaction",
                filters:
                    [
                        ["item.type", "anyof", "InvtPart"],
                        "AND",
                        ["type", "anyof", "VendCred", "Check", "CustCred", "InvAdjst", "InvTrnfr", "InvWksht", "CustInvc", "ItemShip", "ItemRcpt", "TrnfrOrd"],
                        // "AND",
                        // ["account", "anyof", account],
                        // ["account", "anyof", ["429", "1339"]],
                        "AND",
                        ["posting", "is", "T"],
                        "AND",
                        [[["createdfrom.type", "anyof", "VendAuth"], "AND", ["memo", "isnot", "Cost of Sales Adjustment"]], "OR", [["createdfrom.type", "noneof", "VendAuth"], "AND", [["memo", "isnot", "Cost of Sales Adjustment"]]], "OR", [["createdfrom.type", "anyof", "@NONE@"], "AND", ["memo", "isnot", "Cost of Sales Adjustment"]]],
                        "AND",
                        ["mainline", "is", "F"],
                        "AND",
                        ["location", "anyof", locationFilters],
                        "AND",
                        ["trandate", "within", startDate, endDate]
                    ],
                columns:
                    [
                        search.createColumn({
                            name: "item",
                            sort: search.Sort.ASC
                        }),
                        search.createColumn({
                            name: "displayname",
                            join: "item",
                        }),
                        search.createColumn({
                            name: "trandate",
                            sort: search.Sort.ASC
                        }),
                        "type",
                        "tranid",
                        "quantity",
                        "amount",
                        "entity",
                        "rate",
                        search.createColumn({
                            name: "unitstype",
                            join: "item"
                        }),
                        search.createColumn({
                            name: "stockunit",
                            join: "item"
                        }),
                        "unit",
                        "line",
                        "quantityuom",
                        search.createColumn({
                            name: "inventorynumber",
                            join: "inventoryDetail"
                        }),
                        'custcol_xpm_item_weight',
                        'location'
                    ]
            });
            var allResults = getAllResults(transactionSearchObj);
            var processedOrder = {};
            allResults.forEach(function (result) {
                try {


                    var primaryUnitType = result.getText({ name: 'unitstype', join: 'item' });
                    var primaryStockUnit = result.getText({ name: 'stockunit', join: 'item' });
                    var baseQtyMultiplier = 1
                    var unitTransactionValue = 1;

                    try {
                        baseQtyMultiplier = parseInt(UNIT_MASTER_DATA[primaryUnitType][primaryStockUnit]) ? parseInt(UNIT_MASTER_DATA[primaryUnitType][primaryStockUnit]) : 1;
                        var unitTransaction = result.getValue({ name: 'unit' });
                        if (unitTransaction) {
                            unitTransactionValue = (UNIT_MASTER_DATA[primaryUnitType][unitTransaction]) ? parseInt(UNIT_MASTER_DATA[primaryUnitType][unitTransaction]) : 1;
                        }
                    } catch (error) {
                        // log.error('in getBeginningBalance baseQtyMultiplier error', error)
                    }
                    var realQtyMultiplier = unitTransactionValue * baseQtyMultiplier;
                    var itemCode = result.getText({ name: 'item' });
                    var tranType = result.getValue({ name: 'type' });
                    var entity = result.getText({ name: 'entity' });
                    entity = entity.substr(entity.indexOf(' ') + 1);
                    var line = result.getValue({ name: 'line' });
                    var tranid = result.getValue({ name: 'tranid' });
                    var uniqueKey = itemCode + '-' + tranid + '-' + line;
                    var transactionlineKey = itemCode + '-' + tranid;
                    var location = result.getText({ name: 'location' });

                    var objVal = BEGINNING_BALANCE_MASTER_DATA[itemCode];

                    let hasLocation = false;
                    hasLocation = objVal && objVal.location == location;


                    if (BEGINNING_BALANCE_MASTER_DATA.hasOwnProperty(itemCode) && hasLocation) {
                        if (processedOrder.hasOwnProperty(uniqueKey)) { //duplicate line, skip this line
                            return;
                            BEGINNING_BALANCE_MASTER_DATA[itemCode].transactions.push(tmpTransaction);
                            processedOrder[uniqueKey] = 1;
                        }

                        var tmpTransaction = {
                            trandate: result.getValue({ name: 'trandate' }),
                            documentNumber: result.getValue({ name: 'tranid' }),
                            entity: entity,
                            type: result.getValue({ name: 'quantityuom' }) < 0 ? 'outbound' : 'inbound',
                            qty: Math.abs(result.getValue({ name: 'quantityuom' }) * realQtyMultiplier),
                            cost: Math.abs(result.getValue({ name: 'amount' })),
                            rate: Math.abs(result.getValue({ name: 'rate' })),
                            transactionlineKey: transactionlineKey,
                            recordtype: result.getText({ name: 'type' }),
                            serialno: result.getText({ name: 'inventorynumber', join: 'inventoryDetail' }),
                            weight: result.getValue('custcol_xpm_item_weight'),
                            location: result.getText('location')
                        }

                        if (processedOrder.hasOwnProperty(transactionlineKey)) {//same item in the same transaction but it on another line
                            //find item+tranid from BEGINNING_BALANCE_MASTER_DATA[itemCode].transactions
                            var totalTrasaction = BEGINNING_BALANCE_MASTER_DATA[itemCode].transactions.length
                            for (var index = 0; index < totalTrasaction; index++) {
                                var transaction = BEGINNING_BALANCE_MASTER_DATA[itemCode].transactions[index];
                                if (transaction.transactionlineKey == transactionlineKey) {
                                    var newqty = result.getValue({ name: 'quantityuom' });
                                    newqty = newqty || 0;
                                    var newcost = result.getValue({ name: 'amount' });
                                    newcost = newcost || 0;
                                    var newrate = result.getValue({ name: 'rate' });;
                                    newrate = newrate || 0;
                                    BEGINNING_BALANCE_MASTER_DATA[itemCode].transactions[index].qty += parseInt(newqty);
                                    BEGINNING_BALANCE_MASTER_DATA[itemCode].transactions[index].cost += parseFloat(newcost);
                                    BEGINNING_BALANCE_MASTER_DATA[itemCode].transactions[index].rate = parseFloat(BEGINNING_BALANCE_MASTER_DATA[itemCode].transactions[index].cost) / parseFloat(BEGINNING_BALANCE_MASTER_DATA[itemCode].transactions[index].qty);
                                    break;
                                }
                            }
                        } else {
                            BEGINNING_BALANCE_MASTER_DATA[itemCode].transactions.push(tmpTransaction);
                            processedOrder[transactionlineKey] = 1;
                            processedOrder[uniqueKey] = 1;
                        }

                    } else {
                        // newly item, never exists before
                        // set beginning
                        var tmpItem = {
                            itemCode: itemCode,
                            itemName: result.getValue({ name: 'displayname', join: 'item' }),
                            unit: primaryStockUnit,
                            beginningBalance: {
                                qty: 0,
                                cost: 0,
                            },
                            transactions: [],
                            location: location
                        };
                        BEGINNING_BALANCE_MASTER_DATA[itemCode] = tmpItem;

                        // start adding transaction
                        var tmpTransaction = {
                            trandate: result.getValue({ name: 'trandate' }),
                            documentNumber: result.getValue({ name: 'tranid' }),
                            entity: entity,
                            type: result.getValue({ name: 'quantityuom' }) < 0 ? 'outbound' : 'inbound',
                            qty: Math.abs(result.getValue({ name: 'quantityuom' })) * realQtyMultiplier,
                            cost: Math.abs(result.getValue({ name: 'amount' })),
                            rate: Math.abs(result.getValue({ name: 'rate' })),
                            transactionlineKey: transactionlineKey,
                            recordtype: result.getText({ name: 'type' }),
                            serialno: result.getText({ name: 'inventorynumber', join: 'inventoryDetail' }),
                            weight: result.getValue('custcol_xpm_item_weight'),
                            location: result.getText('location')
                        }

                        BEGINNING_BALANCE_MASTER_DATA[itemCode].transactions.push(tmpTransaction)
                        processedOrder[uniqueKey] = 1;
                        processedOrder[transactionlineKey] = 1;
                    }
                } catch (error) {
                    log.debug('error', error)
                }

            })
            log.debug({
                title: 'Movement_DATA',
                details: JSON.stringify(BEGINNING_BALANCE_MASTER_DATA)
            })
            return;
        }

        function searchAccountRelateStockCard() {
            return []
            var accountSearchObj = search.create({
                type: "account",
                filters:
                    [
                        ["custrecord_inpth_relate_stock_card", "is", "T"]
                    ],
                columns:
                    [
                        "internalid",
                        search.createColumn({
                            name: "name",
                            sort: search.Sort.ASC
                        })
                    ]
            })
            var allResults = getAllResults(accountSearchObj);
            var value = [];
            allResults.forEach(function (result) {
                value.push(result.getValue({ name: 'internalid' }));
            })

            return value;
        }

        function findTransactionLineFromArray(dataSet, keyword) {
            var index = undefined;

            return index;

        }


        return {
            getInputData: getInputData,
            map: map,
            summarize: summarize
        };
    });