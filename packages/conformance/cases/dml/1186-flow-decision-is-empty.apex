// A Decision's Is Empty, true and false: collection variables of texts, numbers and records given nothing, null, an empty list, a list of one null or one value;
// the collections a Get Records leaves when it finds none or one; and Is Empty compared with a Boolean variable that may be null.
static void run(String label, String flowName, Map<String, Object> inputs) {
    try {
        Flow.Interview f = Flow.Interview.createInterview(flowName, inputs);
        f.start();
        System.debug(label + ' ' + f.getVariableValue('vOut'));
    } catch (Exception e) { System.debug(label + ' ' + e.getTypeName() + ' ' + e.getMessage()); }
}
run('not given', 'Sb_Op_Empty', new Map<String, Object>());
run('null', 'Sb_Op_Empty', new Map<String, Object>{ 'vTexts' => null, 'vNums' => null, 'vRows' => null });
run('empty', 'Sb_Op_Empty', new Map<String, Object>{ 'vTexts' => new List<String>(), 'vNums' => new List<Decimal>(), 'vRows' => new List<Sb_Stop__c>() });
run('one null', 'Sb_Op_Empty', new Map<String, Object>{ 'vTexts' => new List<String>{ null }, 'vNums' => new List<Decimal>{ null }, 'vRows' => new List<Sb_Stop__c>{ null } });
run('one blank', 'Sb_Op_Empty', new Map<String, Object>{ 'vTexts' => new List<String>{ '' }, 'vNums' => new List<Decimal>{ 0 }, 'vRows' => new List<Sb_Stop__c>{ new Sb_Stop__c() } });
run('one', 'Sb_Op_Empty', new Map<String, Object>{ 'vTexts' => new List<String>{ 'a' }, 'vNums' => new List<Decimal>{ 1 }, 'vRows' => new List<Sb_Stop__c>{ new Sb_Stop__c(Name = 'a') } });
for (Boolean flag : new List<Boolean>{ null, true, false }) {
    run('flag ' + flag + ' texts empty', 'Sb_Op_Empty_Flag', new Map<String, Object>{ 'vTexts' => new List<String>(), 'vFlag' => flag });
    run('flag ' + flag + ' texts one', 'Sb_Op_Empty_Flag', new Map<String, Object>{ 'vTexts' => new List<String>{ 'a' }, 'vFlag' => flag });
    run('flag ' + flag + ' texts null', 'Sb_Op_Empty_Flag', new Map<String, Object>{ 'vTexts' => null, 'vFlag' => flag });
}
insert new Sb_Stop__c(Name = 'found', Mode__c = 'plain');
for (String key : new List<String>{ 'found', 'missing' }) {
    run('get ' + key, 'Sb_Op_Empty_Get', new Map<String, Object>{ 'vKey' => key });
    run('get ' + key + ' over empty lists', 'Sb_Op_Empty_Get', new Map<String, Object>{ 'vKey' => key, 'vKept' => new List<Sb_Stop__c>(), 'vNulled' => new List<Sb_Stop__c>() });
}
