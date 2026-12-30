// How a Decision's Starts With and Ends With write a number the flow itself holds: a literal in the condition and a variable default, for 10, 100, 1000000, 10000000, 12345678, -5, 0.0, 0.50, 12000000, 100000000, -10000000, 10000000.5, 0.001.
// Sb_Pb_Literals adds lit<name>:sw, lit<name>:ew, def<name>:sw and def<name>:ew to vOut; a text that meets both is how the number is written.
for (String left : new List<String>{ '10', '10.0', '1E+1', '1E1', '100', '100.0', '1E+2', '1E2', '1000000', '1000000.0', '1.0E+6', '1.0E6', '1E+6', '10000000', '10000000.0', '1.0E+7', '1.0E7', '1E+7', '12345678', '12345678.0', '1.2345678E+7', '1.2345678E7', '-5', '-5.0', '0', '0.0', '0.5', '0.50', '.5', '12000000', '1.2E+7', '1.2E7', '100000000', '1.0E+8', '1.0E8', '-10000000', '-1.0E+7', '-1.0E7', '10000000.5', '1.00000005E+7', '0.001', '.001', '1.0E-3' }) {
    try {
        Flow.Interview f = Flow.Interview.createInterview('Sb_Pb_Literals', new Map<String, Object>{ 'vLeft' => left });
        f.start();
        System.debug('[' + left + '] ' + f.getVariableValue('vOut'));
    } catch (Exception e) { System.debug('[' + left + '] ' + e.getTypeName() + ' ' + e.getMessage()); }
}
