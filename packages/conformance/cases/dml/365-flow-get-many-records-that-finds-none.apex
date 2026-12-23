// Sb_Get_None: Get Records of many records that finds none (key missing), into the automatic output (auto) or the variable vRows with assignNullValuesIfNoRecordsFound
// false (keep) and true (null), then a Decision on IsNull of the collection; mode var has no Get. vRows is given nothing, an empty list or one row. vOut is what IsNull says, and vRows comes back.
List<String> out = new List<String>();
Sb_Stop__c row = new Sb_Stop__c(Name = 'found', Mode__c = 'plain');
insert row;
for (String mode : new List<String>{ 'auto', 'keep', 'null', 'var' }) {
    for (String key : new List<String>{ 'found', 'missing' }) {
        if (mode == 'var' && key == 'missing') continue;
        for (String given : new List<String>{ 'nothing', 'empty', 'one' }) {
            Map<String, Object> inputs = new Map<String, Object>{ 'vMode' => mode, 'vKey' => key };
            if (given == 'empty') inputs.put('vRows', new List<Sb_Stop__c>());
            if (given == 'one') inputs.put('vRows', new List<Sb_Stop__c>{ new Sb_Stop__c(Name = 'given') });
            String label = mode + ' ' + key + ' given ' + given;
            try {
                Flow.Interview i = Flow.Interview.createInterview('Sb_Get_None', inputs);
                i.start();
                List<Sb_Stop__c> rows = (List<Sb_Stop__c>) i.getVariableValue('vRows');
                out.add(label + ': ' + i.getVariableValue('vOut') + ', rows ' + (rows == null ? 'null' : String.valueOf(rows.size())));
            } catch (Exception e) {
                out.add(label + ': ' + e.getTypeName() + ' ' + e.getMessage());
            }
        }
    }
}
for (String s : out) System.debug(s);
