List<Sb_FiltType__c> rows = new List<Sb_FiltType__c>{
    new Sb_FiltType__c(Name = 'r01', Multi__c = 'Red'),
    new Sb_FiltType__c(Name = 'r02', Multi__c = 'Dark Red'),
    new Sb_FiltType__c(Name = 'r03', Multi__c = 'Red;Green'),
    new Sb_FiltType__c(Name = 'r04', Multi__c = 'Green;Blue'),
    new Sb_FiltType__c(Name = 'r05', Multi__c = 'Red;Green;Blue'),
    new Sb_FiltType__c(Name = 'r06', Multi__c = 'Blue;Dark Red'),
    new Sb_FiltType__c(Name = 'r07'),
    new Sb_FiltType__c(Name = 'r08', Multi__c = 'Red;Dark Red'),
    new Sb_FiltType__c(Name = 'r09', Multi__c = 'a_b;100%'),
    new Sb_FiltType__c(Name = 'r10', Multi__c = 'axb')
};
insert rows;
for (Sb_FiltType__c row : [SELECT Name, Multi__c FROM Sb_FiltType__c ORDER BY Name]) System.debug(row.Name + ' stored [' + row.Multi__c + ']');
Map<String, List<String>> texts = new Map<String, List<String>>{
    'get_multi_contains_vText' => new List<String>(),
    'get_multi_contains_vText_not' => new List<String>{ 'Dark', 'd;D', '%', '_', 'Re%', 'R_d', 'a_b', 'a%b', '100%', 'ed' }
};
for (String mode : new List<String>{ 'get_multi_contains_vText', 'get_multi_contains_vText_not' }) {
    for (String text : texts.get(mode)) {
        String line = (mode.endsWith('_not') ? 'not' : 'has') + ' [' + text + '] =';
        try {
            Flow.Interview i = Flow.Interview.createInterview('Sb_Filter_Types', new Map<String, Object>{ 'vMode' => mode, 'vText' => text });
            i.start();
            List<SObject> found = (List<SObject>) i.getVariableValue('vOut');
            if (found == null) {
                line += ' null';
            } else {
                line += ' ' + found.size() + ':';
                for (SObject row : found) line += ' ' + row.get('Name');
            }
        } catch (Exception e) {
            line += ' ' + e.getTypeName() + ' ' + e.getMessage();
        }
        System.debug(line);
    }
}
// next transaction
Map<String, List<String>> more = new Map<String, List<String>>{
    'get_multi_contains_vText' => new List<String>{ 'Red;G', 'ed;Green', 'Red;Dark', 'd;Green' },
    'get_multi_contains_vText_not' => new List<String>{ 'Red;G', 'ed;Green', 'Red;zzz', 'zzz;Red', 'Red;Dark', 'Dark;Red', 'd;Green', 'a_b;', '100%;a_b', 'a_b;100%', 'axb;', 'zzz', 'x;x' }
};
for (String mode : new List<String>{ 'get_multi_contains_vText', 'get_multi_contains_vText_not' }) {
    for (String text : more.get(mode)) {
        String line = 'more ' + (mode.endsWith('_not') ? 'not' : 'has') + ' [' + text + '] =';
        try {
            Flow.Interview i = Flow.Interview.createInterview('Sb_Filter_Types', new Map<String, Object>{ 'vMode' => mode, 'vText' => text });
            i.start();
            List<SObject> found = (List<SObject>) i.getVariableValue('vOut');
            if (found == null) {
                line += ' null';
            } else {
                line += ' ' + found.size() + ':';
                for (SObject row : found) line += ' ' + row.get('Name');
            }
        } catch (Exception e) {
            line += ' ' + e.getTypeName() + ' ' + e.getMessage();
        }
        System.debug(line);
    }
}
// next transaction
delete [SELECT Id FROM Sb_FiltType__c];
insert new List<Sb_FiltType__c>{
    new Sb_FiltType__c(Name = 'r07'),
    new Sb_FiltType__c(Name = 'r11', Multi__c = 'Red'),
    new Sb_FiltType__c(Name = 'r12', Multi__c = 'Grey')
};
Map<String, List<String>> later = new Map<String, List<String>>{
    'get_multi_contains_vText' => new List<String>(),
    'get_multi_contains_vText_not' => new List<String>{ 'a_b', 'axb', '100%', 'Grey', 'zzz', 'Red;a_b' }
};
for (String mode : new List<String>{ 'get_multi_contains_vText', 'get_multi_contains_vText_not' }) {
    for (String text : later.get(mode)) {
        String line = 'later ' + (mode.endsWith('_not') ? 'not' : 'has') + ' [' + text + '] =';
        try {
            Flow.Interview i = Flow.Interview.createInterview('Sb_Filter_Types', new Map<String, Object>{ 'vMode' => mode, 'vText' => text });
            i.start();
            List<SObject> found = (List<SObject>) i.getVariableValue('vOut');
            if (found == null) {
                line += ' null';
            } else {
                line += ' ' + found.size() + ':';
                for (SObject row : found) line += ' ' + row.get('Name');
            }
        } catch (Exception e) {
            line += ' ' + e.getTypeName() + ' ' + e.getMessage();
        }
        System.debug(line);
    }
}
