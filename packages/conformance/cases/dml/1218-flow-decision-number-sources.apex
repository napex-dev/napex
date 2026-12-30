// How a Decision's Starts With and Ends With write a number that is no input of the flow that decides: a scale-2 field from Get Records, formulas, assignments, variable defaults, a constant, literals, a subflow input and output.
// Sb_Pb_Sources tries each source against vLeft and adds <source>:sw and <source>:ew to vOut; Sb_Op_Typed, run as a subflow, adds sw_num and ew_num.
Map<Decimal, List<String>> lefts = new Map<Decimal, List<String>>{
    1.5 => new List<String>{ '1.5', '1.50' },
    5 => new List<String>{ '5', '5.0', '5.00' },
    0 => new List<String>{ '0', '0.0', '0.00' },
    100 => new List<String>{ '100', '100.00', '1E+2' },
    10000000 => new List<String>{ '10000000', '10000000.00', '1.0E7', '1E+7', '10000000.0', '1E7', '1.0E+7' }
};
for (Decimal value : lefts.keySet()) {
    Sb_Cond__c row = new Sb_Cond__c(Name = 'src', Num__c = value);
    insert row;
    for (String left : lefts.get(value)) {
        try {
            Flow.Interview f = Flow.Interview.createInterview('Sb_Pb_Sources', new Map<String, Object>{ 'vLeft' => left, 'vId' => row.Id, 'vPassed' => value });
            f.start();
            System.debug(value + ' [' + left + '] ' + f.getVariableValue('vOut'));
            System.debug(value + ' [' + left + '] subget ' + f.getVariableValue('v_subget') + ' subdef ' + f.getVariableValue('v_subdef') + ' sublit ' + f.getVariableValue('v_sublit') + ' subpassed ' + f.getVariableValue('v_subpassed'));
        } catch (Exception e) { System.debug(value + ' [' + left + '] ' + e.getTypeName() + ' ' + e.getMessage()); }
    }
}
