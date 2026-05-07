/**
 * @NApiVersion 2.1
 * @NScriptType MapReduceScript
 */
define(['N/record', 'N/search', 'N/runtime', 'N/email', 'N/file', 'N/encode', 'N/xml', 'N/url', 'N/query'],
    function (record, search, runtime, email, file, encode, xml, url, query) {
        var UNIT_MASTER_DATA = {};
        var BEGINNING_BALANCE_MASTER_DATA = {}
        var dataForReport = [];
        var moveMentData = [];
        var newGroup = [];
        var searchInventorySerialResult = []
        var transactionTypeArr = []


        function getInputData() {
            try {
                var locationFilters = runtime.getCurrentScript().getParameter({
                    name: 'custscript_stock_card_location_vx'
                }).split('\u0005');

                log.debug('locationFilters', locationFilters)

                var startDate = runtime.getCurrentScript().getParameter({
                    name: 'custscript_stock_card_start_vx'
                });

                var item = runtime.getCurrentScript().getParameter({
                    name: 'custscript_stock_card_item_vx'
                });

                var serial = runtime.getCurrentScript().getParameter({
                    name: 'custscript_stock_card_serial_vx'
                });


                if (serial) {
                    searchInventorySerialResult = searchInventorySerial(item, serial)
                }

                var product = runtime.getCurrentScript().getParameter({
                    name: 'custscript_stock_card_product_vx'
                });

                var transactionType = runtime.getCurrentScript().getParameter({
                    name: 'custscript_stock_card_trans_type_vx'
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

                var allAccount = getAccount()
                log.debug('allAccount', JSON.stringify(allAccount))

                let beginningBalance = getBeginningBalance(locationFilters.map(e => e), paramStartDate, allAccount, item, serial, product, transactionType);




                // let beginningBalance = []
                // log.debug('beginningBalance', beginningBalance)
                let movementBlance = getMovementBalance(locationFilters.map(e => e), paramStartDate, paramEndDate, allAccount, item, serial, product, transactionType);

                let searchInventoryWeightBeginningBalanceResult = searchInventoryWeightBeginningBalance(paramStartDate, allAccount);
                log.debug('searchInventoryWeightBeginningBalanceResult', searchInventoryWeightBeginningBalanceResult)
                // set weight in new Group
                newGroup.forEach(e => {
                    let invWeightFilter = searchInventoryWeightBeginningBalanceResult.filter(f => f.location == e.location)
                    if (invWeightFilter.length) {
                        e.beginningBalance.weight = invWeightFilter[0].weight
                    } else {
                        e.beginningBalance.weight = 0
                    }
                })

                log.debug('newGroup', newGroup)

                // Set Weight for movementBlance
                let searchInventoryWeightResult = searchInventoryWeight(movementBlance.map(e => e.item));
                log.debug('searchInventoryWeightResult', searchInventoryWeightResult)
                movementBlance = movementBlance.map(e => {
                    let invWeightFilter = searchInventoryWeightResult.filter(f => f.item == e.item && f.inventorynumber == e.serialno)
                    if (invWeightFilter.length) {
                        return {
                            ...e,
                            weight: invWeightFilter[0].weight
                        }
                    }
                    return {
                        ...e
                    }
                })

                let getTransactionForFindSerialResult = getTransactionForFindSerial(allAccount, movementBlance.map(e => e.internalId));

                movementBlance = movementBlance.map(e => {

                    let trx = getTransactionForFindSerialResult.filter(trx => trx.internalId == e.internalId && trx.item == e.item && trx.account == e.account && trx.line == e.line)
                    if (trx.length && !e.serialno) {
                        return {
                            ...e,
                            serialno: trx.map(trx => trx.serial),
                        }
                    }
                    else {

                    }
                    return {
                        ...e
                    }


                })

                log.debug('movementBlance', movementBlance)

                let result = calBalance(newGroup, beginningBalance, movementBlance)
                newGroup = result

                return newGroup;
            } catch (ex) {
                log.error('getInputData error: ', ex);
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
                    newGroup.push(JSON.parse(value));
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

            // locationId = locationId.split('\u0005')
            // log.debug('locationId', locationId)

            locationId.split('\u0005').forEach(function (loc) {
                if (loc) {
                    var locationQuery = search.lookupFields({
                        type: record.Type.LOCATION,
                        id: loc,
                        columns: ['name']
                    })

                    if (reportHeaderInformation.location) {
                        reportHeaderInformation.location += ', ' + locationQuery.name;
                    } else {
                        reportHeaderInformation.location = locationQuery.name;
                    }
                }

            })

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
            log.debug('data', data)
            log.debug('data.beginningBalance.weight', data.beginningBalance.weight)
            var beginningQty = data.beginningBalance.qty;
            var beginningCost = data.beginningBalance.qty == 0 ? 0 : data.beginningBalance.cost / data.beginningBalance.qty;
            var beginingValue = beginningCost == 0 ? 0 : data.beginningBalance.cost;
            var beginingWeight = data.beginningBalance.weight;
            if (isNaN(beginningQty)) {
                beginningQty = 0;
            }
            if (isNaN(beginningCost)) {
                beginningCost = 0;
            }
            if (isNaN(beginingValue)) {
                beginingValue = 0;
            }
            if (isNaN(beginingWeight)) {
                beginingWeight = 0;
            }

            var rowContent = '<Row>' +
                '<Cell ss:StyleID="s21"><Data ss:Type="String">' + data.location + '</Data></Cell> ' +
                '<Cell ss:StyleID="s21" ss:MergeAcross="6"><Data ss:Type="String">Beginning Balance</Data></Cell> ' +
                '<Cell ss:StyleID="s21"><Data ss:Type="Number">' + round(beginingWeight) + '</Data></Cell>' +
                // '<Cell ss:StyleID="s21" ><Data ss:Type="String">' + data.unit + '</Data></Cell> ' +
                '<Cell ss:StyleID="s21" ><Data ss:Type="String"></Data></Cell> ' +
                '<Cell ss:StyleID="s21" ><Data ss:Type="String"></Data></Cell> ' +
                addEmptyCell(5) +
                '<Cell ss:StyleID="s21" ss:Index="17" ><Data ss:Type="Number">' + round(beginningQty).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '</Data></Cell> ' +
                '<Cell ss:StyleID="s21"  ><Data ss:Type="Number">' + round(beginningCost) + '</Data></Cell> ' +
                '<Cell ss:StyleID="s21"  ><Data ss:Type="Number">' + round(beginingValue) + '</Data></Cell> ' +
                addEmptyCell() +
                '</Row>';

            let itemCodeGroup = data.itemCodeGroup;

            itemCodeGroup.forEach(function (item) {
                var transactionList = item.transactions;

                let sumItemQty = 0
                let sumItemCost = 0
                let sumItemValue = 0
                let sumItemWeight = 0

                transactionList.forEach(function (trx) {
                    trx.cost = trx.cost / trx.qty;

                    if (isNaN(beginningQty)) {
                        beginningQty = 0;
                    }
                    if (isNaN(beginningCost)) {
                        beginningCost = 0;
                    }
                    if (isNaN(beginingValue)) {
                        beginingValue = 0;
                    }
                    if (isNaN(beginingWeight)) {
                        beginingWeight = 0;
                    }
                    if (trx.type == 'inbound') {// positive number, inbound
                        var tmpInbound = addInboundLine(trx, data.unit, beginningQty, beginingValue, beginingWeight);
                        rowContent += tmpInbound.rowContent;
                        beginningQty = tmpInbound.beginningQty;
                        beginningCost = tmpInbound.beginningCost;
                        beginingValue = tmpInbound.beginingValue
                        beginingWeight = tmpInbound.beginingWeight
                        sumItemQty += trx.qty
                        // sumItemCost += trx.rate / trx.qty
                        sumItemValue += trx.rate

                        if (isNaN(trx.weight)) {
                            trx.weight = 0
                        }
                        sumItemWeight += parseFloat(trx.weight || 0)


                    } else {// negative number, outbound
                        var tmpOutbound = addOutboundLine(trx, data.unit, beginningQty, beginingValue, beginingWeight);
                        rowContent += tmpOutbound.rowContent;
                        beginningQty = tmpOutbound.beginningQty;
                        beginningCost = tmpOutbound.beginningCost;
                        beginingValue = tmpOutbound.beginingValue
                        beginingWeight = tmpOutbound.beginingWeight
                        sumItemQty -= trx.qty
                        // sumItemCost -= trx.rate
                        sumItemValue -= trx.rate

                        if (isNaN(trx.weight)) {
                            trx.weight = 0
                        }

                        sumItemWeight -= parseFloat(trx.weight || 0)
                    }
                });

                // sumItemCost = sumItemQty == 0 ? 0 : sumItemValue / sumItemQty
                sumItemCost = sumItemQty == 0 ? 0 : sumItemValue / sumItemQty

                rowContent += '<Row>' +
                    '<Cell ss:StyleID="s21"><Data ss:Type="String"></Data></Cell> ' +
                    '<Cell ss:StyleID="s21" ss:MergeAcross="6"><Data ss:Type="String">' + item.itemCode + ' Summary</Data></Cell> ' +
                    '<Cell ss:StyleID="s21" ><Data ss:Type="Number">' + round(sumItemWeight) + '</Data></Cell> ' +
                    '<Cell ss:StyleID="s21" ><Data ss:Type="String"></Data></Cell> ' +
                    '<Cell ss:StyleID="s21" ><Data ss:Type="String"></Data></Cell> ' +
                    addEmptyCell(5) +
                    '<Cell ss:StyleID="s21" ss:Index="17" ><Data ss:Type="Number">' + round(sumItemQty) + '</Data></Cell> ' +
                    '<Cell ss:StyleID="s21"  ><Data ss:Type="Number">' + round(sumItemCost) + '</Data></Cell> ' +
                    '<Cell ss:StyleID="s21"  ><Data ss:Type="Number">' + round(sumItemValue) + '</Data></Cell> ' +
                    addEmptyCell() +
                    '</Row>';
            })

            if (isNaN(beginningQty)) {
                beginningQty = 0;
            }
            if (isNaN(beginningCost)) {
                beginningCost = 0;
            }
            if (isNaN(beginingValue)) {
                beginingValue = 0;
            }
            if (isNaN(beginingWeight)) {
                beginingWeight = 0;
            }

            rowContent += '<Row>' +
                '<Cell ss:StyleID="s21"><Data ss:Type="String">' + data.location + '</Data></Cell> ' +
                '<Cell ss:StyleID="s21" ss:MergeAcross="6"><Data ss:Type="String">Ending Balance</Data></Cell> ' +
                '<Cell ss:StyleID="s21"><Data ss:Type="Number">' + round(beginingWeight) + '</Data></Cell>' +
                '<Cell ss:StyleID="s21" ><Data ss:Type="String"></Data></Cell> ' +
                '<Cell ss:StyleID="s21" ><Data ss:Type="String"></Data></Cell> ' +
                addEmptyCell(5) +
                '<Cell ss:StyleID="s21" ss:Index="17" ><Data ss:Type="Number">' + round(beginningQty) + '</Data></Cell> ' +
                '<Cell ss:StyleID="s21"  ><Data ss:Type="Number">' + round(beginningCost) + '</Data></Cell> ' +
                '<Cell ss:StyleID="s21"  ><Data ss:Type="Number">' + round(beginingValue) + '</Data></Cell> ' +
                addEmptyCell() +
                '</Row>';
            return rowContent;
        }

        function addInboundLine(trx, unit, beginningQty, beginingValue, beginingWeight) {

            var thisValue = Math.abs(trx.rate);
            var newBeginningQty = beginningQty + Math.abs(trx.qty);
            var newValue = round(parseFloat(beginingValue) + parseFloat(thisValue));
            var newCost = newValue / newBeginningQty;
            var newWeight = (beginingWeight || 0) + parseFloat(trx.weight || 0);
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
            if (isNaN(newWeight)) {
                newWeight = 0;
            }

            var content = '<Row>' +
                addEmptyCell(1) +
                '<Cell ss:StyleID="s21"><Data ss:Type="String">' + trx.itemCode + '</Data></Cell> ' +
                '<Cell ss:StyleID="s21"><Data ss:Type="String"></Data></Cell> ' +
                '<Cell ss:StyleID="s21" ss:Index="4"><Data ss:Type="String">' + trx.recordtype + '</Data></Cell> ' +
                '<Cell ss:StyleID="s21"><Data ss:Type="String">' + trx.trandate + '</Data></Cell> ' +
                '<Cell ss:StyleID="s21"><Data ss:Type="String">' + trx.documentNumber + '</Data></Cell> ' +
                '<Cell ss:StyleID="s21"><Data ss:Type="String">' + trx.entity + '</Data></Cell> ' +
                '<Cell ss:StyleID="s21"><Data ss:Type="String">' + trx.serialno + '</Data></Cell> ' +
                '<Cell ss:StyleID="s21"><Data ss:Type="Number">' + trx.weight + '</Data></Cell> ' +
                '<Cell ss:StyleID="s21"><Data ss:Type="String">' + trx.unit + '</Data></Cell> ' +
                '<Cell ss:StyleID="s21" ss:Index="11" ><Data ss:Type="Number">' + round(trx.qty) + '</Data></Cell> ' +
                '<Cell ss:StyleID="s21" ><Data ss:Type="Number">' + round(trx.rate / trx.qty) + '</Data></Cell> ' +
                '<Cell ss:StyleID="s21" ><Data ss:Type="Number">' + round(trx.rate) + '</Data></Cell> ' +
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
                beginingValue: newValue,
                beginingWeight: newWeight
            }
            return resultObj;

        }

        function addOutboundLine(trx, unit, beginningQty, beginningValue, beginingWeight) {
            var thisValue = round(trx.rate);

            var newBeginningQty = beginningQty - Math.abs(trx.qty);
            var newValue = round(beginningValue) - thisValue;
            var newCost = round(newValue / newBeginningQty);
            var newWeight = (beginingWeight || 0) - parseFloat(trx.weight || 0);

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
            if (isNaN(newWeight)) {
                newWeight = 0;
            }
            var content = '<Row>' +
                addEmptyCell(1) +
                '<Cell ss:StyleID="s21"><Data ss:Type="String">' + trx.itemCode + '</Data></Cell> ' +
                '<Cell ss:StyleID="s21"><Data ss:Type="String"></Data></Cell> ' +
                '<Cell ss:StyleID="s21" ss:Index="4"><Data ss:Type="String">' + trx.recordtype + '</Data></Cell> ' +
                '<Cell ss:StyleID="s21"><Data ss:Type="String">' + trx.trandate + '</Data></Cell> ' +
                '<Cell ss:StyleID="s21"><Data ss:Type="String">' + trx.documentNumber + '</Data></Cell> ' +
                '<Cell ss:StyleID="s21"><Data ss:Type="String">' + trx.entity + '</Data></Cell> ' +
                '<Cell ss:StyleID="s21"><Data ss:Type="String">' + trx.serialno + '</Data></Cell> ' +
                '<Cell ss:StyleID="s21"><Data ss:Type="Number">' + trx.weight + '</Data></Cell> ' +
                '<Cell ss:StyleID="s21"><Data ss:Type="String">' + trx.unit + '</Data></Cell> ' +
                addEmptyCell(3) +
                '<Cell ss:StyleID="s21" ss:Index="14" ><Data ss:Type="Number">' + round(trx.qty) + '</Data></Cell> ' +
                '<Cell ss:StyleID="s21" ><Data ss:Type="Number">' + round(trx.rate / trx.qty) + '</Data></Cell> ' +
                '<Cell ss:StyleID="s21" ><Data ss:Type="Number">' + round(trx.rate) + '</Data></Cell> ' +
                '<Cell ss:StyleID="s21" ><Data ss:Type="Number">' + round(newBeginningQty) + '</Data></Cell> ' +
                '<Cell ss:StyleID="s21" ><Data ss:Type="Number">' + round(newCost) + '</Data></Cell> ' +
                '<Cell ss:StyleID="s21" ><Data ss:Type="Number">' + round(newValue) + '</Data></Cell> ' +
                addEmptyCell() +
                '</Row>';


            var resultObj = {
                rowContent: content,
                beginningQty: newBeginningQty,
                beginningCost: newCost,
                beginingValue: newValue,
                beginingWeight: newWeight
            }
            return resultObj;

        }

        function generateExcelFile() {
            var excelFileHeader = getExcelFileHeader();
            var styleFile = getStyleFile();
            var headerData = getReportHeaderInformation();
            // log.debug('headerData', headerData)
            var reportHeaderSection = getReportHeaderSection(headerData);
            var contentTableHeaderSection = getContentTableHeaderSection();


            var rowContent = '';

            // let keys = Object.keys(BEGINNING_BALANCE_MASTER_DATA);
            // log.debug('newGroup', newGroup)
            newGroup.forEach(function (item) {
                rowContent += generateContentRow(item);
            });


            // Object.keys(BEGINNING_BALANCE_MASTER_DATA).forEach(function (item) {
            //     rowContent += generateContentRow(BEGINNING_BALANCE_MASTER_DATA[item]);
            // })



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
            // do {
            const pagedData = searchObj.runPaged({
                pageSize: 1000
            });

            pagedData.pageRanges.forEach(function (pageRange) {
                const page = pagedData.fetch({ index: pageRange.index });
                page.data.forEach(function (result) {
                    searchResults.push(result);
                });
            });
            // var resultslice = results.getRange({
            //     start: searchid,
            //     end: searchid + 1000
            // });
            // resultslice.forEach(function (slice) {
            //     searchResults.push(slice);
            //     searchid++;
            // });
            // } while (resultslice.length >= 1000);
            return searchResults;
        }

        function round(value) {
            var decimals = 2;

            if (value != value || !value || value == 'NaN') {
                value = 0;
            }

            return Number(Math.round(value + 'e' + decimals) + 'e-' + decimals).toFixed(decimals);

        }

        function wgetBeginningBalance(locationFilters, startDate, account, item, serial, product, type) {
            var filters = [
                ["item.type", "anyof", "InvtPart"],
                "AND",
                ["type", "anyof", "VendCred", "Check", "CustCred", "InvAdjst", "InvTrnfr", "InvWksht", "CustInvc", "ItemShip", "ItemRcpt", "TrnfrOrd", "CashRfnd", "CustCred", "CashSale", "VendBill"],
                "AND",
                ["posting", "is", "T"],
                "AND",
                [
                    [
                        ["createdfrom.type", "anyof", "VendAuth"],
                        "AND",
                        ["memo", "isnot", "Cost of Sales Adjustment"]
                    ], "OR",
                    [
                        ["createdfrom.type", "noneof", "VendAuth"],
                        "AND",
                        ["memo", "isnot", "Cost of Sales Adjustment"]

                    ], "OR",
                    [
                        ["createdfrom.type", "anyof", "@NONE@"],
                        "AND",
                        ["memo", "isnot", "Cost of Sales Adjustment"]
                    ]
                ],
                // "AND",
                // [
                //     [
                //         ["type", "anyof", "ItemShip"],
                //         "AND",
                //         ["mainline", "is", "T"]
                //     ],
                //     "OR",
                //     [
                //         ["type", "noneof", "ItemShip"],
                //         "AND",
                //         ["mainline", "is", "F"],
                //     ]
                // ],
                "AND",
                ["location", "anyof", locationFilters],
                "AND",
                ["trandate", "before", startDate],
                // "AND",
                // ["taxline", "is", "F"],
                "AND",
                ["quantity", "notequalto", "0"],
                // "AND",
                // ["cogs", "is", "F"],
                "AND",
                ["account", "anyof", account],
                // "AND",
                // ["item", "anyof", "66"]
            ]

            if (item) {
                filters.push("AND");
                filters.push(["item", "anyof", item])
            }

            if (serial && searchInventorySerialResult.length) {
                filters.push("AND");
                filters.push(["formulatext: {inventoryDetail.inventorynumber}", "is", searchInventorySerialResult[0]?.inventorynumber])
            }

            if (product) {
                filters.push("AND");
                filters.push(["item.custitem_pm_product", "anyof", product])
            }

            if (type) {
                filters.push("AND");
                filters.push(["type", "anyof", type])
            }

            var transactionSearchObj = search.create({
                type: "transaction",
                filters: filters,
                columns:
                    [
                        // search.createColumn({
                        //     name: "item",
                        //     summary: "GROUP"
                        // }),
                        // search.createColumn({
                        //     name: "displayname",
                        //     join: "item",
                        //     summary: "GROUP"
                        // }),
                        // search.createColumn({
                        //     name: "unitstype",
                        //     join: "item",
                        //     summary: "GROUP"
                        // }),
                        // search.createColumn({
                        //     name: "stockunit",
                        //     join: "item",
                        //     summary: "GROUP"
                        // }),
                        // search.createColumn({
                        //     name: "location",
                        //     summary: "GROUP"
                        // }),
                        // search.createColumn({
                        //     name: "unit",
                        //     summary: "GROUP"
                        // }),
                        // search.createColumn({
                        //     name: "formulacurrencyquantity",
                        //     summary: "SUM",
                        //     formula: "CASE WHEN {inventorydetail.quantity} is not null then(CASE WHEN TO_NUMBER({amount}) > -1 then  TO_NUMBER({inventorydetail.quantity}) ELSE TO_NUMBER({inventorydetail.quantity}) * -1 END)else {quantityuom} end"
                        // }),
                        // search.createColumn({
                        //     name: "formulacurrencyrate",
                        //     summary: "SUM",
                        //     formula: "CASE WHEN {recordtype} = 'inventorytransfer' then TO_NUMBER({rate}) else (CASE WHEN TO_NUMBER({amount}) > -1 then  TO_NUMBER({rate}) ELSE TO_NUMBER({rate}) * -1END) end"
                        // }),
                        // search.createColumn({
                        //     name: "formulacurrencynewrate",
                        //     summary: "SUM",
                        //     formula: "CASE WHEN {inventorydetail.inventorynumber} is not null THEN (CASE WHEN TO_NUMBER({amount}) > -1 then  TO_NUMBER({amount}/{quantityuom}) ELSE TO_NUMBER({amount}/{quantityuom}) * -1 END)ELSE {amount} END"
                        // }),
                        // search.createColumn({
                        //     name: "amount",
                        //     summary: "SUM"
                        // })

                        search.createColumn({
                            name: "item",
                            summary: "GROUP"
                        }),
                        search.createColumn({
                            name: "displayname",
                            join: "item",
                            summary: "GROUP"
                        }),
                        search.createColumn({
                            name: "account",
                            summary: "GROUP"
                        }),
                        search.createColumn({
                            name: "location",
                            summary: "GROUP"
                        }),
                        search.createColumn({
                            name: "formulacurrencyquantity",
                            summary: "SUM",
                            formula: "CASE WHEN {inventorydetail.quantity} is not null then(CASE WHEN TO_NUMBER({amount}) > -1 then  TO_NUMBER({inventorydetail.quantity}) ELSE TO_NUMBER({inventorydetail.quantity}) * -1 END)else {quantityuom} end"
                        }),
                        search.createColumn({
                            name: "formulacurrencyrate",
                            summary: "SUM",
                            formula: "CASE WHEN {recordtype} = 'inventorytransfer' then TO_NUMBER({rate}) else (CASE WHEN TO_NUMBER({amount}) > -1 then  TO_NUMBER({rate}) ELSE TO_NUMBER({rate}) * -1END) end"
                        }),
                        search.createColumn({
                            name: "formulacurrencynewrate",
                            summary: "SUM",
                            formula: "CASE WHEN {inventorydetail.inventorynumber} is not null THEN (CASE WHEN TO_NUMBER({amount}) > -1 then  TO_NUMBER({amount}/{quantityuom}) ELSE TO_NUMBER({amount}/{quantityuom}) * -1 END)ELSE {amount} END"
                        }),
                        search.createColumn({
                            name: "amount",
                            summary: "SUM"
                        })
                    ]
            });
            var allResults = getAllResults(transactionSearchObj);

            let renderNewGroup = [... new Set(allResults.map(item => {
                return JSON.stringify({
                    // itemCode: item.getText('item'),
                    // itemName: item.getValue({ name: 'displayname', join: 'item' }),
                    location: item.getText({
                        name: "location",
                        summary: "GROUP"
                    }),
                    // unit: item.getText({ name: 'stockunit', join: 'item' }),
                    beginningBalance: { qty: 0, cost: 0 },
                    transactions: []
                })

            }))].map(item => JSON.parse(item));

            newGroup = renderNewGroup

            let val = []

            allResults.forEach(function (result) {
                try {
                    var primaryUnitType = result.getText({
                        name: "unitstype",
                        join: "item",
                        summary: "GROUP"
                    });
                    var primaryStockUnit = result.getText({
                        name: "stockunit",
                        join: "item",
                        summary: "GROUP"
                    });
                    var baseQtyMultiplier = 1
                    var unitTransactionValue = 1;

                    try {
                        baseQtyMultiplier = parseInt(UNIT_MASTER_DATA[primaryUnitType][primaryStockUnit]) ? parseInt(UNIT_MASTER_DATA[primaryUnitType][primaryStockUnit]) : 1;
                        var unitTransaction = result.getValue({
                            name: "unit",
                            summary: "GROUP"
                        });
                        if (unitTransaction) {
                            unitTransactionValue = (UNIT_MASTER_DATA[primaryUnitType][unitTransaction]) ? parseInt(UNIT_MASTER_DATA[primaryUnitType][unitTransaction]) : 1;
                        }
                    } catch (error) {
                        // log.error('in getBeginningBalance baseQtyMultiplier error', error)
                    }
                    var realQtyMultiplier = unitTransactionValue * baseQtyMultiplier;
                    var itemCode = result.getText({
                        name: "item",
                        summary: "GROUP"
                    });
                    var location = result.getText({
                        name: "location",
                        summary: "GROUP"
                    });
                    var newcost = result.getValue({
                        name: "formulacurrencynewrate",
                        summary: "SUM",
                        formula: "CASE WHEN {inventorydetail.inventorynumber} is not null THEN (CASE WHEN TO_NUMBER({amount}) > -1 then  TO_NUMBER({amount}/{quantityuom}) ELSE TO_NUMBER({amount}/{quantityuom}) * -1 END)ELSE {amount} END"
                    });
                    var newqty = result.getValue({
                        name: "formulacurrencyquantity",
                        summary: "SUM",
                        formula: "CASE WHEN {inventorydetail.quantity} is not null then(CASE WHEN TO_NUMBER({amount}) > -1 then  TO_NUMBER({inventorydetail.quantity}) ELSE TO_NUMBER({inventorydetail.quantity}) * -1 END)else {quantityuom} end"
                    });
                    // var tranType = result.getValue('type')

                    // var type = 'outbound'

                    // if (tranType == "ItemShip" || tranType == "CustInvc" || tranType == "CashRfnd" || tranType == "TrnfrOrd" || tranType == "VendCred") {
                    //     type = 'outbound'
                    //     newcost = Math.abs(newcost) * -1
                    //     newqty = Math.abs(newqty) * -1
                    // } else if (tranType == "ItemRcpt" || tranType == "ItemShip" || tranType == "CustCred" || tranType == "InvWksht") {
                    //     type = 'inbound'
                    //     newcost = Math.abs(newcost) * -1
                    //     newqty = Math.abs(newqty) * -1
                    // }


                    val.push({
                        itemCode: itemCode,
                        itemName: result.getValue({
                            name: "displayname",
                            join: "item",
                            summary: "GROUP"
                        }),
                        location: location,
                        unit: primaryStockUnit,
                        quantity: parseInt(newqty * realQtyMultiplier),
                        cost: newcost,
                        // weight: result.getValue('custcol_xpm_item_weight') || 0,
                        weight: 0,
                        // serialno: result.getText({ name: 'inventorynumber', join: 'inventoryDetail' }) ? result.getText({ name: 'inventorynumber', join: 'inventoryDetail' }) : result.getValue({ name: 'inventorynumber', join: 'inventoryDetail' }),
                    })

                    // if (BEGINNING_BALANCE_MASTER_DATA.hasOwnProperty(itemCode) && hasLocation) {
                    //     var newqty = result.getValue({ name: 'quantityuom' });
                    //     newqty = parseInt(newqty) || 0;
                    //     var newcost = result.getValue({ name: 'amount' });
                    //     newcost = parseFloat(newcost) || 0;
                    //     BEGINNING_BALANCE_MASTER_DATA[itemCode].beginningBalance.qty = parseInt(BEGINNING_BALANCE_MASTER_DATA[itemCode].beginningBalance.qty) + parseInt(newqty * realQtyMultiplier)
                    //     BEGINNING_BALANCE_MASTER_DATA[itemCode].beginningBalance.cost = parseFloat(BEGINNING_BALANCE_MASTER_DATA[itemCode].beginningBalance.cost) + newcost;

                    // } else {
                    //     var tmpItem = {
                    //         itemCode: itemCode,
                    //         itemName: result.getValue({ name: 'displayname', join: 'item' }),
                    //         unit: primaryStockUnit,
                    //         beginningBalance: {
                    //             qty: result.getValue({ name: 'quantityuom' }) * realQtyMultiplier,
                    //             cost: result.getValue({ name: 'amount' })
                    //         },
                    //         transactions: [],
                    //         location: result.getText({ name: 'location' })
                    //     };

                    //     BEGINNING_BALANCE_MASTER_DATA[itemCode] = tmpItem;
                    // }
                } catch (error) {
                    log.error('in getBeginningBalance result loop error', error)
                }

            })

            return val


            log.debug('end of getBeginningBalance')
            return;
        }

        function getMovementBalance(locationFilters, startDate, endDate, account, item, serial, product, type) {
            log.audit({
                title: 'getMovementBalance param',
                details: 'locationFilters=' + locationFilters + ', startDate=' + startDate + ', endDate=' + endDate
            })

            var filters = [
                ["item.type", "anyof", "InvtPart"],
                "AND",
                ["type", "anyof", "VendCred", "Check", "CustCred", "InvAdjst", "InvTrnfr", "InvWksht", "CustInvc", "ItemShip", "ItemRcpt", "TrnfrOrd", "CashRfnd", "CustCred", "CashSale", "VendBill"],
                "AND",
                ["posting", "is", "T"],
                "AND",
                [[["createdfrom.type", "anyof", "VendAuth"], "AND", ["memo", "isnot", "Cost of Sales Adjustment"]], "OR", [["createdfrom.type", "noneof", "VendAuth"], "AND", [["memo", "isnot", "Cost of Sales Adjustment"]]], "OR", [["createdfrom.type", "anyof", "@NONE@"], "AND", ["memo", "isnot", "Cost of Sales Adjustment"]]],
                "AND",
                // [
                //     [
                //         ["type", "anyof", "ItemShip"],
                //         "AND",
                //         ["mainline", "is", "T"]
                //     ],
                //     "OR",
                //     [
                //         ["type", "noneof", "ItemShip"],
                //         "AND",
                //         ["mainline", "is", "F"],
                //     ]
                // ],
                // "AND",
                ["location", "anyof", locationFilters],
                "AND",
                ["trandate", "within", startDate, endDate],
                "AND",
                ["taxline", "is", "F"],
                "AND",
                ["quantity", "notequalto", "0"],
                // "AND",
                // ["cogs", "is", "F"],
                "AND",
                ["account", "anyof", account],
                // "AND",
                // ["item", "anyof", "66"]
            ]


            if (item) {
                filters.push("AND");
                filters.push(["item", "anyof", item])
            }

            if (serial && searchInventorySerialResult.length) {
                filters.push("AND");
                filters.push(["formulatext: {inventoryDetail.inventorynumber}", "is", searchInventorySerialResult[0]?.inventorynumber])
            }

            if (product) {
                filters.push("AND");
                filters.push(["item.custitem_pm_product", "anyof", product])
            }

            if (type) {
                filters.push("AND");
                filters.push(["type", "anyof", type])
            }

            var transactionSearchObj = search.create({
                type: "transaction",
                filters: filters,
                columns:
                    [
                        // search.createColumn({
                        //     name: "item",
                        //     sort: search.Sort.ASC
                        // }),
                        // search.createColumn({
                        //     name: "displayname",
                        //     join: "item",
                        // }),
                        // search.createColumn({
                        //     name: "trandate",
                        //     sort: search.Sort.ASC
                        // }),
                        // "type",
                        // "tranid",
                        // "quantity",
                        // "amount",
                        // "entity",
                        // "rate",
                        // search.createColumn({
                        //     name: "unitstype",
                        //     join: "item"
                        // }),
                        // search.createColumn({
                        //     name: "stockunit",
                        //     join: "item"
                        // }),
                        // "unit",
                        // "line",
                        // "quantityuom",
                        // search.createColumn({
                        //     name: "inventorynumber",
                        //     join: "inventoryDetail"
                        // }),
                        // search.createColumn({
                        //     name: "quantity",
                        //     join: "inventoryDetail",
                        //     //    summary: "SUM"
                        // }),
                        // 'custcol_xpm_item_weight',
                        // 'location'
                        search.createColumn({
                            name: "item",
                            summary: "GROUP",
                            // sort: search.Sort.ASC
                        }),

                        search.createColumn({
                            name: "internalid",
                            summary: "GROUP",
                            sort: search.Sort.ASC
                        }),
                        search.createColumn({
                            name: "trandate",
                            summary: "GROUP"
                        }),
                        search.createColumn({
                            name: "account",
                            summary: "GROUP"
                        }),
                        search.createColumn({
                            name: "unitstype",
                            join: "item",
                            summary: "GROUP"
                        }),
                        search.createColumn({
                            name: "stockunit",
                            join: "item",
                            summary: "GROUP"
                        }),
                        search.createColumn({
                            name: "unit",
                            summary: "GROUP"
                        }),
                        search.createColumn({
                            name: "entity",
                            summary: "GROUP"
                        }),
                        search.createColumn({
                            name: "tranid",
                            summary: "GROUP"
                        }),
                        search.createColumn({
                            name: "location",
                            summary: "GROUP"
                        }),
                        search.createColumn({
                            name: "type",
                            summary: "GROUP"
                        }),
                        search.createColumn({
                            name: "inventorynumber",
                            join: "inventoryDetail",
                            summary: "GROUP"
                        }),
                        search.createColumn({
                            name: "quantity",
                            join: "inventoryDetail",
                            summary: "SUM"
                        }),
                        search.createColumn({
                            name: "unit",
                            summary: "GROUP"
                        }),
                        search.createColumn({
                            name: "formulacurrencyquantity",
                            summary: "SUM",
                            formula: "CASE WHEN {inventorydetail.quantity} is not null then(CASE WHEN TO_NUMBER({amount}) > -1 then  TO_NUMBER({inventorydetail.quantity}) ELSE TO_NUMBER({inventorydetail.quantity}) * -1 END)else {quantityuom} end"
                        }),
                        search.createColumn({
                            name: "formulatext",
                            summary: "GROUP",
                            formula: "{recordtype}"
                        }),
                        search.createColumn({
                            name: "formulacurrencyrate",
                            summary: "SUM",
                            formula: "CASE WHEN {recordtype} = 'inventorytransfer' then TO_NUMBER({rate}) else (CASE WHEN TO_NUMBER({amount}) > -1 then  TO_NUMBER({rate}) ELSE TO_NUMBER({rate}) * -1END) end"
                        }),
                        search.createColumn({
                            name: "formulacurrencynewrate",
                            summary: "SUM",
                            formula: "CASE WHEN {inventorydetail.inventorynumber} is not null THEN (CASE WHEN TO_NUMBER({amount}) > -1 then  TO_NUMBER({amount}/{quantityuom}) ELSE TO_NUMBER({amount}/{quantityuom}) * -1 END)ELSE {amount} END"
                        }),
                        search.createColumn({
                            name: "amount",
                            summary: "SUM"
                        }),
                        search.createColumn({
                            name: "line",
                            summary: "GROUP"
                        }),
                    ]
            });
            var allResults = getAllResults(transactionSearchObj);
            var processedOrder = {};

            let renderNewGroup = [... new Set(allResults.map(item => {
                return JSON.stringify({
                    // itemCode: item.getText('item'),
                    // itemName: item.getValue({ name: 'displayname', join: 'item' }),
                    location: item.getText({
                        name: "location",
                        summary: "GROUP"
                    }),
                    // unit: item.getText({ name: 'stockunit', join: 'item' }),
                    beginningBalance: { qty: 0, cost: 0 },
                    transactions: []
                })

            }))].map(item => JSON.parse(item));

            renderNewGroup.forEach(function (item) {
                newGroup.push(item)
            })

            newGroup = [... new Set(newGroup.map(item => JSON.stringify(item)))].map(item => JSON.parse(item));

            let val = []

            allResults.forEach(function (result) {
                try {


                    var primaryUnitType = result.getText({
                        name: "unitstype",
                        join: "item",
                        summary: "GROUP"
                    });
                    var primaryStockUnit = result.getText({
                        name: "stockunit",
                        join: "item",
                        summary: "GROUP"
                    });
                    var baseQtyMultiplier = 1
                    var unitTransactionValue = 1;

                    try {
                        baseQtyMultiplier = parseInt(UNIT_MASTER_DATA[primaryUnitType][primaryStockUnit]) ? parseInt(UNIT_MASTER_DATA[primaryUnitType][primaryStockUnit]) : 1;
                        var unitTransaction = result.getValue({
                            name: "unit",
                            summary: "GROUP"
                        });
                        if (unitTransaction) {
                            unitTransactionValue = (UNIT_MASTER_DATA[primaryUnitType][unitTransaction]) ? parseInt(UNIT_MASTER_DATA[primaryUnitType][unitTransaction]) : 1;
                        }
                    } catch (error) {
                        // log.error('in getBeginningBalance baseQtyMultiplier error', error)
                    }
                    var realQtyMultiplier = unitTransactionValue * baseQtyMultiplier;
                    var item = result.getValue({
                        name: "item",
                        summary: "GROUP"
                    });
                    var itemCode = result.getText({
                        name: "item",
                        summary: "GROUP",
                    });
                    var tranType = result.getValue({
                        name: "type",
                        summary: "GROUP"
                    });
                    var entity = nonEmpty(result.getText({
                        name: "entity",
                        summary: "GROUP"
                    }));
                    entity = entity.substr(entity.indexOf(' ') + 1);
                    var line = result.getValue({
                        name: "line",
                        summary: "GROUP"
                    });
                    var tranid = result.getValue({
                        name: "tranid",
                        summary: "GROUP"
                    });
                    var uniqueKey = itemCode + '-' + tranid + '-' + line;
                    var transactionlineKey = itemCode + '-' + tranid;
                    var location = result.getText({
                        name: "location",
                        summary: "GROUP"
                    });

                    var objVal = BEGINNING_BALANCE_MASTER_DATA[itemCode];


                    var type = 'outbound'

                    if (tranType == "ItemShip" || tranType == "CustInvc" || tranType == "TrnfrOrd" || tranType == "VendCred") {
                        type = 'outbound'
                    } else if (tranType == "ItemRcpt" || tranType == "ItemShip" || tranType == "CustCred" || tranType == "InvWksht" || tranType == "CashRfnd" || tranType == "Check" || tranType == "VendBill") {
                        type = 'inbound'
                    }

                    if (tranType == 'InvAdjst' || tranType == 'InvTrnfr') {
                        let amount = result.getValue({
                            name: "amount",
                            summary: "SUM"
                        });

                        if (amount < 0) {
                            type = 'outbound'
                        } else {
                            type = 'inbound'
                        }
                    }

                    let hasLocation = false;
                    hasLocation = objVal && objVal.location == location;
                    var tmpTransaction = {
                        internalId: result.getValue({
                            name: "internalid",
                            summary: "GROUP"
                        }),
                        account: result.getValue({
                            name: "account",
                            summary: "GROUP"
                        }),
                        item: item,
                        itemCode: itemCode,
                        trandate: result.getValue({
                            name: "trandate",
                            summary: "GROUP"
                        }),
                        documentNumber: nonEmpty(result.getValue({
                            name: "tranid",
                            summary: "GROUP"
                        })),
                        entity: entity,
                        unit: primaryStockUnit,
                        type: type,
                        qty: Math.abs(result.getValue({
                            name: "formulacurrencyquantity",
                            summary: "SUM",
                            formula: "CASE WHEN {inventorydetail.quantity} is not null then(CASE WHEN TO_NUMBER({amount}) > -1 then  TO_NUMBER({inventorydetail.quantity}) ELSE TO_NUMBER({inventorydetail.quantity}) * -1 END)else {quantityuom} end"
                        })) * realQtyMultiplier,
                        cost: Math.abs(result.getValue({
                            name: "amount",
                            summary: "SUM"
                        })),
                        rate: Math.abs(result.getValue({
                            name: "formulacurrencynewrate",
                            summary: "SUM",
                            formula: "CASE WHEN TO_NUMBER({amount}) > -1 then  TO_NUMBER({amount}/{quantityuom}) ELSE TO_NUMBER({amount}/{quantityuom}) * -1 END"
                        })),
                        transactionlineKey: transactionlineKey,
                        recordtype: result.getText({
                            name: "type",
                            summary: "GROUP"
                        }),
                        serialno: result.getText({
                            name: "inventorynumber",
                            join: "inventoryDetail",
                            summary: "GROUP"
                        }) !== '- None -' ? nonEmpty(result.getText({
                            name: "inventorynumber",
                            join: "inventoryDetail",
                            summary: "GROUP"
                        })) : nonEmpty(result.getValue({
                            name: "inventorynumber",
                            join: "inventoryDetail",
                            summary: "GROUP"
                        })),
                        // weight: result.getValue('custcol_xpm_item_weight') || 0,
                        weight: 0,
                        location: result.getText({
                            name: "location",
                            summary: "GROUP"
                        }),
                        line: line,
                    }

                    val.push(tmpTransaction)

                    // if (BEGINNING_BALANCE_MASTER_DATA.hasOwnProperty(itemCode) && hasLocation) {
                    //     if (processedOrder.hasOwnProperty(uniqueKey)) { //duplicate line, skip this line
                    //         return;
                    //         BEGINNING_BALANCE_MASTER_DATA[itemCode].transactions.push(tmpTransaction);
                    //         processedOrder[uniqueKey] = 1;
                    //     }

                    //     var tmpTransaction = {
                    //         trandate: result.getValue({ name: 'trandate' }),
                    //         documentNumber: result.getValue({ name: 'tranid' }),
                    //         entity: entity,
                    //         type: result.getValue({ name: 'quantityuom' }) < 0 ? 'outbound' : 'inbound',
                    //         qty: Math.abs(result.getValue({ name: 'quantityuom' }) * realQtyMultiplier),
                    //         cost: Math.abs(result.getValue({ name: 'amount' })),
                    //         rate: Math.abs(result.getValue({ name: 'rate' })),
                    //         transactionlineKey: transactionlineKey,
                    //         recordtype: result.getText({ name: 'type' }),
                    //         serialno: result.getText({ name: 'inventorynumber', join: 'inventoryDetail' }),
                    //         weight: result.getValue('custcol_xpm_item_weight'),
                    //         location: result.getText('location')
                    //     }

                    //     if (processedOrder.hasOwnProperty(transactionlineKey)) {//same item in the same transaction but it on another line
                    //         //find item+tranid from BEGINNING_BALANCE_MASTER_DATA[itemCode].transactions
                    //         var totalTrasaction = BEGINNING_BALANCE_MASTER_DATA[itemCode].transactions.length
                    //         for (var index = 0; index < totalTrasaction; index++) {
                    //             var transaction = BEGINNING_BALANCE_MASTER_DATA[itemCode].transactions[index];
                    //             if (transaction.transactionlineKey == transactionlineKey) {
                    //                 var newqty = result.getValue({ name: 'quantityuom' });
                    //                 newqty = newqty || 0;
                    //                 var newcost = result.getValue({ name: 'amount' });
                    //                 newcost = newcost || 0;
                    //                 var newrate = result.getValue({ name: 'rate' });;
                    //                 newrate = newrate || 0;
                    //                 BEGINNING_BALANCE_MASTER_DATA[itemCode].transactions[index].qty += parseInt(newqty);
                    //                 BEGINNING_BALANCE_MASTER_DATA[itemCode].transactions[index].cost += parseFloat(newcost);
                    //                 BEGINNING_BALANCE_MASTER_DATA[itemCode].transactions[index].rate = parseFloat(BEGINNING_BALANCE_MASTER_DATA[itemCode].transactions[index].cost) / parseFloat(BEGINNING_BALANCE_MASTER_DATA[itemCode].transactions[index].qty);
                    //                 break;
                    //             }
                    //         }
                    //     } else {
                    //         BEGINNING_BALANCE_MASTER_DATA[itemCode].transactions.push(tmpTransaction);
                    //         processedOrder[transactionlineKey] = 1;
                    //         processedOrder[uniqueKey] = 1;
                    //     }

                    // } else {
                    //     // newly item, never exists before
                    //     // set beginning
                    //     var tmpItem = {
                    //         itemCode: itemCode,
                    //         itemName: result.getValue({ name: 'displayname', join: 'item' }),
                    //         unit: primaryStockUnit,
                    //         beginningBalance: {
                    //             qty: 0,
                    //             cost: 0,
                    //         },
                    //         transactions: [],
                    //         location: location
                    //     };
                    //     BEGINNING_BALANCE_MASTER_DATA[itemCode] = tmpItem;

                    //     // start adding transaction
                    //     var tmpTransaction = {
                    //         trandate: result.getValue({ name: 'trandate' }),
                    //         documentNumber: result.getValue({ name: 'tranid' }),
                    //         entity: entity,
                    //         type: result.getValue({ name: 'quantityuom' }) < 0 ? 'outbound' : 'inbound',
                    //         qty: Math.abs(result.getValue({ name: 'quantityuom' })) * realQtyMultiplier,
                    //         cost: Math.abs(result.getValue({ name: 'amount' })),
                    //         rate: Math.abs(result.getValue({ name: 'rate' })),
                    //         transactionlineKey: transactionlineKey,
                    //         recordtype: result.getText({ name: 'type' }),
                    //         serialno: result.getText({ name: 'inventorynumber', join: 'inventoryDetail' }),
                    //         weight: result.getValue('custcol_xpm_item_weight'),
                    //         location: result.getText('location')
                    //     }

                    //     BEGINNING_BALANCE_MASTER_DATA[itemCode].transactions.push(tmpTransaction)
                    //     processedOrder[uniqueKey] = 1;
                    //     processedOrder[transactionlineKey] = 1;
                    // }
                } catch (error) {
                    log.debug('error', error)
                }

            })

            return val
        }

        function getTransactionForFindSerial(account, id) {
            try {
                var transactionSearchObj = search.create({
                    type: "transaction",
                    filters:
                        [
                            ["internalid", "anyof", id],
                            "AND",
                            [["inventorydetail.inventorynumber", "noneof", "@NONE@"], "OR", ["account", "anyof", account]]
                        ],
                    columns:
                        [
                            "internalid",
                            "tranid",
                            "account",
                            "item",
                            search.createColumn({
                                name: "binnumber",
                                join: "inventoryDetail"
                            }),
                            search.createColumn({
                                name: "inventorynumber",
                                join: "inventoryDetail"
                            }),
                            "rate",
                            "amount",
                            "line",
                        ]
                })
                var allResults = getAllResults(transactionSearchObj);
                var val = []
                var serialIn = ''
                var thisLine = ''
                var id = ''
    
                allResults.forEach(function (result) {
                    try {
                        let serial = result.getText({ name: 'inventorynumber', join: 'inventoryDetail' }) ? result.getText({ name: 'inventorynumber', join: 'inventoryDetail' }) : result.getValue({ name: 'inventorynumber', join: 'inventoryDetail' })
                        let inputSerial = ''
                        let thisid = result.getValue('internalid')
    
                        if (id == thisid) {
                            if (serial) {
                                if (serialIn) serialIn += ', ' + serial
                                else serialIn = serial
                            } else {
                                inputSerial = serialIn
                                serialIn = ''
                            }
                        } else {
                            id = thisid
                            inputSerial = ''
                            serialIn = serial
                        }
    
                        val.push({
                            internalId: result.getValue('internalid'),
                            tranid: result.getValue('tranid'),
                            account: result.getValue('account'),
                            item: result.getValue('item'),
                            serial: serial || inputSerial,
                            inventorynumber: result.getValue({ name: 'inventorynumber', join: 'inventoryDetail' }),
                            rate: result.getValue('rate'),
                            amount: result.getValue('amount'),
                            line: result.getValue('line')
                        })
                    } catch (error) {
                        log.debug('error', error)
                    }
    
                })
    
                return val
            } catch (error) {
                log.error('getTransactionForFindSerial error', error)
                return []
                
            }
        }

        function getAccount() {

            var filters = [
                ["isinactive", "is", "F"],
            ]



            var accountSearchObj = search.create({
                type: "customrecord_inpth_acc_for_stock_card",
                filters: filters,
                columns:
                    [
                        "custrecord_inpth_acc_for_stock_card"
                    ]
            });
            var allResults = getAllResults(accountSearchObj);
            var processedOrder = {};

            let val = []

            allResults.forEach(function (result) {
                try {
                    val.push(result.getValue('custrecord_inpth_acc_for_stock_card'))
                } catch (error) {
                    log.debug('error', error)
                }

            })

            return val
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

        function calBalance(newGroup, beginningBalance, movementBalance) {
            try {
                newGroup = newGroup.map(group => {
                    let beginningBalanceFilter = beginningBalance.filter(balance => balance.location == group.location)
                    let beginningBalanceX = group.beginningBalance
                    if (beginningBalanceFilter.length) {
                        beginningBalanceX = {
                            qty: parseFloat(beginningBalanceFilter.map(bg => parseFloat(bg.quantity)).reduce((acc, cur) => acc + cur, 0).toFixed(2)),
                            cost: parseFloat(beginningBalanceFilter.map(bg => parseFloat(bg.cost)).reduce((acc, cur) => acc + cur, 0).toFixed(2)),
                            weight: group.beginningBalance.weight || 0
                            // weight: parseFloat(beginningBalanceFilter.map(bg => parseFloat(bg.weight) || 0).reduce((acc, cur) => acc + cur, 0).toFixed(2))
                        }
                    }

                    let filterMovementBalance = movementBalance.filter(movement => movement.location == group.location)
                    let itemCodeGroup = [... new Set(filterMovementBalance.map(item => item.itemCode))]
                    itemCodeGroup = itemCodeGroup.map(itemCode => {
                        let transactionGroup = filterMovementBalance.filter(movement => movement.itemCode == itemCode)
                        let transactionQty = parseFloat(transactionGroup.map(trx => parseFloat(trx.qty)).reduce((acc, cur) => acc + cur, 0).toFixed(2))
                        let transactionCost = parseFloat(transactionGroup.map(trx => parseFloat(trx.cost)).reduce((acc, cur) => acc + cur, 0).toFixed(2))


                        return {
                            itemCode: itemCode,
                            beginningBalance: {
                                qty: transactionQty,
                                cost: transactionCost,
                                weight: parseFloat(transactionGroup.map(trx => parseFloat(trx.weight) || 0).reduce((acc, cur) => acc + cur, 0).toFixed(2))
                            },
                            transactions: transactionGroup,

                        }
                    })

                    return {
                        ...group,
                        beginningBalance: beginningBalanceX,
                        itemCodeGroup: itemCodeGroup
                    }
                })

                return newGroup
            } catch (error) {
                log.error('calBalance error', error)
                return []
            }
        }

        function searchInventorySerial(item, serial) {
            try {
                let filters = [
                    ["item", "anyof", item],
                    "AND",
                    ["internalid", "anyof", serial]
                ]


                var inventorynumberSearchObj = search.create({
                    type: "inventorynumber",
                    filters: filters,
                    columns:
                        [
                            "internalid",
                            "item",
                            "inventorynumber",
                        ]
                })

                var results = []
                const pagedData = inventorynumberSearchObj.runPaged({
                    pageSize: 1000
                });

                pagedData.pageRanges.forEach(function (pageRange) {
                    const page = pagedData.fetch({ index: pageRange.index });
                    page.data.forEach(function (result) {
                        results.push({
                            internalId: result.getValue('internalid'),
                            item: result.getValue('item'),
                            inventorynumber: result.getValue('inventorynumber'),
                        })
                    });
                });

                return results;
            } catch (error) {
                log.error('searchInventorySerial error', error)
                return []
            }
        }

        function nonEmpty(val) {
            if (val == '- None -') {
                return ''
            }

            return val
        }

        function searchReport(id) {
            var stringSQL = `SELECT
            *
            FROM
            ScriptCustomRecordType
            WHERE
            ScriptCustomRecordType.ID = ${id}`;

            let results = query
                .runSuiteQL({ query: stringSQL.replace(/[\r]+/g, "") })
                .asMappedResults();

            return results;
        }

        function searchInventoryWeight(item) {
            try {
                let filters = [
                    ["item", "anyof", item]
                ]


                var inventorynumberSearchObj = search.create({
                    type: "inventorynumber",
                    filters: filters,
                    columns:
                        [
                            "internalid",
                            "item",
                            "inventorynumber",
                            "custitemnumber_pm_inv_number_weight"
                        ]
                });

                var results = []
                const pagedData = inventorynumberSearchObj.runPaged({
                    pageSize: 1000
                });

                pagedData.pageRanges.forEach(function (pageRange) {
                    const page = pagedData.fetch({ index: pageRange.index });
                    page.data.forEach(function (result) {
                        results.push({
                            item: result.getValue('item'),
                            inventorynumber: result.getValue('inventorynumber'),
                            weight: result.getValue('custitemnumber_pm_inv_number_weight'),
                        })
                    });
                });

                return results;
            } catch (error) {
                log.error('searchInventoryWeight error', error)
                return []
            }
        }

        function searchInventoryWeightBeginningBalance(startDate, account) {
            try {
                var inventorydetailSearchObj = search.create({
                    type: "inventorydetail",
                    filters:
                        [
                            ["transaction.trandate", "before", startDate],
                            "AND",
                            ["transaction.account", "anyof", account]
                        ],
                    columns:
                        [
                            // search.createColumn({
                            //     name: "item",
                            //     summary: "GROUP",
                            //     label: "Item"
                            // }),
                            search.createColumn({
                                name: "location",
                                summary: "GROUP"
                            }),
                            search.createColumn({
                                name: "formulacurrency",
                                summary: "SUM",
                                formula: "case   when {transaction.recordtype} = 'inventorytransfer' then (     case       when {transaction.amount} > 0 then NULLIF({inventorynumber.custitemnumber_pm_inv_number_weight},0) * -1       else NULLIF({inventorynumber.custitemnumber_pm_inv_number_weight},0)     end   )   when {transaction.recordtype} = 'inventoryadjustment' then (     case       when {transaction.amount} > 0 then NULLIF({inventorynumber.custitemnumber_pm_inv_number_weight},0)       else NULLIF({inventorynumber.custitemnumber_pm_inv_number_weight},0) * -1     end   )   else (     case        when {transaction.recordtype} = 'itemreceipt' then NULLIF({inventorynumber.custitemnumber_pm_inv_number_weight},0)       when {transaction.recordtype} = 'creditmemo' then NULLIF({inventorynumber.custitemnumber_pm_inv_number_weight},0)       when {transaction.recordtype} = 'cashrefund' then NULLIF({inventorynumber.custitemnumber_pm_inv_number_weight},0)       when {transaction.recordtype} = 'check' then NULLIF({inventorynumber.custitemnumber_pm_inv_number_weight},0)       when {transaction.recordtype} = 'vendorbill' then NULLIF({inventorynumber.custitemnumber_pm_inv_number_weight},0)     else NULLIF({inventorynumber.custitemnumber_pm_inv_number_weight},0) * -1     end   ) end",
                                label: "weight"
                            })
                        ]
                })

                var results = []
                const pagedData = inventorydetailSearchObj.runPaged({
                    pageSize: 1000
                });

                pagedData.pageRanges.forEach(function (pageRange) {
                    const page = pagedData.fetch({ index: pageRange.index });
                    page.data.forEach(function (result) {
                        results.push({
                            location: result.getText({
                                name: "location",
                                summary: "GROUP"
                            }),
                            weight: result.getValue({
                                name: "formulacurrency",
                                summary: "SUM",
                                formula: "case   when {transaction.recordtype} = 'inventorytransfer' then (     case       when {transaction.amount} > 0 then NULLIF({inventorynumber.custitemnumber_pm_inv_number_weight},0) * -1       else NULLIF({inventorynumber.custitemnumber_pm_inv_number_weight},0)     end   )   when {transaction.recordtype} = 'inventoryadjustment' then (     case       when {transaction.amount} > 0 then NULLIF({inventorynumber.custitemnumber_pm_inv_number_weight},0)       else NULLIF({inventorynumber.custitemnumber_pm_inv_number_weight},0) * -1     end   )   else (     case        when {transaction.recordtype} = 'itemreceipt' then NULLIF({inventorynumber.custitemnumber_pm_inv_number_weight},0)       when {transaction.recordtype} = 'creditmemo' then NULLIF({inventorynumber.custitemnumber_pm_inv_number_weight},0)       when {transaction.recordtype} = 'cashrefund' then NULLIF({inventorynumber.custitemnumber_pm_inv_number_weight},0)       when {transaction.recordtype} = 'check' then NULLIF({inventorynumber.custitemnumber_pm_inv_number_weight},0)       when {transaction.recordtype} = 'vendorbill' then NULLIF({inventorynumber.custitemnumber_pm_inv_number_weight},0)     else NULLIF({inventorynumber.custitemnumber_pm_inv_number_weight},0) * -1     end   ) end",
                                label: "weight"
                            })
                        })
                    });
                });

                return results;
            } catch (error) {
                log.error('searchInventoryWeight error', error)
                return []
            }
        }

        return {
            getInputData: getInputData,
            map: map,
            summarize: summarize
        };
    });